import os
os.environ['JAVA_HOME'] = r'C:\Program Files\Eclipse Adoptium\jdk-11.0.31.11-hotspot'
os.environ['PATH'] = os.environ['JAVA_HOME'] + r'\bin;' + os.environ['PATH']
os.environ['HADOOP_HOME'] = r'C:\hadoop'
os.environ['PATH'] = r'C:\hadoop\bin;' + os.environ['PATH']

import json, psycopg2
from datetime import datetime
from pyspark.sql import SparkSession
from pyspark.sql.functions import from_json, col, window, count, when, sum as spark_sum, current_timestamp, lit
from pyspark.sql.types import StructType, StructField, StringType, TimestampType

# Kafka configuration
KAFKA_BROKER = 'localhost:9092'
TOPIC_NAME = 'clickstream-events'

# PostgreSQL configuration
DB_CONFIG = {
    'host': 'localhost',
    'port': 5432,
    'database': 'ecommerce_db',
    'user': 'pipeline_user',
    'password': 'pipeline_pass'
}

CHECKPOINT_DIR = './checkpoints'

def get_db_connection():
    return psycopg2.connect(**DB_CONFIG)

# save raw clickstream events to db
def save_events_to_db(rows):

    if not rows:
        return
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        for row in rows:
            cursor.execute("""
                INSERT INTO clickstream_events 
                    (user_id, product_id, event_type, timestamp)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT DO NOTHING
            """, (
                row['user_id'],
                row['product_id'],
                row['event_type'],
                row['timestamp']
            ))
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"[DB ERROR] Error saving to DB: {e}")

