import React, { useState, useMemo } from 'react';
import { 
  FiLayers, FiArrowUpRight, FiArrowDownLeft, FiAlertCircle, 
  FiRefreshCw, FiTruck, FiActivity, FiDownload, FiSearch, FiSliders 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Stock = () => {
  const { products, sales, purchases, adjustStock, triggerToast } = useApp();

  const [activeSubTab, setActiveSubTab] = useState("Inventory"); // Inventory, Adjust, Transfer, Movement
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Stock adjustments Form States
  const [adjProdId, setAdjProdId] = useState("");
  const [adjQty, setAdjQty] = useState("");
  const [adjType, setAdjType] = useState("Add");
  const [adjReason, setAdjReason] = useState("Auditing Cycle");

  // Stock Transfer Form States
  const [transProdId, setTransProdId] = useState("");
  const [transQty, setTransQty] = useState("");
  const [sourceLoc, setSourceLoc] = useState("Main Godown");
  const [destLoc, setDestLoc] = useState("Retail Yard");

  // Core metrics calculation
  const metrics = useMemo(() => {
    const totalItems = products.length;
    const lowStock = products.filter(p => p.currentStock <= p.minStock && p.currentStock > 0).length;
    const outOfStock = products.filter(p => p.currentStock === 0).length;
    const stockValuation = products.reduce((sum, p) => sum + (p.currentStock * p.purchasePrice), 0);

    return { totalItems, lowStock, outOfStock, stockValuation: Math.round(stockValuation) };
  }, [products]);

  // Unified Stock Movement log calculated from Sales and Purchases
  const stockMovements = useMemo(() => {
    const movements = [];
    
    // Purchases represent INCOMING
    purchases.forEach(p => {
      p.products.forEach(item => {
        movements.push({
          type: "INCOMING",
          ref: p.invoiceNumber,
          date: p.purchaseDate,
          productName: item.name,
          qty: item.quantity,
          unit: item.unit,
          party: p.supplierName,
          status: p.status
        });
      });
    });

    // Sales represent OUTGOING
    sales.forEach(s => {
      s.products.forEach(item => {
        movements.push({
          type: "OUTGOING",
          ref: s.invoiceNumber,
          date: s.date,
          productName: item.name,
          qty: item.quantity,
          unit: item.unit,
          party: s.customerName,
          status: s.paymentStatus
        });
      });
    });

    // Sort by date descending
    return movements.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sales, purchases]);

  // Filtering
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "All" || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, categoryFilter]);

  const handleAdjustSubmit = (e) => {
    e.preventDefault();
    if (!adjProdId || !adjQty || Number(adjQty) <= 0) {
      triggerToast("Please enter a valid product and quantity.", "error");
      return;
    }

    adjustStock(adjProdId, Number(adjQty), adjType, adjReason);
    setAdjQty("");
    triggerToast("Stock adjustment logged.", "success");
  };

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    if (!transProdId || !transQty || Number(transQty) <= 0) {
      triggerToast("Please enter valid product and transfer quantities.", "error");
      return;
    }

    const prod = products.find(p => p.id === transProdId);
    if (prod && prod.currentStock < Number(transQty)) {
      triggerToast(`Transfer failed. Insufficient stock in ${sourceLoc}.`, "error");
      return;
    }

    // Since it's a mock transfer (internal warehouse), we just notify success
    triggerToast(`Transferred ${transQty} ${prod.unit}s of ${prod.name} from ${sourceLoc} to ${destLoc} successfully.`, "success");
    setTransQty("");
  };

  const handleExportStock = () => {
    const formatted = filteredProducts.map(p => ({
      "Product ID": p.id,
      "Product Name": p.name,
      "Category": p.category,
      "Barcode": p.barcode,
      "Current Stock Volume": p.currentStock,
      "Unit": p.unit,
      "Unit Cost (INR)": p.purchasePrice,
      "Stock Asset Value": Math.round(p.currentStock * p.purchasePrice),
      "Supplier": p.supplier,
      "Status": p.status
    }));
    exportTableToExcel(formatted, "ERP_Stock_Status", "Current Stock");
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Stock & Inventory</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Conduct warehouse adjustments, transfer stock between yards, and inspect real-time stock assets value</p>
        </div>
        <button 
          onClick={handleExportStock}
          className="flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm cursor-pointer"
        >
          <FiDownload className="w-4 h-4" />
          <span>Export Stock Report</span>
        </button>
      </div>

      {/* Stock Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {[
          { title: "Total Items", val: metrics.totalItems, color: "text-blue-600", desc: "Catalog profiles" },
          { title: "Low Stock Alert", val: metrics.lowStock, color: metrics.lowStock > 0 ? "text-amber-500 font-black animate-pulse" : "text-slate-650", desc: "Action recommended" },
          { title: "Out of Stock", val: metrics.outOfStock, color: metrics.outOfStock > 0 ? "text-red-500 font-bold" : "text-slate-650", desc: "Immediate restock" },
          { title: "Total Stock Value", val: `₹${metrics.stockValuation.toLocaleString()}`, color: "text-emerald-500", desc: "Asset value at cost" }
        ].map((card, idx) => (
          <div key={idx} className="glass-panel p-4 rounded-[20px]">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">{card.title}</span>
            <h3 className={`text-base sm:text-lg font-extrabold mt-1.5 ${card.color}`}>{card.val}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Stock sub navigation */}
      <div className="glass-panel p-1.5 rounded-2xl flex gap-1.5 w-fit border border-slate-200/50 dark:border-slate-850 bg-white/50 dark:bg-slate-900/50">
        {[
          { id: "Inventory", label: "Current Stock", icon: FiLayers },
          { id: "Adjust", label: "Stock Adjustment", icon: FiSliders },
          { id: "Transfer", label: "Transfer Stock", icon: FiTruck },
          { id: "Movement", label: "Stock Movement History", icon: FiActivity }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-650 dark:text-slate-405 hover:bg-slate-100 dark:hover:bg-slate-850 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Sub Tab Content */}
      <div className="space-y-6">
        
        {/* Tab 1: Current Stock */}
        {activeSubTab === "Inventory" && (
          <div className="space-y-4">
            {/* Table search & filter */}
            <div className="glass-panel p-5 rounded-[20px] flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative w-full sm:max-w-xs">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <FiSearch className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full sm:w-48 px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
              >
                <option value="All">All Categories</option>
                <option value="Cement">Cement</option>
                <option value="Steel Rod">Steel Rod</option>
                <option value="Fertilizer">Fertilizer</option>
              </select>
            </div>

            <div className="glass-panel rounded-[20px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                      <th className="px-6 py-4">Product</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Barcode</th>
                      <th className="px-6 py-4">Current Stock</th>
                      <th className="px-6 py-4">Alert Threshold</th>
                      <th className="px-6 py-4 text-right">Asset Value (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
                    {filteredProducts.map(p => {
                      const totalVal = Math.round(p.currentStock * p.purchasePrice);
                      return (
                        <tr key={p.id} className="text-slate-700 dark:text-slate-350 hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">{p.name}</td>
                          <td className="px-6 py-4 text-slate-550">{p.category}</td>
                          <td className="px-6 py-4 font-mono text-[10px] text-slate-400">{p.barcode}</td>
                          <td className={`px-6 py-4 font-bold ${
                            p.currentStock === 0 ? 'text-red-500' :
                            p.currentStock <= p.minStock ? 'text-amber-505' : 'text-slate-700 dark:text-slate-300'
                          }`}>
                            {p.currentStock} {p.unit}s
                          </td>
                          <td className="px-6 py-4 text-slate-500">{p.minStock} {p.unit}s</td>
                          <td className="px-6 py-4 font-bold text-right text-slate-800 dark:text-slate-100">
                            ₹{totalVal.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Stock Adjustment Form */}
        {activeSubTab === "Adjust" && (
          <div className="max-w-xl mx-auto glass-panel p-6 rounded-[20px] space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100">Inventory Adjustment Terminal</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Manually adjust inventory counts to correct stock discrepancies, log broken bags, or process customer returns.</p>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Select Product</label>
                <select
                  value={adjProdId}
                  onChange={(e) => setAdjProdId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-white"
                >
                  <option value="">-- Choose Product Item --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock} {p.unit}s)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Adjustment Type</label>
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-white"
                  >
                    <option value="Add">Add (+) Stock Addition</option>
                    <option value="Subtract">Subtract (-) Stock Write-Off</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Adjustment Quantity</label>
                  <input
                    type="number"
                    step="any"
                    value={adjQty}
                    onChange={(e) => setAdjQty(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-white"
                    placeholder="Enter Quantity"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Adjustment Cause / Reason</label>
                <select
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-white"
                >
                  <option value="Auditing Cycle">Auditing Discrepancy Correction</option>
                  <option value="Damaged Goods">Damaged/Spoiled Bags</option>
                  <option value="Returned stock">Customer Return Intake</option>
                  <option value="Supplier short delivery">Supplier Short Delivery</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                Apply Adjustment
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Transfer Stock Form */}
        {activeSubTab === "Transfer" && (
          <div className="max-w-xl mx-auto glass-panel p-6 rounded-[20px] space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100">Inter-Warehouse Stock Transfer</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Mock transfer records when shifting cement loads or steel rods between depots or retail yard.</p>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Select Transfer Product</label>
                <select
                  value={transProdId}
                  onChange={(e) => setTransProdId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-white"
                >
                  <option value="">-- Choose Product Item --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock} {p.unit}s)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Source Depot</label>
                  <select
                    value={sourceLoc}
                    onChange={(e) => setSourceLoc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-850 dark:text-white"
                  >
                    <option value="Main Godown">Main Godown/Warehouse</option>
                    <option value="Retail Yard">Retail Sales Yard</option>
                    <option value="Agro Storage">Agro Chemical Storage</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Destination Location</label>
                  <select
                    value={destLoc}
                    onChange={(e) => setDestLoc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-850 dark:text-white"
                  >
                    <option value="Retail Yard">Retail Sales Yard</option>
                    <option value="Main Godown">Main Godown/Warehouse</option>
                    <option value="Agro Storage">Agro Chemical Storage</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Transfer Quantity</label>
                <input
                  type="number"
                  step="any"
                  value={transQty}
                  onChange={(e) => setTransQty(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-850 dark:text-white"
                  placeholder="Enter Quantity"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                Log Stock Transfer
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Stock Movement History */}
        {activeSubTab === "Movement" && (
          <div className="glass-panel rounded-[20px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                    <th className="px-6 py-4">Activity Date</th>
                    <th className="px-6 py-4">Transit Type</th>
                    <th className="px-6 py-4">Reference Doc #</th>
                    <th className="px-6 py-4">Product Item</th>
                    <th className="px-6 py-4 text-center">Movement Qty</th>
                    <th className="px-6 py-4">Billed Party / Supplier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
                  {stockMovements.slice(0, 50).map((move, idx) => (
                    <tr key={idx} className="text-slate-700 dark:text-slate-350 hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="px-6 py-4 text-slate-450">{move.date}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          move.type === 'INCOMING' 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' 
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                        }`}>
                          {move.type === 'INCOMING' ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                          <span>{move.type}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold text-blue-600 dark:text-blue-400">{move.ref}</td>
                      <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-200">{move.productName}</td>
                      <td className={`px-6 py-4 font-bold text-center ${move.type === 'INCOMING' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {move.type === 'INCOMING' ? '+' : '-'}{move.qty} {move.unit}s
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400 max-w-[150px] truncate">{move.party}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default Stock;
