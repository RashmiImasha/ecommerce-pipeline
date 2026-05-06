import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// ── Events ──
export const getRecentEvents = (limit = 50, date?: string) =>
  api.get(`/events/recent?limit=${limit}${date ? `&date=${date}` : ''}`);

export const getEventSummary = (date?: string) =>
  api.get(`/events/summary${date ? `?date=${date}` : ''}`);

export const getHourlyEvents = (date?: string) =>
  api.get(`/events/hourly${date ? `?date=${date}` : ''}`);

export const getAvailableDates = () =>
  api.get('/events/available-dates');

// ── Products ──
export const getTopProducts = (limit = 5, date?: string) =>
  api.get(`/products/top?limit=${limit}${date ? `&date=${date}` : ''}`);

export const getConversionByCategory = (date?: string) =>
  api.get(`/products/conversion_rate${date ? `?date=${date}` : ''}`);

export const getDailySummary = (date?: string) =>
  api.get(`/products/daily_summary${date ? `?date=${date}` : ''}`);

// ── Alerts ──
export const getFlashSaleAlerts = (date?: string) =>
  api.get(`/alerts/discounts${date ? `?date=${date}` : ''}`);

export const getAlertSummary = (date?: string) =>
  api.get(`/alerts/alert_summary${date ? `?date=${date}` : ''}`);

export const getAlertDates = () =>
  api.get('/alerts/available-dates');

// ── Segments ──
export const getUserSegments = (date?: string) =>
  api.get(`/segments/users${date ? `?date=${date}` : ''}`);

export const getSegmentTrend = () =>
  api.get('/segments/trends');

export const getSegmentDates = () =>
  api.get('/segments/available-dates');