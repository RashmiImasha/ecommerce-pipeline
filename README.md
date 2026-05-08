# 📦 E-Commerce Clickstream & Inventory Watch Data Pipeline

## Overview
This project implements a **Lambda Architecture–based real-time data pipeline** for an e-commerce platform. It captures **user clickstream events** and monitors **inventory levels**, enabling both **real-time flash sale detection** and **daily analytical reporting**.

The pipeline simulates a real-world electronics store scenario:
- Tracks user activity (views, purchases, browsing patterns).
- Identifies products with **high interest but low conversion**.
- Triggers **flash sale recommendations**.
- Segments users into **Window Shoppers vs Buyers**.
- Generates formatted daily reports for business intelligence.


## Architecture

### 🔹 Ingestion Layer
- **Apache Kafka**  
  High-throughput, fault-tolerant event streaming.  
  - Topics: `clickstream-events` (3 partitions for parallelism).  
  - Retention policy: 48 hours.

### 🔹 Stream Processing Layer
- **Apache Spark Structured Streaming**  
  - Persists raw events to PostgreSQL every 10 seconds.  
  - Sliding window (10 min, 5 min slide) for flash sale detection.  
  - Watermarking (2 min) for late data handling.

### 🔹 Orchestration Layer
- **Apache Airflow**  
  - Nightly DAG at midnight.  
  - Tasks: extraction → segmentation → product summary → report generation.  
  - Uses XCom for efficient task communication.

### 🔹 Storage Layer
- **PostgreSQL**  
  - Tables: raw events, flash sale alerts, product summaries, user segments.  
  - Optimized for joins and aggregations.

### 🔹 Serving Layer
- **FastAPI (Backend)**  
  - Async APIs with OpenAPI docs.  
  - Endpoints support date filtering.  
- **React + TypeScript + Tailwind (Frontend)**  
  - Real-time dashboard with 5 pages: Events, Alerts, Products, Segments, Reports.


## Tech Stack
- **Languages:** Python, TypeScript, SQL  
- **Frameworks:** FastAPI, React  
- **Data Tools:** Kafka, Spark, Airflow  
- **Database:** PostgreSQL  
- **Deployment:** Docker & Docker Compose  


## Getting Started

### Prerequisites
- Docker & Docker Compose
- Python 3.9+
- Node.js & npm/yarn

### Setup
```bash
# Clone repository
git clone https://github.com/RashmiImasha/E-Commerce-Clickstream-and-Inventory-Watch_DataPipeline.git
cd E-Commerce-Clickstream-and-Inventory-Watch_DataPipeline

# Start services
docker-compose up --build

# Initialize database
psql -U postgres -f init.sql
```

### Access
- Frontend Dashboard: http://localhost:5173
- Backend API: http://localhost:8000
- Airflow UI: http://localhost:8080

## Features
- Real-time clickstream ingestion & monitoring
- Flash sale detection based on interest vs conversion
- Daily user segmentation (Window Shoppers vs Buyers)
- Automated reporting via Airflow
- Interactive dashboards for analytics
