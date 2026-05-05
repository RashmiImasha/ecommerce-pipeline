-- DATA EVENTS TABLE
CREATE TABLE IF NOT EXISTS clickstream_events (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,        -- hashed
    product_id VARCHAR(20) NOT NULL,
    event_type VARCHAR(20) NOT NULL,     -- view / add_to_cart / purchase
    timestamp TIMESTAMP NOT NULL,
    ingested_at TIMESTAMP DEFAULT NOW()
);


-- FLASH SALE ALERTS TABLE
CREATE TABLE IF NOT EXISTS flash_sale_alerts (
    id SERIAL PRIMARY KEY,
    product_id VARCHAR(20) NOT NULL,
    window_start TIMESTAMP NOT NULL,
    window_end TIMESTAMP NOT NULL,
    view_count INT NOT NULL,
    purchase_count INT NOT NULL,
    alert_message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);


-- DAILY PRODUCT SUMMARY TABLE
CREATE TABLE IF NOT EXISTS daily_product_summary (
    id SERIAL PRIMARY KEY,
    report_date DATE NOT NULL,
    product_id VARCHAR(20) NOT NULL,
    total_views INT DEFAULT 0,
    total_cart_adds INT DEFAULT 0,
    total_purchases INT DEFAULT 0,
    conversion_rate FLOAT DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT NOW()
);


-- USER SEGMENTATION TABLE
CREATE TABLE IF NOT EXISTS user_segments (
    id SERIAL PRIMARY KEY,
    report_date DATE NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    segment VARCHAR(30) NOT NULL,        -- Window Shopper / Buyer
    total_views INT DEFAULT 0,
    total_purchases INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);