from fastapi import APIRouter, Query
from backend.database import fetch_all
from typing import Optional

router = APIRouter(prefix="/events", tags=["Events"])

# get recent clickstream events
@router.get("/recent")
def get_recent_events(
    limit: int = Query(50, le=100),
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT 
                id,
                user_id,
                product_id,
                event_type,
                timestamp,
                ingested_at
            FROM clickstream_events
            WHERE DATE(timestamp) = %s
            ORDER BY ingested_at DESC
            LIMIT %s
        """, (date, limit,))
    else:        
        rows = fetch_all("""
            SELECT id, user_id, product_id, event_type,
                   timestamp, ingested_at
            FROM clickstream_events
            ORDER BY ingested_at DESC
            LIMIT %s
        """, (limit,))

    for row in rows:
        for field in ['timestamp', 'ingested_at']:
            if row.get(field):
                row[field] = str(row[field])
    return {"events": rows, "count": len(rows)}

# get summary of event counts by type
@router.get("/summary")
def get_event_summary(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT event_type, COUNT(*) as count
            FROM clickstream_events
            WHERE DATE(timestamp) = %s
            GROUP BY event_type
            ORDER BY count DESC
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT event_type, COUNT(*) as count
            FROM clickstream_events
            GROUP BY event_type
            ORDER BY count DESC
        """)
    return {"summary": rows}


# get events per hour (for chart)
@router.get("/hourly")
def get_hourly_events(
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD")
):
    if date:
        rows = fetch_all("""
            SELECT DATE_TRUNC('hour', timestamp) as hour,
                   event_type, COUNT(*) as count
            FROM clickstream_events
            WHERE DATE(timestamp) = %s
            GROUP BY hour, event_type
            ORDER BY hour ASC
        """, (date,))
    else:
        rows = fetch_all("""
            SELECT DATE_TRUNC('hour', timestamp) as hour,
                   event_type, COUNT(*) as count
            FROM clickstream_events
            WHERE timestamp >= NOW() - INTERVAL '24 hours'
            GROUP BY hour, event_type
            ORDER BY hour ASC
        """)

    for row in rows:
        if row.get('hour'):
            row['hour'] = str(row['hour'])
    return {"hourly": rows}

@router.get("/available-dates")
def get_available_dates():
    """Get all dates that have clickstream data."""
    rows = fetch_all("""
        SELECT DISTINCT DATE(timestamp) as date,
               COUNT(*) as event_count
        FROM clickstream_events
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
    """)
    for row in rows:
        if row.get('date'):
            row['date'] = str(row['date'])
    return {"dates": rows}