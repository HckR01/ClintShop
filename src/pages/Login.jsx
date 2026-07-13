import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { FiUser, FiLock, FiActivity, FiKey } from 'react-icons/fi';
import { useApp } from '../context/AppContext';

const Login = () => {
  const { login, user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState("Admin"); // Default role selection
  
  // If user is already logged in, redirect them to dashboard
  React.useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    defaultValues: {
      username: '',
      password: ''
    }
  });

  const from = location.state?.from?.pathname || "/dashboard";

  const onSubmit = (data) => {
    const success = login(data.username, data.password, role);
    if (success) {
      navigate(from, { replace: true });
    }
  };

  // Quick helper to fill credentials
  const fillCredentials = (userType) => {
    if (userType === 'Admin') {
      setValue('username', 'admin');
      setValue('password', 'admin');
      setRole('Admin');
    } else {
      setValue('username', 'staff');
      setValue('password', 'staff');
      setRole('Staff');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-full px-4 bg-transparent text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Background soft shapes */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-panel p-8 rounded-[20px] shadow-2xl relative z-10"
      >
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 shadow-xl shadow-blue-500/30 mb-4">
            <FiActivity className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-850 dark:text-white">Shop ERP Dashboard</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Sign in to manage your inventory and sales</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          
          {/* Role selection toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Select User Role</label>
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-xl">
              <button
                type="button"
                onClick={() => setRole("Admin")}
                className={`py-2 rounded-lg text-xs font-bold transition-all duration-200 ${role === 'Admin' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
              >
                Administrator
              </button>
              <button
                type="button"
                onClick={() => setRole("Staff")}
                className={`py-2 rounded-lg text-xs font-bold transition-all duration-200 ${role === 'Staff' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
              >
                Staff Member
              </button>
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <FiUser className="w-5 h-5" />
              </span>
              <input
                type="text"
                {...register("username", { required: "Username is required" })}
                className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-xl text-sm outline-none transition-all dark:text-white"
                placeholder="Enter username"
              />
            </div>
            {errors.username && <p className="text-red-500 text-xs mt-1 font-medium">{errors.username.message}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <FiLock className="w-5 h-5" />
              </span>
              <input
                type="password"
                {...register("password", { required: "Password is required" })}
                className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-xl text-sm outline-none transition-all dark:text-white"
                placeholder="Enter password"
              />
            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1 font-medium">{errors.password.message}</p>}
          </div>

          {/* Login Button */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/20 transition-colors mt-2"
          >
            Sign In
          </motion.button>
        </form>

        {/* Demo Accounts Panel */}
        <div className="mt-8 pt-6 border-t border-slate-200/50 dark:border-slate-800/50 text-center">
          <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5 mb-3 font-semibold">
            <FiKey className="w-3.5 h-3.5" />
            Quick Demo Login
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => fillCredentials('Admin')}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all text-slate-600 dark:text-slate-300"
            >
              Admin Account
            </button>
            <button
              onClick={() => fillCredentials('Staff')}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-all text-slate-600 dark:text-slate-300"
            >
              Staff Account
            </button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};

export default Login;
