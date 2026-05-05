from fastapi import APIRouter, Query
from backend.database import fetch_all

router = APIRouter(prefix="/events", tags=["Events"])

# get recent clickstream events
@router.get("/recent")
def get_recent_events(limit: int = Query(50, le=100)):
    rows = fetch_all("""
        SELECT 
            id,
            user_id,
            product_id,
            event_type,
            timestamp,
            ingested_at
        FROM clickstream_events
        ORDER BY ingested_at DESC
        LIMIT %s
    """, (limit,))
    return {"events": rows, "count": len(rows)}

# get summary of event counts by type
@router.get("/summary")
def get_event_summary():
    rows = fetch_all("""
        SELECT 
            event_type,
            COUNT(*) AS count
        FROM clickstream_events
        GROUP BY event_type
    """)
    return {"summary": rows}

# get events per hour (for chart)
@router.get("/hourly")
def get_hourly_events():
    rows = fetch_all("""
        SELECT 
            DATE_TRUNC('hour', timestamp) AS hour,
            event_type,
            COUNT(*) AS count
        FROM clickstream_events
        WHERE DATE(timestamp) = CURRENT_DATE
        GROUP BY hour, event_type
        ORDER BY hour ASC
        LIMIT 25
    """) 
    return {"hourly": rows}
