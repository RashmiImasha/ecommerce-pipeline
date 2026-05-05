from airflow import DAG
from airflow.operators.python import PythonOperator
from datetime import datetime, timedelta
import psycopg2, json, os, pandas as pd

# db configuration
DB_CONFIG = {
    'host': 'postgres',        # container name — airflow runs inside docker
    'port': 5432,
    'database': 'ecommerce_db',
    'user': 'pipeline_user',
    'password': 'pipeline_pass'
}

REPORTS_DIR = '/opt/airflow/reports'

default_args = {
    'owner': 'ecommerce_pipeline',
    'depends_on_past': False,
    'email_on_failure': False,
    'email_on_retry': False,
    'retries': 1,
    'retry_delay': timedelta(minutes=5),
}

def extract_daily_data(**context):
    """
    Extract yesterday's clickstream events from PostgreSQL.
    Pushes data to XCom for next tasks to use.
    """
    execution_date = context['ds']  # YYYY-MM-DD
    print(f"[EXTRACT] Extracting data for date: {execution_date}")

    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT 
            user_id,
            product_id,
            event_type,
            timestamp
        FROM clickstream_events
        WHERE DATE(timestamp) = %s
        ORDER BY timestamp ASC
    """, (execution_date,))

    rows = cursor.fetchall()
    columns = ['user_id', 'product_id', 'event_type', 'timestamp']

    cursor.close()
    conn.close()

    data = [dict(zip(columns, row)) for row in rows]

    print(f"[EXTRACT] Found {len(data)} events for {execution_date}")

    # Push to XCom so other tasks can use it
    context['ti'].xcom_push(key='daily_events', value=data)
    context['ti'].xcom_push(key='report_date', value=execution_date)


def segment_users(**context):
    
    ti = context['ti']
    data = ti.xcom_pull(key='daily_events', task_ids='extract_daily_data')
    report_date = ti.xcom_pull(key='report_date', task_ids='extract_daily_data')

    if not data:
        print("[SEGMENT] No data found for this date. Skipping.")
        return

    print(f"[SEGMENT] Segmenting {len(data)} events...")

    # Build per-user stats
    user_stats = {}
    for event in data:
        uid = event['user_id']
        if uid not in user_stats:
            user_stats[uid] = {'views': 0, 'purchases': 0, 'cart_adds': 0}
        if event['event_type'] == 'view':
            user_stats[uid]['views'] += 1
        elif event['event_type'] == 'purchase':
            user_stats[uid]['purchases'] += 1
        elif event['event_type'] == 'add_to_cart':
            user_stats[uid]['cart_adds'] += 1

    # Segment each user
    segments = []
    buyers = 0
    window_shoppers = 0

    for uid, stats in user_stats.items():
        if stats['purchases'] >= 1:
            segment = 'Buyer'
            buyers += 1
        else:
            segment = 'Window Shopper'
            window_shoppers += 1

        segments.append({
            'user_id': uid,
            'segment': segment,
            'total_views': stats['views'],
            'total_purchases': stats['purchases'],
        })

    print(f"[SEGMENT] Buyers: {buyers} | Window Shoppers: {window_shoppers}")

    # Save to PostgreSQL
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()

    # Clear old segmentation for this date
    cursor.execute(
        "DELETE FROM user_segments WHERE report_date = %s",
        (report_date,)
    )

    for seg in segments:
        cursor.execute("""
            INSERT INTO user_segments 
                (report_date, user_id, segment, total_views, total_purchases)
            VALUES (%s, %s, %s, %s, %s)
        """, (
            report_date,
            seg['user_id'],
            seg['segment'],
            seg['total_views'],
            seg['total_purchases']
        ))

    conn.commit()
    cursor.close()
    conn.close()

    print(f"[SEGMENT] Saved {len(segments)} user segments to database")

    # Push summary to XCom
    context['ti'].xcom_push(key='segment_summary', value={
        'buyers': buyers,
        'window_shoppers': window_shoppers,
        'total_users': len(segments)
    })


def calculate_top_products(**context):
    """
    Aggregate views, purchases per product.
    Calculate conversion rate = purchases / views.
    Find top 5 most viewed products.
    """
    ti = context['ti']
    data = ti.xcom_pull(key='daily_events', task_ids='extract_daily_data')
    report_date = ti.xcom_pull(key='report_date', task_ids='extract_daily_data')

    if not data:
        print("[TOP5] No data found. Skipping.")
        return

    print(f"[TOP5] Calculating top products from {len(data)} events...")

    # Product mapping
    PRODUCTS = {
        'p_01': {'name': 'iPhone 15 Pro', 'category': 'Smartphones'},
        'p_02': {'name': 'Samsung Galaxy S24', 'category': 'Smartphones'},
        'p_03': {'name': 'Sony WH-1000XM5', 'category': 'Headphones'},
        'p_04': {'name': 'Dell XPS 15 Laptop', 'category': 'Laptops'},
        'p_05': {'name': 'Apple MacBook Pro', 'category': 'Laptops'},
        'p_06': {'name': 'iPad Air', 'category': 'Tablets'},
        'p_07': {'name': 'Samsung 4K TV', 'category': 'TVs'},
        'p_08': {'name': 'PlayStation 5', 'category': 'Gaming'},
        'p_09': {'name': 'Xbox Series X', 'category': 'Gaming'},
        'p_10': {'name': 'GoPro Hero 12', 'category': 'Cameras'},
    }

    # Aggregate per product
    product_stats = {}
    for event in data:
        pid = event['product_id']
        if pid not in product_stats:
            product_stats[pid] = {'views': 0, 'purchases': 0, 'cart_adds': 0}
        if event['event_type'] == 'view':
            product_stats[pid]['views'] += 1
        elif event['event_type'] == 'purchase':
            product_stats[pid]['purchases'] += 1
        elif event['event_type'] == 'add_to_cart':
            product_stats[pid]['cart_adds'] += 1
    
    # Calculate conversion rate and build summary
    summaries = []
    for pid, stats in product_stats.items():
        views = stats['views']
        purchases = stats['purchases']
        conversion = round((purchases / views * 100), 2) if views > 0 else 0.0
        product_info = PRODUCTS.get(pid, {'name': pid, 'category': 'Unknown'})

        summaries.append({
            'product_id': pid,
            'product_name': product_info['name'],
            'category': product_info['category'],
            'total_views': views,
            'total_purchases': purchases,
            'total_cart_adds': stats['cart_adds'],
            'conversion_rate': conversion
        })

    # Sort by views descending — top 5
    summaries.sort(key=lambda x: x['total_views'], reverse=True)
    top5 = summaries[:5]

    print(f"[TOP5] Top 5 products calculated")

    # Save to daily_product_summary table
    conn = psycopg2.connect(**DB_CONFIG)
    cursor = conn.cursor()

    cursor.execute(
        "DELETE FROM daily_product_summary WHERE report_date = %s",
        (report_date,)
    )

    for s in summaries:
        cursor.execute("""
            INSERT INTO daily_product_summary
                (report_date, product_id, total_views, 
                 total_cart_adds, total_purchases, conversion_rate)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            report_date,
            s['product_id'],
            s['total_views'],
            s['total_cart_adds'],
            s['total_purchases'],
            s['conversion_rate']
        ))

    conn.commit()
    cursor.close()
    conn.close()

    # Push top5 to XCom for report generation
    context['ti'].xcom_push(key='top5_products', value=top5)
    print(f"[TOP5] Saved all product summaries to database")


