import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import EventsPage from './pages/EventsPage';
import AlertsPage from './pages/AlertsPage';
import ProductsPage from './pages/ProductsPage';
import SegmentsPage from './pages/SegmentsPage';
import ReportsPage from './pages/ReportsPage';
import './index.css';

function App() {
  const [activePage, setActivePage] = useState('events');

  const renderPage = () => {
    switch (activePage) {
      case 'events':   return <EventsPage />;
      case 'alerts':   return <AlertsPage />;
      case 'products': return <ProductsPage />;
      case 'segments': return <SegmentsPage />;
      case 'reports':  return <ReportsPage />;
      default:         return <EventsPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">

      {/* Sidebar */}
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        {renderPage()}
      </main>

    </div>
  );
}

export default App;