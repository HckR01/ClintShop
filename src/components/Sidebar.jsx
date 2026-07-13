import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  FiGrid, FiTrendingUp, FiBox, FiLayers, FiUsers, 
  FiTruck, FiShoppingBag, FiCreditCard, FiFileText, 
  FiPieChart, FiSettings, FiLogOut, FiActivity
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout, settings } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: FiGrid },
    { name: "Sales", path: "/sales", icon: FiTrendingUp },
    { name: "Products", path: "/products", icon: FiBox },
    { name: "Stock", path: "/stock", icon: FiLayers },
    { name: "Customers", path: "/customers", icon: FiUsers },
    { name: "Suppliers", path: "/suppliers", icon: FiTruck },
    { name: "Purchase", path: "/purchase", icon: FiShoppingBag },
    { name: "Expenses", path: "/expenses", icon: FiCreditCard },
    { name: "Reports", path: "/reports", icon: FiFileText },
    { name: "Analytics", path: "/analytics", icon: FiPieChart },
    { name: "Settings", path: "/settings", icon: FiSettings }
  ];

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      <aside className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 h-screen border-r border-slate-200/50 dark:border-slate-800/50 transition-all duration-300 transform bg-white/80 dark:bg-slate-950/80 backdrop-blur-md lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Header / Logo */}
        <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 shadow-lg shadow-blue-500/30">
            <FiActivity className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100 line-clamp-1">
              {settings.shopName.split(' ')[0]} ERP
            </h1>
            <span className="text-[10px] font-semibold text-blue-600 uppercase tracking-widest">
              Soft UI Edition
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => lgDeviceToggle()}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                  ${isActive 
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 translate-x-1' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 hover:text-slate-800 dark:hover:text-slate-200'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Card at the bottom */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/50">
          {user && (
            <div className="flex items-center gap-3 px-2 py-2 mb-3 rounded-lg">
              <div className="flex items-center justify-center w-10 h-10 font-bold text-white bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-full shadow">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate capitalize">
                  {user.username}
                </p>
                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wide uppercase ${user.role === 'Admin' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'}`}>
                  {user.role}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-950/50 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
          >
            <FiLogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );

  function lgDeviceToggle() {
    // Automatically close sidebar on route change for mobile screen sizes
    if (window.innerWidth < 1024) {
      toggleSidebar();
    }
  }
};

export default Sidebar;
