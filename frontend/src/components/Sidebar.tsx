import React from 'react';
import {
  Activity, Bell, Package,
  Users, FileText, ShoppingCart
} from 'lucide-react';

export type Page = 'events' | 'alerts' | 'products' | 'segments' | 'reports';

interface Props {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

const navItems = [
  { id: 'events',   label: 'Events',   icon: Activity,    color: 'text-blue-400' },
  { id: 'alerts',   label: 'Alerts',   icon: Bell,        color: 'text-red-400' },
  { id: 'products', label: 'Products', icon: Package,     color: 'text-yellow-400' },
  { id: 'segments', label: 'Segments', icon: Users,       color: 'text-green-400' },
  { id: 'reports',  label: 'Reports',  icon: FileText,    color: 'text-purple-400' },
] as const;

const Sidebar: React.FC<Props> = ({ activePage, onNavigate }) => {
  return (
    <aside className="w-56 min-h-screen bg-gray-900 border-r 
                      border-gray-800 flex flex-col">

      {/* Logo */}
      <div className="px-5 py-6 border-b border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-500 rounded-lg 
                          flex items-center justify-center">
            <ShoppingCart size={16} className="text-white" />
          </div>
          <div>
            <p className="text-white text-sm font-bold leading-none">
              E-Commerce
            </p>
            <p className="text-gray-500 text-xs mt-0.5">
              Analytics
            </p>
          </div>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ id, label, icon: Icon, color }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id as Page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 
                         rounded-lg text-sm font-medium transition-all
                         ${isActive
                           ? 'bg-gray-800 text-white'
                           : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                         }`}
            >
              <Icon
                size={17}
                className={isActive ? color : 'text-gray-500'}
              />
              {label}
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 
                                 bg-blue-400 rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-800">
        <p className="text-gray-600 text-xs">
          Pipeline v1.0.0
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="w-1.5 h-1.5 bg-green-400 
                           rounded-full animate-pulse" />
          <p className="text-green-400 text-xs">Live</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;