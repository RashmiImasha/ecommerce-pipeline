import React from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar, X } from 'lucide-react';

interface Props {
  selectedDate: string;
  onDateChange: (date: string) => void;
  availableDates?: string[];
}

const DateFilter: React.FC<Props> = ({
  selectedDate,
  onDateChange,
  availableDates = [],
}) => {

  // Convert string dates to Date objects for the picker
  const highlightDates = availableDates.map((d) => new Date(d));

  const selectedDateObj = selectedDate ? new Date(selectedDate) : null;

  const handleChange = (date: Date | null) => {
    if (date) {
      // Format to YYYY-MM-DD
      const formatted = date.toISOString().split('T')[0];
      onDateChange(formatted);
    } else {
      onDateChange('');
    }
  };

  // Only allow selecting dates that have data
  const isDateAvailable = (date: Date) => {
    if (availableDates.length === 0) return true;
    const formatted = date.toISOString().split('T')[0];
    return availableDates.includes(formatted);
  };

  return (
    <div className="flex items-center gap-3">

      {/* Calendar Picker */}
      <div className="relative">
        <div className="flex items-center gap-2 bg-white border
                        border-gray-200 rounded-lg px-3 py-2
                        hover:border-blue-300 transition-colors">
          <Calendar size={15} className="text-gray-400 shrink-0" />
          <DatePicker
            selected={selectedDateObj}
            onChange={handleChange}
            placeholderText="Select a date"
            dateFormat="yyyy-MM-dd"
            filterDate={isDateAvailable}
            highlightDates={highlightDates}
            isClearable={false}
            className="text-sm text-gray-700 bg-transparent
                       outline-none cursor-pointer w-32"
            calendarClassName="shadow-lg border border-gray-200
                               rounded-xl overflow-hidden"
          />
        </div>
      </div>

      {/* Clear Button */}
      {selectedDate && (
        <button
          onClick={() => onDateChange('')}
          className="flex items-center gap-1 text-xs text-gray-400
                     hover:text-red-500 transition-colors bg-white
                     border border-gray-200 rounded-lg px-2 py-2"
        >
          <X size={13} />
          Clear
        </button>
      )}

      {/* Active Filter Badge */}
      {selectedDate && (
        <span className="text-xs bg-blue-100 text-blue-600
                         px-2 py-1 rounded-full font-medium">
          {new Date(selectedDate).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })}
        </span>
      )}

      {/* No date selected badge */}
      {!selectedDate && (
        <span className="text-xs bg-gray-100 text-gray-500
                         px-2 py-1 rounded-full">
          All time
        </span>
      )}
    </div>
  );
};

export default DateFilter;