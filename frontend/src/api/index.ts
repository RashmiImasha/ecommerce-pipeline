import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// Events 
export const getRecentEvents = (limit = 50) => api.get(`/events/recent?limit=${limit}`);
export const getEventSummary = () => api.get('/events/summary');
export const getHourlyEvents = () => api.get('/events/hourly');

// Products 
export const getTopProducts = (limit = 5) => api.get(`/products/top?limit=${limit}`);
export const getConversionByCategory = () => api.get('/products/conversion_rate');
export const getDailySummary = () => api.get('/products/daily_summary');

// Alerts 
export const getFlashSaleAlerts = () => api.get('/alerts/discounts');
export const getAlertSummary = () => api.get('/alerts/alert_summary');

// Segments 
export const getUserSegments = () => api.get('/segments/users');
export const getSegmentTrend = () => api.get('/segments/trends');