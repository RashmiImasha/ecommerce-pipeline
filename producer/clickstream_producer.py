import json, time, random, hashlib
from datetime import datetime
from kafka import KafkaProducer

# Kafka configuration
KAFKA_BROKER = 'localhost:9092'
TOPIC_NAME = 'clickstream-events'

PRODUCTS ={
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

PRODUCT_IDS = list(PRODUCTS.keys())

USER_POOL = [
    hashlib.sha256(f"user_{i}@example.com".encode()).hexdigest()[:16] 
    for i in range(1, 101)
]

discount_counter = 0
discount_view_burst = 0

# Initialize Kafka producer
def create_producer():
    print("=" * 55)
    print("  E-Commerce Clickstream Producer Starting...")
    print("=" * 55)
    print(f"  Broker  : {KAFKA_BROKER}")
    print(f"  Topic   : {TOPIC_NAME}")
    print(f"  Users   : {len(USER_POOL)} pseudonymized users")
    print(f"  Products: {len(PRODUCTS)} products")
    print("=" * 55)

    producer = KafkaProducer(
        bootstrap_servers=KAFKA_BROKER,
        value_serializer=lambda v: json.dumps(v).encode('utf-8'),
        key_serializer=lambda k: k.encode('utf-8'),
        acks='all',
        retries=3
    )
    return producer

# generate events
def generate_normal_event():
    user_id = random.choice(USER_POOL)
    product_id = random.choice(PRODUCT_IDS)
    product = PRODUCTS[product_id]
    
    event_type = random.choices(
        ['view', 'add_to_cart', 'purchase'], 
        weights=[0.7, 0.2, 0.1], 
        k=1
    )[0]
    timestamp = datetime.utcnow().isoformat()
    
    return {
        'user_id': user_id,
        'product_id': product_id,
        'product_name': product['name'],
        'product_category': product['category'],
        'event_type': event_type,
        'timestamp': timestamp,
        'session_id': hashlib.md5(
            f"{user_id}{datetime.utcnow().date()}".encode()
        ).hexdigest()[:12],
        'event_source': 'normal'
    }

def generate_discount_event(burst_product_id):
    user_id = random.choice(USER_POOL)
    product = PRODUCTS[burst_product_id]

    # 95% views, only 5% purchases to simulate high interest low conversion
    event_type = random.choices(
        ['view', 'add_to_cart', 'purchase'],
        weights=[90, 8, 2],
        k=1
    )[0]
    timestamp = datetime.utcnow().isoformat()

    return {
        'user_id': user_id,
        'product_id': burst_product_id,
        'product_name': product['name'],
        'product_category': product['category'],
        'event_type': event_type,
        'timestamp': timestamp,
        'session_id': hashlib.md5(
            f"{user_id}{datetime.utcnow().date()}".encode()
        ).hexdigest()[:12],
        'event_source': 'flash_sale'
    }

# callback for delivery reports
def delivery_success(record_metadata, event):
    print(
        f"  [SENT] "
        f"user={event['user_id']} | "
        f"product={event['product_id']} | "
        f"event={event['event_type']:<12} | "
        f"partition={record_metadata.partition} | "
        f"offset={record_metadata.offset}"
    )

def delivery_error(exception):
    print(f"  [ERROR] Failed to send event(delivery): {exception}")

def run_producer():

    global discount_counter, discount_view_burst
    producer = create_producer()
    total_sent = 0
    discount_sessions = 0

    try:
        while True:
            discount_counter += 1
            if discount_counter >= 50:
                discount_counter = 0 
                discount_sessions += 1
                burst_size = random.randint(110, 130)
                burst_product_id = random.choice(PRODUCT_IDS)

                print()
                print(f"  {'─'*51}")
                print(f"  [DISCOUNT BURST #{discount_sessions}] "
                      f"Sending {burst_size} events for "
                      f"{PRODUCTS[burst_product_id]['name']} ({burst_product_id})")
                print(f"  {'─'*51}")

                for _ in range(burst_size):
                    event = generate_discount_event(burst_product_id)
                    future = producer.send(
                        TOPIC_NAME,
                        key=event['product_id'],
                        value=event
                    )
                    future.add_callback(delivery_success, event=event)
                    future.add_errback(delivery_error)
                    total_sent += 1
                    time.sleep(0.1)

                producer.flush()
                print(f"  [BURST COMPLETE] Total events sent so far: {total_sent}")
                print(f"  {'─'*51}")
                print()

            else:
                # Normal event
                event = generate_normal_event()
                future = producer.send(
                    TOPIC_NAME,
                    key=event['product_id'],
                    value=event
                )
                future.add_callback(delivery_success, event=event)
                future.add_errback(delivery_error)
                total_sent += 1
                producer.flush()

            # Send an event every 1-2 seconds
            time.sleep(random.uniform(1.0, 2.0))

    except KeyboardInterrupt:
        print()
        print("=" * 55)
        print(f"  Producer stopped by user.")
        print(f"  Total events sent: {total_sent}")
        print("=" * 55)
        producer.flush()
        producer.close()


if __name__ == "__main__":
    run_producer()