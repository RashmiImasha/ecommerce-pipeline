import React, { useRef, useState, useEffect } from 'react';
import { Activity, Eye, ShoppingCart, TrendingUp } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  getRecentEvents, getEventSummary,
  getHourlyEvents, getAvailableDates
} from '../api';
import StatCard from '../components/StatCard';
import LiveEventFeed from '../components/LiveEventFeed';
import DateFilter from '../components/DateFilter';

const EventsPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [summary, setSummary] = useState<any[]>([]);
  const [hourly, setHourly] = useState<any[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load available dates once
  useEffect(() => {
    getAvailableDates().then((res) => {
      setAvailableDates(res.data.dates.map((d: any) => d.date));
    });
  }, []);

  useEffect(() => {
    getAvailableDates().then((res) => {
      setAvailableDates(res.data.dates.map((d: any) => d.date));
    }).catch(() => {});
  }, []);

  const fetchData = async (date: string) => {
    try {
      setEventsLoading(true);
      const [eventsRes, summaryRes, hourlyRes] = await Promise.all([
        getRecentEvents(25, date || undefined),
        getEventSummary(date || undefined),
        getHourlyEvents(date || undefined),
      ]);
      setEvents(eventsRes.data.events || []);
      setSummary(summaryRes.data.summary || []);
      setHourly(hourlyRes.data.hourly || []);
    } catch (err) {
      console.error('Failed to fetch event data:', err);
    } finally {
      setEventsLoading(false);
    }
  };

  useEffect(() => {
    fetchData(selectedDate);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      fetchData(selectedDate);
    }, 8000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [selectedDate]);

 

  const totalViews = summary.find(
    (s: any) => s.event_type === 'view'
  )?.count || 0;
  const totalPurchases = summary.find(
    (s: any) => s.event_type === 'purchase'
  )?.count || 0;
  const totalCarts = summary.find(
    (s: any) => s.event_type === 'add_to_cart'
  )?.count || 0;
  const totalEvents = Number(totalViews) +
    Number(totalPurchases) + Number(totalCarts);

  const hourlyChartData = hourly.reduce((acc: any[], row: any) => {
    const hour = new Date(row.hour).toLocaleTimeString([], {
      hour: '2-digit', minute: '2-digit'
    });
    const existing = acc.find((d) => d.hour === hour);
    if (existing) {
      existing[row.event_type] = row.count;
    } else {
      acc.push({ hour, [row.event_type]: row.count });
    }
    return acc;
  }, []);

  return (
    <div className="space-y-6">

      {/* Header + Date Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity size={22} className="text-blue-500" />
            Events
          </h1>
          <p className="text-gray-500 text-sm mt-1">Live clickstream event monitoring</p>
        </div>
        <DateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          availableDates={availableDates}
        />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Events"
          value={totalEvents.toLocaleString()}
          icon={Activity} color="blue"
          subtitle={selectedDate || 'All time'} />
        <StatCard title="Views"
          value={Number(totalViews).toLocaleString()}
          icon={Eye} color="blue"
          subtitle={selectedDate || 'All time'} />
        <StatCard title="Purchases"
          value={Number(totalPurchases).toLocaleString()}
          icon={ShoppingCart} color="green"
          subtitle={selectedDate || 'All time'} />
        <StatCard title="Cart Adds"
          value={Number(totalCarts).toLocaleString()}
          icon={TrendingUp} color="yellow"
          subtitle={selectedDate || 'All time'} />
      </div>

      {/* Hourly Chart + Live Feed */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-800 mb-4">
            Events Per Hour
            {selectedDate && (
              <span className="text-sm font-normal 
                               text-gray-400 ml-2">
                — {selectedDate}
              </span>
            )}
          </h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={hourlyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="view"
                stroke="#3b82f6" strokeWidth={2}
                dot={false} name="Views" />
              <Line type="monotone" dataKey="purchase"
                stroke="#10b981" strokeWidth={2}
                dot={false} name="Purchases" />
              <Line type="monotone" dataKey="add_to_cart"
                stroke="#f59e0b" strokeWidth={2}
                dot={false} name="Cart Adds" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <LiveEventFeed events={events} loading={eventsLoading} />
      </div>

      {/* Event Type Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-800 mb-4">
          Event Type Breakdown
        </h2>
        <div className="space-y-3">
          {summary.map((s: any, i: number) => {
            const pct = totalEvents > 0
              ? Math.round(s.count / totalEvents * 100) : 0;
            const colors: Record<string, string> = {
              view: 'bg-blue-500',
              purchase: 'bg-green-500',
              add_to_cart: 'bg-yellow-500'
            };
            return (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 capitalize">
                    {s.event_type.replace('_', ' ')}
                  </span>
                  <span className="text-gray-800 font-medium">
                    {Number(s.count).toLocaleString()} ({pct}%)
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div
                    className={`h-2 rounded-full 
                      ${colors[s.event_type] || 'bg-gray-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EventsPage;