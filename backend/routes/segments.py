from fastapi import APIRouter, Query
from backend.database import fetch_all
from typing import Optional

router = APIRouter(prefix="/segments", tags=["Segments"])

# get user segments summary from Airflow DAG
@router.get("/users")
def get_user_segments(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT segment, COUNT(*) as user_count,
                   AVG(total_views) as avg_views,
                   AVG(total_purchases) as avg_purchases
            FROM user_segments
            WHERE report_date = %s
            GROUP BY segment
            ORDER BY user_count DESC
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT segment, COUNT(*) as user_count,
                   AVG(total_views) as avg_views,
                   AVG(total_purchases) as avg_purchases
            FROM user_segments
            GROUP BY segment
            ORDER BY user_count DESC
        """)

    for row in rows:
        row['avg_views'] = round(float(row['avg_views'] or 0), 2)
        row['avg_purchases'] = round(float(row['avg_purchases'] or 0), 2)
    return {"segments": rows}


# get segment trend over days (buyer vs window shopper counts per day)
@router.get("/trends")
def get_segment_trends(
):
    rows = fetch_all("""
        SELECT 
            report_date,
            segment,
            COUNT(*) as user_count
        FROM user_segments
        GROUP BY report_date, segment
        ORDER BY report_date DESC
        LIMIT 30
    """)

    for row in rows:
        if row.get('report_date'):
            row['report_date'] = str(row['report_date'])

    return {"trend": rows}

@router.get("/available-dates")
def get_segment_dates():
    rows = fetch_all("""
        SELECT DISTINCT report_date as date,
               COUNT(*) as user_count
        FROM user_segments
        GROUP BY report_date
        ORDER BY report_date DESC
    """)
    for row in rows:
        if row.get('date'):
            row['date'] = str(row['date'])
    return {"dates": rows}