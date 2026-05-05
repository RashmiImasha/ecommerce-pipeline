import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { FlashSaleAlert } from '../types';

interface Props {
  alerts: FlashSaleAlert[];
  loading: boolean;
}

const FlashSaleAlerts: React.FC<Props> = ({ alerts, loading }) => {
  return (
    <div className="bg-white rounded-xl border border-red-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle size={18} className="text-red-500" />
        <h2 className="text-lg font-semibold text-gray-800">
          Flash Sale Alerts
        </h2>
        {alerts.length > 0 && (
          <span className="ml-auto bg-red-100 text-red-600 
                           text-xs font-bold px-2 py-0.5 rounded-full">
            {alerts.length} alerts
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading alerts...</p>
      ) : alerts.length === 0 ? (
        <p className="text-gray-400 text-sm">No flash sale alerts yet.</p>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="border border-red-100 rounded-lg p-3 bg-red-50"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-red-700">
                  {alert.product_id}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(alert.created_at).toLocaleString()}
                </span>
              </div>
              <div className="flex gap-4 text-xs text-gray-600 mb-1">
                <span>👁 {alert.view_count} views</span>
                <span>🛒 {alert.purchase_count} purchases</span>
              </div>
              <p className="text-xs text-red-600">{alert.alert_message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FlashSaleAlerts;