def save_discount_alerts(rows):
    if not rows:
        return
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        for row in rows:
            view_count = row['view_count']
            purchase_count = row['purchase_count']
            product_id = row['product_id']
            window_start = row['window_start']
            window_end = row['window_end']

            alert_message = (
                f"FLASH SALE SUGGESTED for {product_id}: "
                f"{view_count} views but only {purchase_count} purchases "
                f"in window {window_start} to {window_end}. "
                f"Consider offering a discount!"
            )

            print()
            print("=" * 60)
            print(f"  [DISCOUNT ALERT] {alert_message}")
            print("=" * 60)
            print()

            cursor.execute("""
                INSERT INTO flash_sale_alerts
                    (product_id, window_start, window_end, 
                     view_count, purchase_count, alert_message)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                product_id,
                window_start,
                window_end,
                view_count,
                purchase_count,
                alert_message
            ))

        conn.commit()
        cursor.close()
        conn.close()

    except Exception as e:
        print(f"[ALERT ERROR] Error processing alerts: {e}")

# event schema
event_schema = StructType([
    StructField("user_id", StringType(), True),
    StructField("product_id", StringType(), True),
    StructField("product_name", StringType(), True),
    StructField("product_category", StringType(), True),
    StructField("event_type", StringType(), True),
    StructField("timestamp", StringType(), True),
    StructField("session_id", StringType(), True),
    StructField("event_source", StringType(), True),
])

# batch processing for raw events
def process_raw_events(batch_df, batch_id):
    """
    Called for every micro-batch.
    Saves raw events to clickstream_events table.
    Event Time is used (timestamp from the event itself).
    Processing Time is when Spark actually processes it.
    """
    if batch_df.isEmpty():
        return

    rows = batch_df.select('user_id', 'product_id', 'event_type', 'timestamp').collect()

    print(f"\n[BATCH {batch_id}] Processing {len(rows)} raw events "
          f"at {datetime.utcnow().isoformat()} (Processing Time)")

    save_events_to_db([row.asDict() for row in rows])

# batch processing for discount detection
def process_discount_alerts(batch_df, batch_id):
    """
    Sliding window aggregation:
    - Window size: 10 minutes
    - Slide interval: 5 minutes
    - Detect: views > 100 AND purchases < 5
    Uses Event Time with watermark to handle late data.
    """
    if batch_df.isEmpty():
        return

    alerts = batch_df.collect()

    if alerts:
        print(f"\n[BATCH {batch_id}] Found {len(alerts)} Discount candidates")
        save_discount_alerts([row.asDict() for row in alerts])
    else:
        print(f"\n[BATCH {batch_id}] No Discount conditions detected")

# spark session
def create_spark_session():
    print("=" * 60)
    print("  Spark Structured Streaming Processor Starting...")
    print("=" * 60)

    spark = SparkSession.builder \
        .appName("EcommerceClickstreamProcessor") \
        .config("spark.jars.packages",
                "org.apache.spark:spark-sql-kafka-0-10_2.12:3.4.1") \
        .config("spark.sql.shuffle.partitions", "4") \
        .config("spark.streaming.stopGracefullyOnShutdown", "true") \
        .getOrCreate()

    spark.sparkContext.setLogLevel("WARN")
    return spark

# main streaming pipeline
def run_stream_processor():
    spark = create_spark_session()

    # read from Kafka 
    raw_stream = spark.readStream \
        .format("kafka") \
        .option("kafka.bootstrap.servers", KAFKA_BROKER) \
        .option("subscribe", TOPIC_NAME) \
        .option("startingOffsets", "latest") \
        .option("failOnDataLoss", "false") \
        .load()

    # extract fields from JSON
    parsed_stream = raw_stream.select(
        from_json(
            col("value").cast("string"),
            event_schema
        ).alias("data"),
        col("timestamp").alias("kafka_timestamp")
    ).select("data.*", "kafka_timestamp")

    # cast event timestamp string to TimestampType and create event_time column (time the event actually happened)
    parsed_stream = parsed_stream.withColumn(
        "event_time", col("timestamp").cast(TimestampType())
    )

    # STREAM 1 — Raw events sink to PostgreSQL
    raw_query = parsed_stream.writeStream \
        .foreachBatch(process_raw_events) \
        .option("checkpointLocation", f"{CHECKPOINT_DIR}/raw_events") \
        .trigger(processingTime='10 seconds') \
        .start()

    # STREAM 2 — discount Detection
    # 10-minute sliding window, 5-minute slide
    # Watermark: tolerate up to 2 minutes of late data
    windowed_stream = parsed_stream \
        .withWatermark("event_time", "2 minutes") \
        .groupBy(
            window(col("event_time"), "10 minutes", "5 minutes"),
            col("product_id")
        ) \
        .agg(
            count(when(col("event_type") == "view", 1)).alias("view_count"),
            count(when(col("event_type") == "purchase", 1)).alias("purchase_count"),
            count(when(col("event_type") == "add_to_cart", 1)).alias("cart_count")
        ) \
        .filter(
            (col("view_count") > 100) &
            (col("purchase_count") < 5)
        ) \
        .select(
            col("product_id"),
            col("window.start").alias("window_start"),
            col("window.end").alias("window_end"),
            col("view_count"),
            col("purchase_count"),
            col("cart_count")
        )

    flash_sale_query = windowed_stream.writeStream \
        .foreachBatch(process_discount_alerts) \
        .option("checkpointLocation", f"{CHECKPOINT_DIR}/flash_sale") \
        .outputMode("append") \
        .trigger(processingTime='30 seconds') \
        .start()

    print("\n[SPARK] Both streaming queries running...")
    print("[SPARK] Stream 1 — Raw events → PostgreSQL (every 10 seconds)")
    print("[SPARK] Stream 2 — Discount Alert Detection (every 30 seconds)")
    print("[SPARK] Press Ctrl+C to stop\n")

    # Wait for both streams 
    try:
        spark.streams.awaitAnyTermination()
    except KeyboardInterrupt:
        print("\n[SPARK] Stopping streams gracefully...")
        raw_query.stop()
        flash_sale_query.stop()
        spark.stop()
        print("[SPARK] Shutdown complete.")


if __name__ == '__main__':
    run_stream_processor()