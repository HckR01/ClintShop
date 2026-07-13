import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import Toast from '../components/Toast';

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="flex w-full min-h-screen bg-transparent transition-colors duration-300">
      
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 transition-all duration-300">
        
        {/* Top Navbar */}
        <Navbar onToggleSidebar={toggleSidebar} />
        
        {/* Router Outlet for Subpages */}
        <main className="flex-grow p-6 overflow-y-auto max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
        
        {/* Animated System-wide Toasts */}
        <Toast />
        
      </div>
    </div>
  );
};

export default DashboardLayout;
