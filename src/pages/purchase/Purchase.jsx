import React, { useState, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { 
  FiSearch, FiPlus, FiDownload, FiChevronLeft, FiChevronRight, FiAlertCircle, FiX, FiPlusCircle 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Purchase = () => {
  const { purchases, products, suppliers, addPurchase, triggerToast } = useApp();

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Log Modal
  const [isLogOpen, setIsLogOpen] = useState(false);

  const { register, control, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm({
    defaultValues: {
      supplierName: '',
      invoiceNumber: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      status: 'Received',
      transportCharge: 0,
      products: [{ productId: '', quantity: 10 }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "products"
  });

  const watchProducts = watch("products");
  const watchTransport = watch("transportCharge") || 0;

  // Real-time purchase totals
  const purchaseTotals = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    let qtyCount = 0;

    watchProducts?.forEach((item) => {
      if (!item.productId) return;
      const prod = products.find(p => p.id === item.productId);
      if (!prod) return;

      const qty = parseFloat(item.quantity) || 0;
      const rate = prod.purchasePrice;
      const cost = qty * rate;
      const tax = cost * (prod.gst / 100);

      subtotal += cost;
      gst += tax;
      qtyCount += qty;
    });

    const total = subtotal + gst + Number(watchTransport);

    return {
      subtotal: Math.round(subtotal),
      gst: Math.round(gst),
      quantity: qtyCount,
      total: Math.round(total)
    };
  }, [watchProducts, watchTransport, products]);

  // Filters
  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const matchesSearch = 
        p.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.supplierName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      const matchesSupplier = supplierFilter === "All" || p.supplierName === supplierFilter;

      return matchesSearch && matchesStatus && matchesSupplier;
    });
  }, [purchases, searchTerm, statusFilter, supplierFilter]);

  // Paginated
  const paginatedPurchases = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPurchases.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPurchases, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredPurchases.length / itemsPerPage));

  // Reset page
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, supplierFilter]);

  const handleOpenLog = () => {
    reset({
      supplierName: suppliers[0]?.name || 'Default Supplier',
      invoiceNumber: `PUR-INV-${new Date().getFullYear()}-${1000 + purchases.length}`,
      purchaseDate: new Date().toISOString().split('T')[0],
      status: 'Received',
      transportCharge: 0,
      products: [{ productId: products[0]?.id || '', quantity: 100 }]
    });
    setIsLogOpen(true);
  };

  const handlePostPurchase = (data) => {
    const formattedProducts = data.products.map(item => {
      const prod = products.find(p => p.id === item.productId);
      const qty = parseFloat(item.quantity);
      const rate = prod.purchasePrice;
      const cost = qty * rate;
      const gst = cost * (prod.gst / 100);

      return {
        productId: prod.id,
        name: prod.name,
        category: prod.category,
        quantity: qty,
        unit: prod.unit,
        price: rate,
        gstRate: prod.gst,
        gst: Math.round(gst),
        total: Math.round(cost + gst)
      };
    });

    addPurchase({
      supplierName: data.supplierName,
      invoiceNumber: data.invoiceNumber,
      products: formattedProducts,
      purchaseCost: purchaseTotals.subtotal,
      transportCharge: Number(data.transportCharge),
      gst: purchaseTotals.gst,
      totalAmount: purchaseTotals.total,
      purchaseDate: data.purchaseDate,
      status: data.status
    });

    setIsLogOpen(false);
  };

  const handleExcelExport = () => {
    const formatted = filteredPurchases.map(p => ({
      "Purchase ID": p.id,
      "Supplier Name": p.supplierName,
      "Invoice #": p.invoiceNumber,
      "Total Qty": p.quantity,
      "Base Cost (INR)": p.purchaseCost,
      "Transport Fee": p.transportCharge,
      "GST Tax": p.gst,
      "Total Amount Paid": p.totalAmount,
      "Purchase Date": p.purchaseDate,
      "Order Status": p.status
    }));
    exportTableToExcel(formatted, "ERP_Purchase_Logs", "Purchases");
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Supplier Purchases Log</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Track and manage raw cement orders, steel rod shipments, fertilizer replenishment, and supplier balances</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={handleExcelExport}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Purchases</span>
          </button>
          <button 
            onClick={handleOpenLog}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Log Purchase</span>
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-5 rounded-[20px] grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search invoice, supplier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          />
        </div>

        {/* Status */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
        >
          <option value="All">All Order Statuses</option>
          <option value="Received">Received</option>
          <option value="Ordered">Ordered</option>
          <option value="Pending">Pending</option>
        </select>

        {/* Supplier */}
        <select
          value={supplierFilter}
          onChange={(e) => setSupplierFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
        >
          <option value="All">All Supplier Partners</option>
          {suppliers.map(s => (
            <option key={s.id} value={s.name}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Purchases table */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Purchase ID</th>
                <th className="px-6 py-4">Supplier Partner</th>
                <th className="px-6 py-4">Invoice No.</th>
                <th className="px-6 py-4">Order Details</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Acquisition Date</th>
                <th className="px-6 py-4 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedPurchases.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No supplier purchases logged.
                  </td>
                </tr>
              ) : (
                paginatedPurchases.map(pur => (
                  <tr key={pur.id} className="text-slate-700 dark:text-slate-350 hover:bg-slate-100/10 dark:hover:bg-slate-850/10 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold">{pur.id}</td>
                    <td className="px-6 py-4 font-medium">{pur.supplierName}</td>
                    <td className="px-6 py-4 text-slate-500">{pur.invoiceNumber}</td>
                    <td className="px-6 py-4">
                      <div className="font-semibold">{pur.quantity} items</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Transport: ₹{pur.transportCharge}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        pur.status === 'Received' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300' :
                        pur.status === 'Ordered' ? 'bg-blue-105 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300' :
                        'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300'
                      }`}>
                        {pur.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-450">{pur.purchaseDate}</td>
                    <td className="px-6 py-4 font-bold text-right text-slate-850 dark:text-slate-100">
                      ₹{pur.totalAmount.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredPurchases.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredPurchases.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredPurchases.length, currentPage * itemsPerPage)} of {filteredPurchases.length} entries
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <FiChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <FiChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Log Purchase Modal */}
      {isLogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-2xl w-full overflow-hidden shadow-2xl">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Log Supplier Purchase Acquisition</h3>
              <button 
                onClick={() => setIsLogOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold bg-slate-100 dark:bg-slate-850 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(handlePostPurchase)} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              
              {/* Row 1: Supplier & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Supplier Partner</label>
                  <select
                    {...register("supplierName", { required: true })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Default Supplier">Default Supplier</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Acquisition Date</label>
                  <input
                    type="date"
                    {...register("purchaseDate", { required: true })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              {/* Row 2: Invoice No. & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Supplier Invoice #</label>
                  <input
                    type="text"
                    {...register("invoiceNumber", { required: true })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200 border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                    placeholder="Enter Invoice Reference"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Shipping Status</label>
                  <select
                    {...register("status")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Received">Received (Increments Stock)</option>
                    <option value="Ordered">Ordered (Awaiting Arrival)</option>
                    <option value="Pending">Pending Audit</option>
                  </select>
                </div>
              </div>

              {/* Transport charge */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Transport Freight Charge (₹)</label>
                <input
                  type="number"
                  {...register("transportCharge")}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                />
              </div>

              {/* Line items details */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Restock Items Checklist</span>
                  <button
                    type="button"
                    onClick={() => append({ productId: products[0]?.id || '', quantity: 10 })}
                    className="flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <FiPlusCircle className="w-3.5 h-3.5" />
                    <span>Add Item Line</span>
                  </button>
                </div>

                {fields.map((field, idx) => {
                  const lineProduct = watch(`products.${idx}.productId`);
                  const matched = products.find(p => p.id === lineProduct);

                  return (
                    <div key={field.id} className="grid grid-cols-12 gap-3 items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850">
                      
                      {/* Product select */}
                      <div className="col-span-6">
                        <select
                          {...register(`products.${idx}.productId`, { required: true })}
                          className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none dark:text-white"
                        >
                          <option value="">Choose Catalog Product</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="col-span-3">
                        <input
                          type="number"
                          step="any"
                          placeholder="Acquisition Qty"
                          {...register(`products.${idx}.quantity`, { required: true })}
                          className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none dark:text-white text-center"
                        />
                      </div>

                      {/* Line rates */}
                      <div className="col-span-2 text-[10px] text-right font-medium text-slate-500">
                        {matched ? (
                          <div>
                            <p>Cost: ₹{matched.purchasePrice}</p>
                            <p>Tax: {matched.gst}%</p>
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </div>

                      {/* Delete item */}
                      <div className="col-span-1 text-center">
                        <button
                          type="button"
                          disabled={fields.length === 1}
                          onClick={() => remove(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>

              {/* Running total summary */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-4 gap-4 bg-slate-50 dark:bg-slate-950/20 p-4 rounded-xl">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Subtotal</span>
                  <span className="text-xs font-semibold text-slate-850 dark:text-slate-200">₹{purchaseTotals.subtotal.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">GST Taxes</span>
                  <span className="text-xs font-semibold text-slate-850 dark:text-slate-200">₹{purchaseTotals.gst.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Transport</span>
                  <span className="text-xs font-semibold text-slate-850 dark:text-slate-200">₹{Number(watchTransport).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Grand Total</span>
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">₹{purchaseTotals.total.toLocaleString()}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsLogOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                >
                  Post Purchase Log
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Purchase;
