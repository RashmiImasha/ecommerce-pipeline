import React from 'react';
import type { ClickstreamEvent } from '../types';

interface Props {
  events: ClickstreamEvent[];
  loading: boolean;
}

const eventColors: Record<string, string> = {
  view:         'bg-blue-100 text-blue-700',
  add_to_cart:  'bg-yellow-100 text-yellow-700',
  purchase:     'bg-green-100 text-green-700',
};

const LiveEventFeed: React.FC<Props> = ({ events, loading }) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800">
          Live Event Feed
        </h2>
        <span className="flex items-center gap-1.5 text-xs text-green-600">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Live
        </span>
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading events...</p>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {events.slice(0, 30).map((event) => (
            <div
              key={event.id}
              className="flex items-center justify-between
                         py-2 px-3 rounded-lg bg-gray-50
                         hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2 py-0.5 
                                  rounded-full ${eventColors[event.event_type]}`}>
                  {event.event_type.replace('_', ' ')}
                </span>
                <span className="text-xs text-gray-500 font-mono">
                  {event.product_id}
                </span>
              </div>
              <span className="text-xs text-gray-400">
                {new Date(event.ingested_at).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LiveEventFeed;