def generate_report(**context):
    """
    Generate a formatted text report with:
    - User segmentation summary
    - Top 5 most viewed products
    - Conversion rates per product
    """
    ti = context['ti']
    report_date = ti.xcom_pull(key='report_date', task_ids='extract_daily_data')
    segment_summary = ti.xcom_pull(key='segment_summary', task_ids='segment_users')
    top5 = ti.xcom_pull(key='top5_products', task_ids='calculate_top_products')

    if not segment_summary or not top5:
        print("[REPORT] Missing data. Cannot generate report.")
        return

    os.makedirs(REPORTS_DIR, exist_ok=True)

    report_lines = []
    report_lines.append("=" * 60)
    report_lines.append("   E-COMMERCE DAILY ANALYTICS REPORT")
    report_lines.append(f"   Date: {report_date}")
    report_lines.append(f"   Generated at: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC")
    report_lines.append("=" * 60)

    # ── User Segmentation ──
    report_lines.append("\n[ USER SEGMENTATION SUMMARY ]")
    report_lines.append("-" * 40)
    report_lines.append(f"  Total Unique Users : {segment_summary['total_users']}")
    report_lines.append(f"  Buyers             : {segment_summary['buyers']}")
    report_lines.append(f"  Window Shoppers    : {segment_summary['window_shoppers']}")

    if segment_summary['total_users'] > 0:
        buyer_pct = round(
            segment_summary['buyers'] / segment_summary['total_users'] * 100, 1
        )
        report_lines.append(f"  Buyer Rate         : {buyer_pct}%")

    # ── Top 5 Products ──
    report_lines.append("\n[ TOP 5 MOST VIEWED PRODUCTS ]")
    report_lines.append("-" * 40)
    report_lines.append(
        f"  {'Rank':<5} {'Product':<25} {'Category':<15} "
        f"{'Views':<8} {'Purchases':<10} {'Conversion'}"
    )
    report_lines.append("  " + "-" * 75)

    for i, product in enumerate(top5, 1):
        report_lines.append(
            f"  {i:<5} "
            f"{product['product_name']:<25} "
            f"{product['category']:<15} "
            f"{product['total_views']:<8} "
            f"{product['total_purchases']:<10} "
            f"{product['conversion_rate']}%"
        )

    # ── Conversion Rate Summary ──
    report_lines.append("\n[ CONVERSION RATE ANALYSIS ]")
    report_lines.append("-" * 40)
    for product in top5:
        bar_length = int(product['conversion_rate'] / 2)
        bar = "█" * bar_length
        report_lines.append(
            f"  {product['product_name']:<25} "
            f"{product['conversion_rate']:>6}%  {bar}"
        )

    report_lines.append("\n" + "=" * 60)
    report_lines.append("  END OF REPORT")
    report_lines.append("=" * 60)

    # Save to file
    report_filename = f"daily_report_{report_date}.txt"
    report_path = os.path.join(REPORTS_DIR, report_filename)

    with open(report_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(report_lines))

    print(f"[REPORT] Report saved to: {report_path}")
    print('\n'.join(report_lines))


# DAG definition
with DAG(
    dag_id='daily_ecommerce_segmentation',
    default_args=default_args,
    description='Daily user segmentation and top products report',
    schedule_interval='0 0 * * *',   # runs at midnight every day
    start_date=datetime(2026, 1, 1),
    catchup=False,
    tags=['ecommerce', 'segmentation', 'daily'],
) as dag:

    # Task 1 — Extract
    task_extract = PythonOperator(
        task_id='extract_daily_data',
        python_callable=extract_daily_data,
        provide_context=True,
    )

    # Task 2 — Segment Users
    task_segment = PythonOperator(
        task_id='segment_users',
        python_callable=segment_users,
        provide_context=True,
    )

    # Task 3 — Top Products
    task_top_products = PythonOperator(
        task_id='calculate_top_products',
        python_callable=calculate_top_products,
        provide_context=True,
    )

    # Task 4 — Generate Report
    task_report = PythonOperator(
        task_id='generate_report',
        python_callable=generate_report,
        provide_context=True,
    )

    # ── Pipeline Order ──
    task_extract >> [task_segment, task_top_products] >> task_report
