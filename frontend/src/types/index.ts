export interface ClickstreamEvent {
  id: number;
  user_id: string;
  product_id: string;
  event_type: 'view' | 'add_to_cart' | 'purchase';
  timestamp: string;
  ingested_at: string;
}

export interface EventSummary {
  event_type: string;
  count: number;
}

export interface HourlyEvent {
  hour: string;
  event_type: string;
  count: number;
}

export interface Product {
  product_id: string;
  product_name: string;
  category: string;
  views: number;
  purchases: number;
  cart_adds: number;
  conversion_rate: number;
}

export interface FlashSaleAlert {
  id: number;
  product_id: string;
  window_start: string;
  window_end: string;
  view_count: number;
  purchase_count: number;
  alert_message: string;
  created_at: string;
}

export interface UserSegment {
  segment: string;
  user_count: number;
  avg_views: number;
  avg_purchases: number;
}

export interface CategoryConversion {
  category: string;
  views: number;
  purchases: number;
  conversion_rate: number;
}