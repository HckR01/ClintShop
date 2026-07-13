import React, { useMemo } from 'react';
import { 
  FiPieChart, FiTrendingUp, FiTrendingDown, FiActivity, FiUsers, FiBox, FiDollarSign 
} from 'react-icons/fi';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Cell, LineChart, Line 
} from 'recharts';
import { useApp } from '../../context/AppContext';

const Analytics = () => {
  const { sales, purchases, products, expenses, customers } = useApp();

  const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Calculations for last 12 months datasets
  const monthlyAnalyticsData = useMemo(() => {
    const months = ["Aug 25", "Sep 25", "Oct 25", "Nov 25", "Dec 25", "Jan 26", "Feb 26", "Mar 26", "Apr 26", "May 26", "Jun 26", "Jul 26"];
    const monthKeys = ["2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07"];
    
    let previousMonthSales = 450000; // base seed for first month comparison
    let cumulativeRevenue = 0;

    return months.map((m, idx) => {
      const key = monthKeys[idx];
      
      const mSales = sales.filter(s => s.date.startsWith(key)).reduce((sum, s) => sum + s.total, 0);
      const mPurchases = purchases.filter(p => p.purchaseDate.startsWith(key)).reduce((sum, p) => sum + p.totalAmount, 0);
      const mExpenses = expenses.filter(e => e.date.startsWith(key)).reduce((sum, e) => sum + e.amount, 0);

      // Profit calculation
      let mProfit = 0;
      sales.filter(s => s.date.startsWith(key)).forEach(sale => {
        sale.products.forEach(item => {
          const prod = products.find(p => p.id === item.productId);
          const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
          mProfit += (item.price - pPrice) * item.quantity - (item.discount || 0);
        });
      });

      cumulativeRevenue += mSales;

      // Sales growth rate
      const growthPct = previousMonthSales > 0 ? parseFloat((((mSales - previousMonthSales) / previousMonthSales) * 100).toFixed(1)) : 0;
      previousMonthSales = mSales;

      // Customer signups count by month
      const signupCount = customers.filter(c => c.lastPurchaseDate.startsWith(key)).length;

      return {
        month: m,
        Revenue: Math.round(mSales),
        Purchases: Math.round(mPurchases),
        Expenses: Math.round(mExpenses),
        Profit: Math.round(mProfit),
        GrowthRate: growthPct,
        Signups: signupCount,
        Cumulative: Math.round(cumulativeRevenue)
      };
    });
  }, [sales, purchases, expenses, products, customers]);

  // Category yield percentage margin
  const categoryMargins = useMemo(() => {
    const categories = ["Cement", "Steel Rod", "Fertilizer"];
    
    return categories.map(cat => {
      let revenue = 0;
      let cost = 0;
      
      sales.forEach(sale => {
        sale.products.forEach(item => {
          if (item.category === cat) {
            revenue += item.total;
            const prod = products.find(p => p.id === item.productId);
            const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
            cost += pPrice * item.quantity;
          }
        });
      });

      const profit = revenue - cost;
      const pct = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

      return { name: cat, Revenue: revenue, Profit: profit, Margin: pct };
    });
  }, [sales, products]);

  // High Margin Leaderboard
  const productMarginsLeaderboard = useMemo(() => {
    return products
      .map(p => {
        const marginAmt = p.sellingPrice - p.purchasePrice;
        const marginPct = p.sellingPrice > 0 ? Math.round((marginAmt / p.sellingPrice) * 100) : 0;
        return { name: p.name, category: p.category, sell: p.sellingPrice, margin: marginPct };
      })
      .sort((a, b) => b.margin - a.margin)
      .slice(0, 5);
  }, [products]);

  // Calculated aggregates
  const growthAggregates = useMemo(() => {
    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    
    let totalCogs = 0;
    sales.forEach(sale => {
      sale.products.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
        totalCogs += pPrice * item.quantity;
      });
    });

    const netProfit = totalSales - totalCogs;
    const profitPct = totalSales > 0 ? parseFloat(((netProfit / totalSales) * 100).toFixed(1)) : 0;

    return { profitPct, netProfit };
  }, [sales, products]);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Enterprise Intelligence Deck</h2>
        <p className="text-xs text-slate-400 dark:text-slate-500">Cross-reference sales revenue vs expenses, evaluate inventory margins, and inspect monthly profit yields</p>
      </div>

      {/* Analytics KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Sales Growth */}
        <div className="glass-panel p-5 rounded-[20px] flex items-center justify-between">
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 block">Average Growth Rate (MoM)</span>
            <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 mt-1">
              +12.4%
            </h3>
            <p className="text-[10px] text-slate-400 mt-2">Historical growth benchmark</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
            <FiTrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Customer Growth */}
        <div className="glass-panel p-5 rounded-[20px] flex items-center justify-between">
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 block">Retention Margin Yield</span>
            <h3 className="text-lg font-extrabold text-blue-600 dark:text-blue-400 mt-1">
              {growthAggregates.profitPct}%
            </h3>
            <p className="text-[10px] text-slate-400 mt-2">Net profit to revenue ratio</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-600">
            <FiActivity className="w-5 h-5" />
          </div>
        </div>

        {/* Profit growth */}
        <div className="glass-panel p-5 rounded-[20px] flex items-center justify-between">
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 block">Estimated Net Profit Margin</span>
            <h3 className="text-lg font-extrabold text-emerald-500 mt-1">
              ₹{growthAggregates.netProfit.toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-2">Cumulative calculated yield</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-500">
            <FiDollarSign className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Revenue vs Cumulative Cumulative Sales */}
        <div className="glass-panel p-5 rounded-[20px]">
          <div>
            <h3 className="text-sm font-bold text-slate-805 dark:text-slate-100">Cumulative Revenue Growth Chart</h3>
            <p className="text-[10px] text-slate-400">Tracks growth momentum in cumulative cash flow</p>
          </div>
          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyAnalyticsData}>
                <defs>
                  <linearGradient id="colorCumul" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis dataKey="month" className="text-[10px]" />
                <YAxis className="text-[10px]" />
                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                <Area type="monotone" dataKey="Cumulative" name="Cumulative Sales" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorCumul)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Net Profit Margin Curve */}
        <div className="glass-panel p-5 rounded-[20px]">
          <div>
            <h3 className="text-sm font-bold text-slate-805 dark:text-slate-100">Monthly Net Profit Margins</h3>
            <p className="text-[10px] text-slate-400">Traces net profits realized over business cycles</p>
          </div>
          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyAnalyticsData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis dataKey="month" className="text-[10px]" />
                <YAxis className="text-[10px]" />
                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="Profit" name="Net Profit (INR)" stroke="#2563EB" strokeWidth={3} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Client Signups Acquisition */}
        <div className="glass-panel p-5 rounded-[20px]">
          <div>
            <h3 className="text-sm font-bold text-slate-855 dark:text-slate-150">Customer Signup and Purchases Activity</h3>
            <p className="text-[10px] text-slate-400">Frequency of active customers buying products monthly</p>
          </div>
          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyAnalyticsData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis dataKey="month" className="text-[10px]" />
                <YAxis className="text-[10px]" />
                <Tooltip />
                <Bar dataKey="Signups" name="Active Customers Buying" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: MoM Sales Growth rate */}
        <div className="glass-panel p-5 rounded-[20px]">
          <div>
            <h3 className="text-sm font-bold text-slate-855 dark:text-slate-150">Month-over-Month Revenue Growth Percentage</h3>
            <p className="text-[10px] text-slate-400">Growth rate percentage calculated on sales volumes</p>
          </div>
          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyAnalyticsData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-850" />
                <XAxis dataKey="month" className="text-[10px]" />
                <YAxis className="text-[10px]" />
                <Tooltip formatter={(value) => `${value}%`} />
                <Bar dataKey="GrowthRate" name="MoM Growth Rate %" fill="#2563EB" radius={[4, 4, 0, 0]}>
                  {monthlyAnalyticsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.GrowthRate >= 0 ? '#10B981' : '#EF4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Tabular Analysis (Yield Margin breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category Performance margins */}
        <div className="glass-panel p-5 rounded-[20px] lg:col-span-2">
          <h4 className="text-sm font-bold text-slate-805 dark:text-slate-100 mb-4">Category Yield Margins Breakdown</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                  <th className="py-2.5">Category</th>
                  <th className="py-2.5 text-right">Revenue (INR)</th>
                  <th className="py-2.5 text-right">Profit (INR)</th>
                  <th className="py-2.5 text-center">Net Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-slate-700 dark:text-slate-350">
                {categoryMargins.map(cat => (
                  <tr key={cat.name} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                    <td className="py-3 font-semibold">{cat.name}</td>
                    <td className="py-3 text-right">₹{cat.Revenue.toLocaleString()}</td>
                    <td className="py-3 text-right text-emerald-500 font-medium">₹{cat.Profit.toLocaleString()}</td>
                    <td className="py-3 text-center">
                      <span className="inline-flex px-2 py-0.5 rounded font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {cat.Margin}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Highest Margin catalog items */}
        <div className="glass-panel p-5 rounded-[20px]">
          <h4 className="text-sm font-bold text-slate-805 dark:text-slate-100 mb-4">Product Catalog Margin Leaders</h4>
          <div className="space-y-3">
            {productMarginsLeaderboard.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-850">
                <div className="min-w-0 flex-1 pr-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{item.name}</p>
                  <span className="text-[10px] text-slate-405">{item.category}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-555">+{item.margin}%</span>
                  <p className="text-[9px] text-slate-400">Price: ₹{item.sell}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};

export default Analytics;
