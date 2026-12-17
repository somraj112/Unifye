import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar, { MobileNavigation } from '../components/Sidebar';
import Topbar from '../components/Topbar';

const MainLayout = () => {
  return (
    <div className="app-layout min-h-dvh bg-(--ivory) flex font-sans text-gray-900">
      {/* Sidebar - Hidden on mobile, fixed on desktop */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 flex flex-col md:ml-64">
        <Topbar />
        
        {/* Scrollable Content */}
        <main className="min-w-0 flex-grow px-4 wrap-anywhere md:p-6">
          <Outlet />
        </main>
        <MobileNavigation />
      </div>
    </div>
  );
};

export default MainLayout;
