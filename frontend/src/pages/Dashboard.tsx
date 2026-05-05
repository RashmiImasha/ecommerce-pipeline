import React, { useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts';
import { ShoppingCart, Eye, TrendingUp, Users, RefreshCw } from 'lucide-react';

import StatCard from '../components/StatCard';
import LiveEventFeed from '../components/LiveEventFeed';
import FlashSaleAlerts from '../components/FlashSaleAlerts';
import { useAutoRefresh } from '../hooks/useAutoRefresh';

import {
  getRecentEvents, getEventSummary, getTopProducts,
  getFlashSaleAlerts, getUserSegments, getConversionByCategory,
  getHourlyEvents
} from '../api';

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#06b6d4'
];

const Dashboard: React.FC = () => {

  // ── Data Hooks ──
  const { data: events, loading: eventsLoading } = useAutoRefresh(
    useCallback(getRecentEvents, []),
    (res) => res.events || [],
    [], 8000
  );

  const { data: summary } = useAutoRefresh(
    useCallback(getEventSummary, []),
    (res) => res.summary || [],
    [], 15000
  );

  const { data: topProducts, loading: productsLoading } = useAutoRefresh(
    useCallback(getTopProducts, []),
    (res) => res.products || [],
    [], 15000
  );

  const { data: alerts, loading: alertsLoading, lastUpdated } = useAutoRefresh(
    useCallback(getFlashSaleAlerts, []),
    (res) => res.alerts || [],
    [], 10000
  );

  const { data: segments } = useAutoRefresh(
    useCallback(getUserSegments, []),
    (res) => res.segments || [],
    [], 30000
  );

  const { data: categories } = useAutoRefresh(
    useCallback(getConversionByCategory, []),
    (res) => res.categories || [],
    [], 30000
  );

  const { data: hourly } = useAutoRefresh(
    useCallback(getHourlyEvents, []),
    (res) => res.hourly || [],
    [], 30000
  );

  // ── Stat calculations ──
  const totalViews = summary.find(
    (s: any) => s.event_type === 'view'
  )?.count || 0;

  const totalPurchases = summary.find(
    (s: any) => s.event_type === 'purchase'
  )?.count || 0;

  const totalCarts = summary.find(
    (s: any) => s.event_type === 'add_to_cart'
  )?.count || 0;

  const overallConversion = totalViews > 0
    ? ((totalPurchases / totalViews) * 100).toFixed(2)
    : '0.00';

  // ── Hourly chart data ──
  const hourlyChartData = hourly.reduce((acc: any[], row: any) => {
    const hour = new Date(row.hour).toLocaleTimeString([], {
      hour: '2-digit', minute: '2-digit'
    });
    const existing = acc.find(d => d.hour === hour);
    if (existing) {
      existing[row.event_type] = row.count;
    } else {
      acc.push({ hour, [row.event_type]: row.count });
    }
    return acc;
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Header ── */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              🛒 E-Commerce Analytics Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Real-time clickstream monitoring
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <RefreshCw size={12} className="animate-spin" />
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString()}`
              : 'Connecting...'}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Total Views"
            value={totalViews.toLocaleString()}
            icon={Eye}
            color="blue"
            subtitle="All time"
          />
          <StatCard
            title="Purchases"
            value={totalPurchases.toLocaleString()}
            icon={ShoppingCart}
            color="green"
            subtitle="All time"
          />
          <StatCard
            title="Cart Adds"
            value={totalCarts.toLocaleString()}
            icon={TrendingUp}
            color="yellow"
            subtitle="All time"
          />
          <StatCard
            title="Conversion Rate"
            value={`${overallConversion}%`}
            icon={TrendingUp}
            color="purple"
            subtitle="Purchases / Views"
          />
        </div>

        {/* ── Live Feed + Alerts ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LiveEventFeed events={events} loading={eventsLoading} />
          <FlashSaleAlerts alerts={alerts} loading={alertsLoading} />
        </div>

        {/* ── Top Products Bar Chart ── */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Top Products by Views
          </h2>
          {productsLoading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topProducts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="product_name"
                  tick={{ fontSize: 11 }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="views" fill="#3b82f6" name="Views" radius={[4,4,0,0]} />
                <Bar dataKey="purchases" fill="#10b981" name="Purchases" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── Hourly Events + Conversion by Category ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Hourly Line Chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Events Per Hour (Today)
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={hourlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="view"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  name="Views"
                />
                <Line
                  type="monotone"
                  dataKey="purchase"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                  name="Purchases"
                />
                <Line
                  type="monotone"
                  dataKey="add_to_cart"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  name="Cart Adds"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Conversion Rate by Category */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Conversion Rate by Category
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 10 }}
                       tickFormatter={(v) => `${v}%`} />
                <YAxis dataKey="category" type="category"
                       tick={{ fontSize: 11 }} width={90} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Bar dataKey="conversion_rate" name="Conversion %"
                     radius={[0,4,4,0]}>
                  {categories.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── User Segmentation Pie Chart ── */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-purple-500" />
            <h2 className="text-lg font-semibold text-gray-800">
              User Segmentation
            </h2>
            <span className="text-xs text-gray-400 ml-auto">
              Generated by Airflow DAG
            </span>
          </div>

          {segments.length === 0 ? (
            <p className="text-gray-400 text-sm">
              No segmentation data yet. 
              Trigger the Airflow DAG to generate.
            </p>
          ) : (
            <div className="flex flex-col md:flex-row items-center gap-6">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={segments}
                    dataKey="user_count"
                    nameKey="segment"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ segment, user_count }) =>
                      `${segment}: ${user_count}`
                    }
                  >
                    {segments.map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>

              {/* Segment Stats Table */}
              <div className="w-full md:w-auto">
                <table className="text-sm w-full">
                  <thead>
                    <tr className="text-gray-500 text-xs border-b">
                      <th className="pb-2 text-left pr-4">Segment</th>
                      <th className="pb-2 text-right pr-4">Users</th>
                      <th className="pb-2 text-right pr-4">Avg Views</th>
                      <th className="pb-2 text-right">Avg Purchases</th>
                    </tr>
                  </thead>
                  <tbody>
                    {segments.map((seg: any, i: number) => (
                      <tr key={i} className="border-b border-gray-50">
                        <td className="py-2 pr-4 font-medium text-gray-700">
                          {seg.segment}
                        </td>
                        <td className="py-2 pr-4 text-right text-gray-600">
                          {seg.user_count}
                        </td>
                        <td className="py-2 pr-4 text-right text-gray-600">
                          {seg.avg_views}
                        </td>
                        <td className="py-2 text-right text-gray-600">
                          {seg.avg_purchases}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* ── Top Products Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Product Performance Table
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b bg-gray-50">
                  <th className="text-left py-3 px-3 rounded-tl-lg">Product</th>
                  <th className="text-left py-3 px-3">Category</th>
                  <th className="text-right py-3 px-3">Views</th>
                  <th className="text-right py-3 px-3">Cart Adds</th>
                  <th className="text-right py-3 px-3">Purchases</th>
                  <th className="text-right py-3 px-3 rounded-tr-lg">
                    Conversion
                  </th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p: any, i: number) => (
                  <tr
                    key={i}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    <td className="py-3 px-3 font-medium text-gray-800">
                      {p.product_name}
                    </td>
                    <td className="py-3 px-3 text-gray-500">{p.category}</td>
                    <td className="py-3 px-3 text-right text-blue-600 font-medium">
                      {p.views}
                    </td>
                    <td className="py-3 px-3 text-right text-yellow-600">
                      {p.cart_adds}
                    </td>
                    <td className="py-3 px-3 text-right text-green-600 font-medium">
                      {p.purchases}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium
                        ${Number(p.conversion_rate) < 5
                          ? 'bg-red-100 text-red-600'
                          : Number(p.conversion_rate) < 10
                          ? 'bg-yellow-100 text-yellow-600'
                          : 'bg-green-100 text-green-600'
                        }`}>
                        {p.conversion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;