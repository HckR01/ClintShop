import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';

// Pages
import Dashboard from './pages/dashboard/Dashboard';
import Sales from './pages/sales/Sales';
import Products from './pages/products/Products';
import Stock from './pages/stock/Stock';
import Purchase from './pages/purchase/Purchase';
import Customers from './pages/customers/Customers';
import Suppliers from './pages/suppliers/Suppliers';
import Expenses from './pages/expenses/Expenses';
import Reports from './pages/reports/Reports';
import Analytics from './pages/analytics/Analytics';
import Settings from './pages/settings/Settings';

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Authentication */}
          <Route path="/login" element={<Login />} />

          {/* Secure ERP Core Application Layout */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Redirect root to dashboard */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            
            {/* Dashboard Home */}
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Core Modules */}
            <Route path="sales" element={<Sales />} />
            <Route path="products" element={<Products />} />
            <Route path="stock" element={<Stock />} />
            <Route path="customers" element={<Customers />} />
            <Route path="suppliers" element={<Suppliers />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="reports" element={<Reports />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />

            {/* Admin-only Protected Route */}
            <Route 
              path="purchase" 
              element={
                <ProtectedRoute requiredRole="Admin">
                  <Purchase />
                </ProtectedRoute>
              } 
            />
          </Route>

          {/* 404 Catch-all redirects back to dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
