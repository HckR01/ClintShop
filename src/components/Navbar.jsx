import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FiMenu, FiBell, FiSun, FiMoon, FiUser, FiChevronRight, FiAlertTriangle, FiDollarSign, FiPercent } from 'react-icons/fi';
import { useApp } from '../context/AppContext';

const Navbar = ({ onToggleSidebar }) => {
  const { settings, updateSettings, notifications, user } = useApp();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // Close notifications dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format breadcrumbs from pathname
  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    if (paths.length === 0) return [{ name: 'Dashboard', active: true }];
    
    return paths.map((path, idx) => {
      const name = path.charAt(0).toUpperCase() + path.slice(1);
      const isLast = idx === paths.length - 1;
      return { name, active: isLast };
    });
  };

  const breadcrumbs = getBreadcrumbs();
  const currentTitle = breadcrumbs[breadcrumbs.length - 1]?.name || "Dashboard";

  const totalNotifications = notifications.reduce((sum, n) => sum + (n.count || 1), 0);

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 h-16 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md">
      
      {/* Left: Breadcrumbs & Toggle */}
      <div className="flex items-center gap-4">
        <button 
          onClick={onToggleSidebar}
          className="p-2 -ml-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 lg:hidden rounded-lg transition-colors"
        >
          <FiMenu className="w-5 h-5" />
        </button>

        {/* Breadcrumbs for Large Screens */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition-colors">ERP</span>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              <FiChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className={crumb.active ? "text-blue-600 dark:text-blue-400 font-semibold" : "hover:text-slate-800 dark:hover:text-slate-200 transition-colors"}>
                {crumb.name}
              </span>
            </React.Fragment>
          ))}
        </div>
        
        {/* Title for Small Screens */}
        <h1 className="sm:hidden text-lg font-bold text-slate-800 dark:text-slate-100">
          {currentTitle}
        </h1>
      </div>

      {/* Right: Theme Switch, Notifications, Profile */}
      <div className="flex items-center gap-3">
        
        {/* Theme Switcher */}
        <button
          onClick={toggleTheme}
          className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-all"
          title="Toggle Light/Dark Theme"
        >
          {settings.theme === 'light' ? <FiMoon className="w-5 h-5" /> : <FiSun className="w-5 h-5" />}
        </button>

        {/* Notifications Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-all"
          >
            <FiBell className="w-5 h-5" />
            {totalNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-950">
                {totalNotifications}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 max-h-[480px] overflow-y-auto rounded-2xl shadow-xl border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 p-4 transition-all">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Notifications</h3>
                <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{totalNotifications} Alerts</span>
              </div>

              {notifications.length === 0 ? (
                <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                  All systems operational. No alerts.
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/50"
                    >
                      <div className="flex gap-2.5 items-start">
                        {notif.id === "low-stock" && <FiAlertTriangle className="text-amber-500 w-4 h-4 mt-0.5" />}
                        {notif.id === "out-of-stock" && <FiAlertTriangle className="text-red-500 w-4 h-4 mt-0.5" />}
                        {notif.id === "pending-payments" && <FiDollarSign className="text-blue-500 w-4 h-4 mt-0.5" />}
                        {notif.id === "monthly-target" && <FiPercent className="text-emerald-500 w-4 h-4 mt-0.5" />}

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {notif.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {notif.description}
                          </p>
                          
                          {/* Progress bar for monthly target */}
                          {notif.id === "monthly-target" && (
                            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                              <div 
                                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500" 
                                style={{ width: `${notif.progress}%` }}
                              />
                            </div>
                          )}

                          {/* Preview of item names */}
                          {notif.items && (
                            <ul className="mt-2 space-y-1 pl-3 list-disc border-t border-slate-100 dark:border-slate-800/50 pt-1.5">
                              {notif.items.map((item, idx) => (
                                <li key={idx} className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {item.name} {item.stock !== undefined ? `(${item.stock} ${item.unit})` : ''}
                                  {item.amount !== undefined ? `(₹${item.amount.toLocaleString()})` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

        {/* Profile Info */}
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <FiUser className="w-4 h-4" />
          </div>
          <div className="hidden md:block text-left">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-none capitalize">
              {user?.username || 'Guest'}
            </p>
            <span className="text-[9px] font-semibold text-slate-400 leading-none">
              {user?.role || 'User'}
            </span>
          </div>
        </div>

      </div>
    </header>
  );
};

export default Navbar;
