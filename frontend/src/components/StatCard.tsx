import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}

const colorMap = {
  blue:   'bg-blue-50 text-blue-600 border-blue-200',
  green:  'bg-green-50 text-green-600 border-green-200',
  yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
  red:    'bg-red-50 text-red-600 border-red-200',
  purple: 'bg-purple-50 text-purple-600 border-purple-200',
};

const iconColorMap = {
  blue:   'bg-blue-100 text-blue-600',
  green:  'bg-green-100 text-green-600',
  yellow: 'bg-yellow-100 text-yellow-600',
  red:    'bg-red-100 text-red-600',
  purple: 'bg-purple-100 text-purple-600',
};

const StatCard: React.FC<StatCardProps> = ({
  title, value, subtitle, icon: Icon, color
}) => {
  return (
    <div className={`rounded-xl border p-5 ${colorMap[color]} flex items-center gap-4`}>
      <div className={`p-3 rounded-lg ${iconColorMap[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-sm font-medium opacity-70">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
        {subtitle && (
          <p className="text-xs opacity-60 mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
};

export default StatCard;