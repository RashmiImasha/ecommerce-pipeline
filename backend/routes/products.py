from fastapi import APIRouter, Query
from backend.database import fetch_all
from typing import Optional

router = APIRouter(prefix="/products", tags=["Products"])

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

# get top products by views
@router.get("/top")
def get_top_products(
    limit: int = 5,
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT product_id,
                COUNT(*) FILTER (WHERE event_type = 'view') as views,
                COUNT(*) FILTER (WHERE event_type = 'purchase') as purchases,
                COUNT(*) FILTER (WHERE event_type = 'add_to_cart') as cart_adds,
                ROUND(
                    COUNT(*) FILTER (WHERE event_type = 'purchase')::numeric /
                    NULLIF(COUNT(*) FILTER (WHERE event_type = 'view'), 0) * 100, 2
                ) as conversion_rate
            FROM clickstream_events
            WHERE DATE(timestamp) = %s
            GROUP BY product_id
            ORDER BY views DESC
            LIMIT %s
        """, (date, limit))
    else:
        rows = fetch_all("""
            SELECT product_id,
                COUNT(*) FILTER (WHERE event_type = 'view') as views,
                COUNT(*) FILTER (WHERE event_type = 'purchase') as purchases,
                COUNT(*) FILTER (WHERE event_type = 'add_to_cart') as cart_adds,
                ROUND(
                    COUNT(*) FILTER (WHERE event_type = 'purchase')::numeric /
                    NULLIF(COUNT(*) FILTER (WHERE event_type = 'view'), 0) * 100, 2
                ) as conversion_rate
            FROM clickstream_events
            GROUP BY product_id
            ORDER BY views DESC
            LIMIT %s
        """, (limit,))
    
    for row in rows:
        info = PRODUCTS.get(row['product_id'],
                           {'name': row['product_id'], 'category': 'Unknown'})
        row['product_name'] = info['name']
        row['category'] = info['category']

    return {"products": rows}   
    

# get conversion rates by category
@router.get("/conversion_rate")
def get_conversion_by_category(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT product_id,
                COUNT(*) FILTER (WHERE event_type = 'view') as views,
                COUNT(*) FILTER (WHERE event_type = 'purchase') as purchases
            FROM clickstream_events
            WHERE DATE(timestamp) = %s
            GROUP BY product_id
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT product_id,
                COUNT(*) FILTER (WHERE event_type = 'view') as views,
                COUNT(*) FILTER (WHERE event_type = 'purchase') as purchases
            FROM clickstream_events
            GROUP BY product_id
        """)

    category_stats: dict = {}
    for row in rows:
        info = PRODUCTS.get(row['product_id'],
                           {'name': row['product_id'], 'category': 'Unknown'})
        cat = info['category']
        if cat not in category_stats:
            category_stats[cat] = {'views': 0, 'purchases': 0}
        category_stats[cat]['views'] += row['views'] or 0
        category_stats[cat]['purchases'] += row['purchases'] or 0

    result = []
    for category, stats in category_stats.items():
        views = stats['views']
        purchases = stats['purchases']
        conversion = round(purchases / views * 100, 2) if views > 0 else 0.0
        result.append({
            'category': category,
            'views': views,
            'purchases': purchases,
            'conversion_rate': conversion
        })

    result.sort(key=lambda x: x['conversion_rate'], reverse=True)
    return {"categories": result}

    

# get daily product summary from Airflow
@router.get("/daily_summary")
def get_daily_summary(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT report_date, product_id, total_views,
                   total_cart_adds, total_purchases, conversion_rate
            FROM daily_product_summary
            WHERE report_date = %s
            ORDER BY total_views DESC
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT report_date, product_id, total_views,
                   total_cart_adds, total_purchases, conversion_rate
            FROM daily_product_summary
            ORDER BY report_date DESC, total_views DESC
            LIMIT 50
        """)

    for row in rows:
        info = PRODUCTS.get(row['product_id'],
                           {'name': row['product_id'], 'category': 'Unknown'})
        row['product_name'] = info['name']
        row['category'] = info['category']
        if row.get('report_date'):
            row['report_date'] = str(row['report_date'])

    return {"summary": rows}