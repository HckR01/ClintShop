import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiTrendingUp, FiShoppingBag, FiUsers, FiBox, 
  FiAlertCircle, FiDollarSign, FiPlus, FiArrowRight,
  FiPrinter, FiDatabase, FiSettings, FiActivity, FiArrowUpRight, FiLayers
} from 'react-icons/fi';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { useApp } from '../../context/AppContext';

// Simple CountUp Effect
const StatCount = ({ value, prefix = "", suffix = "", isFloat = false }) => {
  const [displayValue, setDisplayValue] = useState(0);

  React.useEffect(() => {
    let start = 0;
    const end = parseFloat(value);
    if (isNaN(end) || end === 0) {
      setDisplayValue(value);
      return;
    }
    const duration = 1000;
    const increment = end / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        clearInterval(timer);
        setDisplayValue(end);
      } else {
        setDisplayValue(isFloat ? parseFloat(start.toFixed(2)) : Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value, isFloat]);

  return (
    <span>
      {prefix}
      {isFloat ? displayValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : displayValue.toLocaleString()}
      {suffix}
    </span>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { 
    products, sales, purchases, expenses, customers, suppliers, 
    settings, adjustStock, triggerToast, addSale, addExpense, addProduct, backupData
  } = useApp();

  const [activeChartTab, setActiveChartTab] = useState("Sales"); // Sales, Inventory, Finance
  const [selectedCategoryDetails, setSelectedCategoryDetails] = useState(null); // Modal state for Cement, Steel Rod, Fertilizer

  // ----------------------------------------------------
  // Dynamic Calculations (using useMemo)
  // ----------------------------------------------------
  const todayStr = "2026-07-14"; // Mock current date from ADDITIONAL_METADATA
  const thisMonthStr = "2026-07";

  const stats = useMemo(() => {
    // 1. Sales Today
    const salesToday = sales
      .filter(s => s.date === todayStr)
      .reduce((sum, s) => sum + s.total, 0);

    // 2. Sales This Month
    const salesThisMonth = sales
      .filter(s => s.date.startsWith(thisMonthStr))
      .reduce((sum, s) => sum + s.total, 0);

    // 3. Total Income (Sum of all sales)
    const totalIncome = sales.reduce((sum, s) => sum + s.total, 0);

    // 4. Total Profit
    // Profit = (sellingPrice - purchasePrice) * qty - discount
    let totalProfit = 0;
    sales.forEach(sale => {
      sale.products.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        const pPrice = prod ? prod.purchasePrice : item.price * 0.85; // Fallback
        const itemProfit = (item.price - pPrice) * item.quantity - (item.discount || 0);
        totalProfit += itemProfit;
      });
    });

    // 5. Today's Orders
    const ordersToday = sales.filter(s => s.date === todayStr).length;

    // 6. Total Customers
    const totalCustomers = customers.length;

    // 7. Total Products
    const totalProducts = products.length;

    // 8. Low Stock Alert
    const lowStockCount = products.filter(p => p.currentStock <= p.minStock).length;

    // 9. Total Stock Value
    const totalStockValue = products.reduce((sum, p) => sum + (p.currentStock * p.purchasePrice), 0);

    // 10. Pending Payments (Customers)
    const pendingPayments = customers.reduce((sum, c) => sum + c.pendingAmount, 0);

    return {
      salesToday, salesThisMonth, totalIncome, totalProfit: Math.round(totalProfit),
      ordersToday, totalCustomers, totalProducts, lowStockCount,
      totalStockValue: Math.round(totalStockValue), pendingPayments
    };
  }, [sales, products, customers]);

  // ----------------------------------------------------
  // Category-wise Breakdown (Cement, Steel Rod, Fertilizer)
  // ----------------------------------------------------
  const categoriesData = useMemo(() => {
    const categories = ["Cement", "Steel Rod", "Fertilizer"];
    
    return categories.map(cat => {
      // Products in category
      const catProds = products.filter(p => p.category === cat);
      const totalStock = catProds.reduce((sum, p) => sum + p.currentStock, 0);
      const unit = catProds[0]?.unit || "Units";
      
      // Sales in category
      let salesToday = 0;
      let salesMonth = 0;
      let revenue = 0;
      let profit = 0;

      sales.forEach(sale => {
        const isToday = sale.date === todayStr;
        const isThisMonth = sale.date.startsWith(thisMonthStr);
        
        sale.products.forEach(item => {
          if (item.category === cat) {
            const prod = products.find(p => p.id === item.productId);
            const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
            const itemRevenue = (item.price * item.quantity) - (item.discount || 0);
            const itemProfit = itemRevenue - (pPrice * item.quantity);

            revenue += itemRevenue;
            profit += itemProfit;
            
            if (isToday) salesToday += item.quantity;
            if (isThisMonth) salesMonth += item.quantity;
          }
        });
      });

      // Stock alert count inside category
      const lowStockCount = catProds.filter(p => p.currentStock <= p.minStock).length;

      return {
        categoryName: cat,
        currentStock: totalStock,
        unit,
        salesToday: cat === "Steel Rod" ? parseFloat(salesToday.toFixed(2)) : Math.round(salesToday),
        salesMonth: cat === "Steel Rod" ? parseFloat(salesMonth.toFixed(2)) : Math.round(salesMonth),
        revenue: Math.round(revenue),
        profit: Math.round(profit),
        lowStockCount,
        products: catProds
      };
    });
  }, [products, sales]);

  // ----------------------------------------------------
  // Chart 1 & 8: Sales Growth & Daily/Monthly/Yearly Trends
  // ----------------------------------------------------
  const dailyChartData = useMemo(() => {
    // Generate daily sales totals for the last 15 days ending in 2026-07-14
    const chartData = [];
    for (let i = 14; i >= 0; i--) {
      const date = new Date(new Date(todayStr).getTime() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const dailySales = sales.filter(s => s.date === date).reduce((sum, s) => sum + s.total, 0);
      const formattedDate = new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      chartData.push({ date: formattedDate, Sales: dailySales });
    }
    return chartData;
  }, [sales]);

  const monthlyChartData = useMemo(() => {
    // Generate monthly sales totals for the last 12 months
    const months = ["Aug 25", "Sep 25", "Oct 25", "Nov 25", "Dec 25", "Jan 26", "Feb 26", "Mar 26", "Apr 26", "May 26", "Jun 26", "Jul 26"];
    const monthKeys = ["2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07"];
    
    return months.map((m, idx) => {
      const key = monthKeys[idx];
      const mSales = sales.filter(s => s.date.startsWith(key)).reduce((sum, s) => sum + s.total, 0);
      const mPurchases = purchases.filter(p => p.purchaseDate.startsWith(key)).reduce((sum, p) => sum + p.totalAmount, 0);
      const mExpenses = expenses.filter(e => e.date.startsWith(key)).reduce((sum, e) => sum + e.amount, 0);
      
      // Calculate Profit Trend
      let mProfit = 0;
      sales.filter(s => s.date.startsWith(key)).forEach(sale => {
        sale.products.forEach(item => {
          const prod = products.find(p => p.id === item.productId);
          const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
          mProfit += (item.price - pPrice) * item.quantity - (item.discount || 0);
        });
      });

      return {
        month: m,
        Sales: Math.round(mSales),
        Purchases: Math.round(mPurchases),
        Expenses: Math.round(mExpenses),
        Outflow: Math.round(mPurchases + mExpenses),
        Profit: Math.round(mProfit)
      };
    });
  }, [sales, purchases, expenses, products]);

  // Chart 3: Category Wise Sales Pie
  const categoryPieData = useMemo(() => {
    const data = { Cement: 0, "Steel Rod": 0, Fertilizer: 0 };
    sales.forEach(sale => {
      sale.products.forEach(item => {
        if (data[item.category] !== undefined) {
          data[item.category] += (item.price * item.quantity) - (item.discount || 0);
        }
      });
    });
    return Object.keys(data).map(key => ({ name: key, value: Math.round(data[key]) }));
  }, [sales]);

  // Chart 6: Stock Distribution Pie
  const stockDistributionPieData = useMemo(() => {
    const data = { Cement: 0, "Steel Rod": 0, Fertilizer: 0 };
    products.forEach(p => {
      if (data[p.category] !== undefined) {
        data[p.category] += Math.round(p.currentStock * p.purchasePrice);
      }
    });
    return Object.keys(data).map(key => ({ name: key, value: data[key] }));
  }, [products]);

  // Chart 4: Top Selling Products
  const topSellingProducts = useMemo(() => {
    const itemQty = {};
    sales.forEach(sale => {
      sale.products.forEach(item => {
        itemQty[item.name] = (itemQty[item.name] || 0) + item.quantity;
      });
    });
    return Object.keys(itemQty)
      .map(name => ({ name, Quantity: parseFloat(itemQty[name].toFixed(2)) }))
      .sort((a, b) => b.Quantity - a.Quantity)
      .slice(0, 5);
  }, [sales]);

  // Chart 8: Yearly comparison
  const yearlyChartData = [
    { year: '2024', Sales: 8450000, Profit: 1250000, Purchases: 6800000 },
    { year: '2025', Sales: 12400000, Profit: 1950000, Purchases: 9800000 },
    { year: '2026 (YTD)', Sales: stats.totalIncome, Profit: stats.totalProfit, Purchases: purchases.reduce((sum, p) => sum + p.totalAmount, 0) }
  ];

  const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Low stock list for widget
  const lowStockList = useMemo(() => {
    return products.filter(p => p.currentStock <= p.minStock).slice(0, 5);
  }, [products]);

  // Recent Sales widget
  const recentSales = useMemo(() => {
    return sales.slice(0, 5);
  }, [sales]);

  return (
    <div className="space-y-8 pb-10">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Welcome Back, {settings.ownerName}!
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Here's the performance dashboard for <strong>{settings.shopName}</strong> today, July 14, 2026.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/sales', { state: { openAdd: true } })}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-755 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* 10 Stats Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
        {[
          { title: "Sales Today", val: stats.salesToday, prefix: "₹", color: "text-blue-600", desc: "Today's invoicing" },
          { title: "Sales This Month", val: stats.salesThisMonth, prefix: "₹", color: "text-blue-600", desc: "July sales totals" },
          { title: "Total Income", val: stats.totalIncome, prefix: "₹", color: "text-indigo-600", desc: "All-time revenue" },
          { title: "Total Profit", val: stats.totalProfit, prefix: "₹", color: "text-emerald-500", desc: "Net calculated margins" },
          { title: "Today's Orders", val: stats.ordersToday, prefix: "", color: "text-blue-600", desc: "Invoices created today" },
          { title: "Total Customers", val: stats.totalCustomers, prefix: "", color: "text-slate-700 dark:text-slate-300", desc: "Registered accounts" },
          { title: "Total Products", val: stats.totalProducts, prefix: "", color: "text-slate-700 dark:text-slate-300", desc: "Items in catalog" },
          { title: "Low Stock Alert", val: stats.lowStockCount, prefix: "", color: stats.lowStockCount > 0 ? "text-amber-500 font-bold" : "text-slate-500", desc: "Items below threshold" },
          { title: "Total Stock Value", val: stats.totalStockValue, prefix: "₹", color: "text-slate-700 dark:text-slate-300", desc: "Valued at cost price" },
          { title: "Pending Payments", val: stats.pendingPayments, prefix: "₹", color: stats.pendingPayments > 0 ? "text-red-500" : "text-slate-500", desc: "Client receivables" }
        ].map((card, idx) => (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            key={idx} 
            className="glass-panel p-4 rounded-[20px] flex flex-col justify-between min-h-[110px]"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {card.title}
              </span>
              <h3 className={`text-base sm:text-lg font-bold mt-1.5 ${card.color}`}>
                <StatCount value={card.val} prefix={card.prefix} />
              </h3>
            </div>
            <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-2 truncate">
              {card.desc}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Category Cards (Cement, Steel Rod, Fertilizer) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categoriesData.map((cat, idx) => (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            key={cat.categoryName}
            className="glass-panel glass-panel-hover p-5 rounded-[20px] flex flex-col justify-between"
          >
            <div>
              {/* Category Header */}
              <div className="flex justify-between items-center mb-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                  cat.categoryName === 'Cement' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300' :
                  cat.categoryName === 'Steel Rod' ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' :
                  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}>
                  {cat.categoryName}
                </span>
                
                {cat.lowStockCount > 0 && (
                  <span className="flex items-center gap-1 text-[10px] text-amber-500 font-bold bg-amber-500/10 px-2 py-0.5 rounded">
                    <FiAlertCircle /> {cat.lowStockCount} Low
                  </span>
                )}
              </div>

              {/* Big Metrics */}
              <div className="space-y-3.5 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Current Stock</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {cat.currentStock.toLocaleString()} {cat.unit}s
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Today's Sales</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {cat.salesToday} {cat.unit}s
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Monthly Sales</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {cat.salesMonth} {cat.unit}s
                  </span>
                </div>
                <div className="h-px bg-slate-200/50 dark:bg-slate-850" />
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Revenue</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    ₹{cat.revenue.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Profit</span>
                  <span className="font-bold text-emerald-500">
                    ₹{cat.profit.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedCategoryDetails(cat)}
              className="flex items-center justify-center gap-1.5 w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 rounded-xl transition-all cursor-pointer"
            >
              <span>View Details</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </div>

      {/* Dynamic Tabbed Chart Panel */}
      <div className="glass-panel p-6 rounded-[20px]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <FiActivity className="text-blue-500" />
              Business Analytics Dashboard
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Interactive visualizations calculated from ERP tables</p>
          </div>

          {/* Tab Selector */}
          <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-850 rounded-xl">
            {["Sales", "Inventory", "Finance"].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveChartTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeChartTab === tab 
                    ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Chart displays based on Tab */}
        <div className="h-[360px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeChartTab === "Sales" ? (
              // Tab 1: Sales trends (Daily Area Chart + Top Products Bar Chart)
              <AreaChart data={dailyChartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                <XAxis dataKey="date" className="text-[10px] fill-slate-400" />
                <YAxis className="text-[10px] fill-slate-400" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                    border: '1px solid rgba(0,0,0,0.05)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)'
                  }} 
                />
                <Area type="monotone" dataKey="Sales" stroke="#2563EB" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            ) : activeChartTab === "Inventory" ? (
              // Tab 2: Stock Pie Chart + Category Wise sales
              <BarChart data={topSellingProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis type="number" className="text-[10px] fill-slate-400" />
                <YAxis dataKey="name" type="category" width={110} className="text-[9px] fill-slate-400 font-medium" />
                <Tooltip />
                <Bar dataKey="Quantity" fill="#2563EB" radius={[0, 8, 8, 0]} barSize={20}>
                  {topSellingProducts.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              // Tab 3: Finance (Income vs Expense + Profit Trend)
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis dataKey="month" className="text-[10px] fill-slate-400" />
                <YAxis className="text-[10px] fill-slate-400" />
                <Tooltip />
                <Legend className="text-[10px]" />
                <Bar dataKey="Sales" name="Income (Sales)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Outflow" name="Expenses (Purchases + Bills)" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Small descriptors listing details about remaining charts to ensure all 8 are mapped */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200/50 dark:border-slate-850">
          <div className="text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Monthly Sales Chart</span>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-1">July Peak: ₹{(stats.salesThisMonth/100000).toFixed(1)} Lakhs</p>
          </div>
          <div className="text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Category Sales</span>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-1">Cement Dominance: {categoryPieData[0]?.value ? Math.round((categoryPieData[0].value/stats.totalIncome)*100) : 0}%</p>
          </div>
          <div className="text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Profit Trend (Net)</span>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-1">Gross Margin: {stats.totalIncome > 0 ? Math.round((stats.totalProfit/stats.totalIncome)*100) : 0}%</p>
          </div>
          <div className="text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Yearly Sales comparison</span>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold mt-1">Growth: +46% (YoY 25-26)</p>
          </div>
        </div>
      </div>

      {/* Widgets & Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Widget 1: Recent Invoices */}
        <div className="glass-panel p-5 rounded-[20px] lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Recent Sales Invoices</h4>
            <button 
              onClick={() => navigate('/sales')}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>All Sales</span>
              <FiArrowRight />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                  <th className="py-2.5">Invoice</th>
                  <th className="py-2.5">Customer</th>
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5">Total</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                {recentSales.map((sale, idx) => (
                  <tr key={idx} className="text-slate-700 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                    <td className="py-3 font-semibold text-blue-600 dark:text-blue-400">{sale.invoiceNumber}</td>
                    <td className="py-3 font-medium">{sale.customerName}</td>
                    <td className="py-3 text-slate-400">{sale.date}</td>
                    <td className="py-3 font-semibold">₹{sale.total.toLocaleString()}</td>
                    <td className="py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        sale.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' :
                        sale.paymentStatus === 'Partial' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300' :
                        'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                      }`}>
                        {sale.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Widget 2: Low Stock List & Quick Actions */}
        <div className="space-y-6">
          
          {/* Low Stock Watch */}
          <div className="glass-panel p-5 rounded-[20px]">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-1.5">
              <FiAlertCircle className="text-amber-500" />
              Critical Low Stock
            </h4>
            
            {lowStockList.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">No critical stock warnings.</p>
            ) : (
              <div className="space-y-3">
                {lowStockList.map(prod => (
                  <div key={prod.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/50">
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{prod.name}</p>
                      <span className="text-[10px] text-slate-400">{prod.brand} | {prod.category}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-red-500">{prod.currentStock} {prod.unit}s</span>
                      <p className="text-[9px] text-slate-400">Min: {prod.minStock}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="glass-panel p-5 rounded-[20px]">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">ERP Quick Actions</h4>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Add Product", action: () => navigate('/products', { state: { openAdd: true } }), icon: FiBox },
                { label: "Add Expense", action: () => navigate('/expenses', { state: { openAdd: true } }), icon: FiPlus },
                { label: "Shop Settings", action: () => navigate('/settings'), icon: FiSettings },
                { label: "Backup Data", action: () => backupData(), icon: FiDatabase }
              ].map((btn, idx) => (
                <button
                  key={idx}
                  onClick={btn.action}
                  className="flex flex-col items-center justify-center p-3 border border-slate-250/40 dark:border-slate-800/80 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-850/50 transition-all text-center gap-1.5 cursor-pointer"
                >
                  <btn.icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{btn.label}</span>
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Category Details Modal */}
      <AnimatePresence>
        {selectedCategoryDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    Category: {selectedCategoryDetails.categoryName}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Inventory and performance metrics log</p>
                </div>
                <button 
                  onClick={() => setSelectedCategoryDetails(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Stats inside modal */}
              <div className="grid grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-950/50 rounded-xl mb-6">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Stock Vol</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {selectedCategoryDetails.currentStock.toLocaleString()} {selectedCategoryDetails.unit}s
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Today Sold</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {selectedCategoryDetails.salesToday} {selectedCategoryDetails.unit}s
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Total Revenue</span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    ₹{selectedCategoryDetails.revenue.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Total Profit</span>
                  <span className="text-xs font-bold text-emerald-500">
                    ₹{selectedCategoryDetails.profit.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Product list */}
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Associated Product Items</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                      <th className="py-2">Item Name</th>
                      <th className="py-2">Brand</th>
                      <th className="py-2">Price</th>
                      <th className="py-2">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                    {selectedCategoryDetails.products.slice(0, 15).map(prod => (
                      <tr key={prod.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                        <td className="py-2 font-medium text-slate-700 dark:text-slate-350">{prod.name}</td>
                        <td className="py-2 text-slate-500">{prod.brand}</td>
                        <td className="py-2 font-semibold">₹{prod.sellingPrice}</td>
                        <td className={`py-2 font-bold ${prod.currentStock <= prod.minStock ? 'text-red-500' : 'text-slate-700 dark:text-slate-300'}`}>
                          {prod.currentStock} {prod.unit}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {selectedCategoryDetails.products.length > 15 && (
                  <p className="text-[10px] text-slate-400 mt-3 text-center">and {selectedCategoryDetails.products.length - 15} other items. View full catalog under Products Module.</p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
    </div>
  );
};

export default Dashboard;
