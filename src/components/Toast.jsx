import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import { useApp } from '../context/AppContext';

const Toast = () => {
  const { toastMessage, setToastMessage } = useApp();

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 4000); // Auto close after 4 seconds
      return () => clearTimeout(timer);
    }
  }, [toastMessage, setToastMessage]);

  if (!toastMessage) return null;

  const { message, type } = toastMessage;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <FiCheckCircle className="text-emerald-500 w-5 h-5 flex-shrink-0" />;
      case 'error':
        return <FiAlertCircle className="text-red-500 w-5 h-5 flex-shrink-0" />;
      case 'warning':
        return <FiAlertCircle className="text-amber-500 w-5 h-5 flex-shrink-0" />;
      case 'info':
      default:
        return <FiInfo className="text-blue-500 w-5 h-5 flex-shrink-0" />;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'success':
        return 'border-l-4 border-l-emerald-500';
      case 'error':
        return 'border-l-4 border-l-red-500';
      case 'warning':
        return 'border-l-4 border-l-amber-500';
      case 'info':
      default:
        return 'border-l-4 border-l-blue-500';
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9999] pointer-events-none">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border border-slate-200/50 dark:border-slate-800/50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md ${getBorderColor()} min-w-[280px] max-w-sm`}
        >
          {getIcon()}
          <span className="text-sm font-medium text-slate-800 dark:text-slate-100 flex-grow">
            {message}
          </span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
          >
            <FiX className="w-4 h-4" />
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default Toast;
