import React, { useState, useEffect, useRef } from 'react';
import { Bell, AlertTriangle } from 'lucide-react';
import { getFlashSaleAlerts, getAlertSummary, getAlertDates } from '../api';
import FlashSaleAlerts from '../components/FlashSaleAlerts';
import DateFilter from '../components/DateFilter';

const AlertsPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [alertSummary, setAlertSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    getAlertDates().then((res) => {
      setAvailableDates(res.data.dates.map((d: any) => d.date));
    }).catch(() => {});
  }, []);

  const fetchData = async (date: string) => {
    try {
      setLoading(true);
      const [alertsRes, summaryRes] = await Promise.all([
        getFlashSaleAlerts(date || undefined),
        getAlertSummary(date || undefined),
      ]);
      setAlerts(alertsRes.data.alerts || []);
      setAlertSummary(summaryRes.data.alert_summary || []);
    } catch (err) {
      console.error('Failed to fetch alert data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(selectedDate);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      fetchData(selectedDate);
    }, 10000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [selectedDate]);

  return (
    <div className="space-y-6">

      {/* Header + Date Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell size={22} className="text-red-500" />Flash Sale Alerts
          </h1>
          <p className="text-gray-500 text-sm mt-1">Products with high views but low purchases
          </p>
        </div>
        <DateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          availableDates={availableDates}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <p className="text-red-600 text-sm font-medium">Total Alerts</p>
          <p className="text-3xl font-bold text-red-700 mt-1">{alerts.length}</p>
          <p className="text-red-400 text-xs mt-1">
            {selectedDate ? selectedDate : 'All time'}
          </p>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
          <p className="text-orange-600 text-sm font-medium">Products Affected</p>
          <p className="text-3xl font-bold text-orange-700 mt-1">
            {alertSummary.length}
          </p>
          <p className="text-orange-400 text-xs mt-1">
            {selectedDate ? selectedDate : 'All time'}
          </p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
          <p className="text-yellow-600 text-sm font-medium">Latest Alert</p>
          <p className="text-sm font-bold text-yellow-700 mt-2">
            {alerts[0]
              ? new Date(alerts[0].created_at).toLocaleString()
              : 'None yet'}
          </p>
        </div>
      </div>

      {/* Alert Feed */}
      <FlashSaleAlerts alerts={alerts} loading={loading} />

      {/* Alert Summary Per Product */}
      {alertSummary.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-800 mb-4">
            Alert Count Per Product
            {selectedDate && (
              <span className="text-sm font-normal
                               text-gray-400 ml-2">
                — {selectedDate}
              </span>
            )}
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs border-b bg-gray-50">
                <th className="text-left py-3 px-3">Product ID</th>
                <th className="text-left py-3 px-3">Product Name</th>
                <th className="text-left py-3 px-3">Category</th>
                <th className="text-right py-3 px-3">Total Alerts</th>
                <th className="text-right py-3 px-3">Latest Alert</th>
              </tr>
            </thead>
            <tbody>
              {alertSummary.map((a: any, i: number) => (
                <tr key={i}
                  className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-3 font-medium text-gray-800">
                    <span className="flex items-center gap-2">
                      <AlertTriangle size={14}
                        className="text-red-400" />
                      {a.product_id}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-gray-800">
                    <div className="flex items-center gap-2">{a.product_name}</div>
                  </td>
                  <td className="py-3 px-3 font-medium text-gray-800">
                    <div className="flex items-center gap-2">{a.category}</div>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span className="bg-red-100 text-red-600
                                     text-xs font-bold px-2 py-0.5
                                     rounded-full">
                      {a.alert_count}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-gray-500">
                    {new Date(a.latest_alert).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AlertsPage;