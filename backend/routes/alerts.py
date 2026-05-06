from fastapi import APIRouter, Query
from backend.database import fetch_all
from typing import Optional

router = APIRouter(prefix="/alerts", tags=["Alerts"])

# get discount alerts detected by Spark
@router.get("/discounts")
def get_discount_alerts(
    limit: int=20,
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
        SELECT 
            id,
            product_id,
            window_start,
            window_end,
            view_count,
            purchase_count,
            alert_message,
            created_at
        FROM flash_sale_alerts
        WHERE DATE(created_at) = %s
        ORDER BY created_at DESC
        LIMIT %s
    """, (date, limit))

    else:
        rows = fetch_all("""
            SELECT id, product_id, window_start, window_end,
                   view_count, purchase_count, alert_message, created_at
            FROM flash_sale_alerts
            ORDER BY created_at DESC
            LIMIT %s
        """, (limit,))

    for row in rows:
        for field in ['window_start', 'window_end', 'created_at']:
            if row.get(field):
                row[field] = str(row[field])
    return {"alerts": rows, "count": len(rows)}

# get alert count summary
@router.get("/alert_summary")
def get_alert_summary(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT product_id, product_name, category, COUNT(*) as alert_count,
                   MAX(created_at) as latest_alert
            FROM flash_sale_alerts
            WHERE DATE(created_at) = %s
            GROUP BY product_id, 
            ORDER BY alert_count DESC
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT product_id, product_name, category, COUNT(*) as alert_count,
                   MAX(created_at) as latest_alert
            FROM flash_sale_alerts
            GROUP BY product_id
            ORDER BY alert_count DESC
        """)

    for row in rows:
        if row.get('latest_alert'):
            row['latest_alert'] = str(row['latest_alert'])
    return {"alert_summary": rows}

@router.get("/available-dates")
def get_alert_dates():
    rows = fetch_all("""
        SELECT DISTINCT DATE(created_at) as date,
               COUNT(*) as alert_count
        FROM flash_sale_alerts
        GROUP BY DATE(created_at)
        ORDER BY date DESC
    """)
    for row in rows:
        if row.get('date'):
            row['date'] = str(row['date'])
    return {"dates": rows}