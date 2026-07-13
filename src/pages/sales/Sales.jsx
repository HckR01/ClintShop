import React, { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { 
  FiSearch, FiPlus, FiPrinter, FiDownload, FiTrash2, FiEye, 
  FiChevronLeft, FiChevronRight, FiCheck, FiX, FiDollarSign, FiPlusCircle 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportSalesToExcel } from '../../utils/excelExport';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

const Sales = () => {
  const location = useLocation();
  const { 
    sales, products, customers, addSale, deleteSale, user, triggerToast, settings 
  } = useApp();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState(""); // YYYY-MM-DD

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals & Invoices
  const [isLogSaleOpen, setIsLogSaleOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null); // for showing Invoice detail modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  // Form setup for Logging Sale
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: {
      customerName: '',
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      date: new Date().toISOString().split('T')[0],
      products: [{ productId: '', quantity: 1, discountPercent: 0 }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "products"
  });

  const watchProducts = watch("products");
  const watchPaymentStatus = watch("paymentStatus");
  const watchAmountPaid = watch("amountPaid") || 0;

  // Dynamically compute lines totals for logging sale
  const saleTotals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let gst = 0;
    let total = 0;

    watchProducts?.forEach((item, index) => {
      if (!item.productId) return;
      const prod = products.find(p => p.id === item.productId);
      if (!prod) return;

      const qty = parseFloat(item.quantity) || 0;
      const price = prod.sellingPrice;
      const discPct = parseFloat(item.discountPercent) || 0;

      const lineSubtotal = qty * price;
      const lineDisc = lineSubtotal * (discPct / 100);
      const taxable = lineSubtotal - lineDisc;
      const lineGst = taxable * (prod.gst / 100);

      subtotal += lineSubtotal;
      discount += lineDisc;
      gst += lineGst;
    });

    total = subtotal - discount + gst;

    return {
      subtotal: Math.round(subtotal),
      discount: Math.round(discount),
      gst: Math.round(gst),
      total: Math.round(total)
    };
  }, [watchProducts, products]);

  // Filtering Logic
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const matchesSearch = 
        s.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "All" || s.paymentStatus === statusFilter;
      const matchesPayment = paymentFilter === "All" || s.paymentMethod === paymentFilter;
      const matchesDate = !dateFilter || s.date === dateFilter;

      return matchesSearch && matchesStatus && matchesPayment && matchesDate;
    });
  }, [sales, searchTerm, statusFilter, paymentFilter, dateFilter]);

  // Paginated Sales
  const paginatedSales = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredSales.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredSales, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / itemsPerPage));

  // Reset page count on filter
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, paymentFilter, dateFilter]);

  // Open Log Sale modal
  const handleOpenLogSale = () => {
    reset({
      customerName: customers[0]?.name || 'Walk-in Customer',
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      amountPaid: '',
      date: new Date().toISOString().split('T')[0],
      products: [{ productId: products[0]?.id || '', quantity: 1, discountPercent: 0 }]
    });
    setIsLogSaleOpen(true);
  };

  useEffect(() => {
    if (location.state?.openAdd) {
      handleOpenLogSale();
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Submit sale logger
  const handleLogSaleSubmit = (data) => {
    // Map items to details
    const formattedProducts = data.products.map(item => {
      const prod = products.find(p => p.id === item.productId);
      const qty = parseFloat(item.quantity);
      const price = prod.sellingPrice;
      const discPct = parseFloat(item.discountPercent) || 0;
      
      const sub = qty * price;
      const disc = sub * (discPct / 100);
      const tax = (sub - disc) * (prod.gst / 100);

      return {
        productId: prod.id,
        name: prod.name,
        category: prod.category,
        quantity: qty,
        unit: prod.unit,
        price,
        discountPercent: discPct,
        discount: Math.round(disc),
        gstRate: prod.gst,
        gst: Math.round(tax),
        total: Math.round(sub - disc + tax)
      };
    });

    // Check stock availability
    let stockError = false;
    data.products.forEach(item => {
      const prod = products.find(p => p.id === item.productId);
      if (prod && prod.currentStock < parseFloat(item.quantity)) {
        triggerToast(`Insufficient Stock for ${prod.name}. Available: ${prod.currentStock}`, "error");
        stockError = true;
      }
    });

    if (stockError) return;

    let amountPaid = saleTotals.total;
    if (data.paymentStatus === 'Pending') {
      amountPaid = 0;
    } else if (data.paymentStatus === 'Partial') {
      amountPaid = Number(data.amountPaid) || 0;
    }
    const amountDue = Math.max(0, saleTotals.total - amountPaid);

    addSale({
      customerName: data.customerName,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentStatus,
      date: data.date,
      products: formattedProducts,
      subtotal: saleTotals.subtotal,
      discount: saleTotals.discount,
      gst: saleTotals.gst,
      total: saleTotals.total,
      amountPaid,
      amountDue
    });

    setIsLogSaleOpen(false);
  };

  // PDF Export
  const handleDownloadPDF = (invoice) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text(settings.shopName, 14, 20);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`GSTIN: ${settings.gstNumber}`, 14, 26);
    doc.text(`Address: ${settings.address}`, 14, 32);
    doc.text(`Phone: ${settings.phone} | Email: ${settings.email}`, 14, 38);
    
    // Line separator
    doc.setDrawColor(200);
    doc.line(14, 42, 196, 42);
    
    // Invoice details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("TAX INVOICE", 14, 50);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Invoice No: ${invoice.invoiceNumber}`, 14, 58);
    doc.text(`Date: ${invoice.date}`, 14, 64);
    doc.text(`Payment: ${invoice.paymentMethod} (${invoice.paymentStatus})`, 14, 70);
    
    // Customer info
    doc.setFont("helvetica", "bold");
    doc.text("Billed To:", 120, 50);
    doc.setFont("helvetica", "normal");
    doc.text(invoice.customerName, 120, 58);
    doc.text(`Contact: ${invoice.customerPhone}`, 120, 64);
    doc.text(`Address: ${invoice.customerAddress}`, 120, 70);

    // Products table
    const tableHeaders = [["Product Item", "Category", "Rate (INR)", "Qty", "Disc %", "GST %", "Total (INR)"]];
    const tableRows = invoice.products.map(item => [
      item.name,
      item.category,
      item.price.toLocaleString(),
      `${item.quantity} ${item.unit}`,
      `${item.discountPercent}%`,
      `${item.gstRate}%`,
      item.total.toLocaleString()
    ]);

    doc.autoTable({
      head: tableHeaders,
      body: tableRows,
      startY: 78,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 }
    });

    // Summary totals below table
    const finalY = doc.previousAutoTable.finalY + 10;
    doc.setFont("helvetica", "normal");
    doc.text(`Subtotal:`, 140, finalY);
    doc.text(`₹${invoice.subtotal.toLocaleString()}`, 175, finalY, { align: "right" });
    
    doc.text(`Discount:`, 140, finalY + 6);
    doc.text(`- ₹${invoice.discount.toLocaleString()}`, 175, finalY + 6, { align: "right" });
    
    doc.text(`GST:`, 140, finalY + 12);
    doc.text(`₹${invoice.gst.toLocaleString()}`, 175, finalY + 12, { align: "right" });
    
    doc.setFont("helvetica", "bold");
    doc.text(`Grand Total:`, 140, finalY + 20);
    doc.text(`₹${invoice.total.toLocaleString()}`, 175, finalY + 20, { align: "right" });
    
    // Footer notes
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Thank you for your business! Goods once sold cannot be returned.", 14, finalY + 35);
    
    doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
    triggerToast(`Invoice PDF generated successfully.`, "success");
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Sales Invoices</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Log customer transactions, review payment credits, print invoices, and export sales receipts</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={() => exportSalesToExcel(filteredSales)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm transition-all cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Sales</span>
          </button>
          <button 
            onClick={handleOpenLogSale}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Log Sale</span>
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-5 rounded-[20px] grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search invoice, customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          />
        </div>

        {/* Payment status filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
        >
          <option value="All">All Payment Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>

        {/* Payment method filter */}
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
        >
          <option value="All">All Payment Methods</option>
          <option value="Cash">Cash</option>
          <option value="Card">Card</option>
          <option value="UPI">UPI</option>
          <option value="Credit">Credit</option>
        </select>

        {/* Date Filter */}
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
        />
      </div>

      {/* Sales Invoices Table */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Invoice #</th>
                <th className="px-6 py-4">Customer Name</th>
                <th className="px-6 py-4">Billing Date</th>
                <th className="px-6 py-4">Payment Info</th>
                <th className="px-6 py-4 font-semibold text-right">Invoice Total</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedSales.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No invoicing transactions logged yet.
                  </td>
                </tr>
              ) : (
                paginatedSales.map(sale => (
                  <tr key={sale.invoiceNumber} className="text-slate-700 dark:text-slate-350 hover:bg-slate-100/10 dark:hover:bg-slate-850/10 transition-colors">
                    {/* Invoice ID */}
                    <td className="px-6 py-4 font-bold text-blue-600 dark:text-blue-400">
                      {sale.invoiceNumber}
                    </td>
                    {/* Customer */}
                    <td className="px-6 py-4 font-medium text-slate-805 dark:text-slate-200">
                      {sale.customerName}
                    </td>
                    {/* Date */}
                    <td className="px-6 py-4 text-slate-450">
                      {sale.date}
                    </td>
                    {/* Mode & Status */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-slate-500">Method: {sale.paymentMethod}</span>
                        <span className={`w-fit inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          sale.paymentStatus === 'Paid' ? 'bg-emerald-105/90 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-350' :
                          sale.paymentStatus === 'Partial' ? 'bg-amber-105/90 text-amber-800 dark:bg-amber-950/30 dark:text-amber-350' :
                          'bg-red-105/90 text-red-800 dark:bg-red-950/30 dark:text-red-350'
                        }`}>
                          {sale.paymentStatus}
                        </span>
                      </div>
                    </td>
                    {/* Total */}
                    <td className="px-6 py-4 font-bold text-right text-slate-800 dark:text-slate-100">
                      ₹{sale.total.toLocaleString()}
                    </td>
                    {/* Actions */}
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center items-center gap-2">
                        <button 
                          onClick={() => setSelectedInvoice(sale)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-slate-650 dark:text-slate-300 transition-colors cursor-pointer"
                          title="Print Receipt / View details"
                        >
                          <FiEye className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleDownloadPDF(sale)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                          title="Save as PDF"
                        >
                          <FiDownload className="w-3.5 h-3.5" />
                        </button>
                        {user?.role === 'Admin' && (
                          <button 
                            onClick={() => setShowDeleteConfirm(sale.invoiceNumber)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/60 rounded-lg text-red-650 dark:text-red-400 transition-colors cursor-pointer"
                            title="Delete transaction log"
                          >
                            <FiTrash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredSales.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredSales.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredSales.length, currentPage * itemsPerPage)} of {filteredSales.length} entries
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

      {/* Log Sale Modal */}
      {isLogSaleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-2xl w-full overflow-hidden shadow-2xl">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">Log New Sales Transaction</h3>
              <button 
                onClick={() => setIsLogSaleOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold bg-slate-100 dark:bg-slate-850 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit(handleLogSaleSubmit)} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              
              {/* Row 1: Customer Name & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Customer</label>
                  <select
                    {...register("customerName", { required: "Customer name is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Walk-in Customer">Walk-in Customer</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Billing Date</label>
                  <input
                    type="date"
                    {...register("date", { required: "Billing date required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              {/* Row 2: Payment Mode & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Payment Method</label>
                  <select
                    {...register("paymentMethod")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Credit">Credit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Payment Status</label>
                  <select
                    {...register("paymentStatus")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Paid">Fully Paid</option>
                    <option value="Partial">Partially Paid</option>
                    <option value="Pending">Pending (Credit)</option>
                  </select>
                </div>
              </div>

              {/* Conditional Payment Inputs for Credit/Partial */}
              {(watchPaymentStatus === 'Partial' || watchPaymentStatus === 'Pending') && (
                <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800 rounded-xl">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      {watchPaymentStatus === 'Partial' ? 'Amount Received (Paid)' : 'Amount Received'}
                    </label>
                    <input
                      type="number"
                      disabled={watchPaymentStatus === 'Pending'}
                      {...register("amountPaid", { 
                        required: watchPaymentStatus === 'Partial' ? "Amount Paid is required" : false,
                        validate: (val) => {
                          if (watchPaymentStatus === 'Partial' && Number(val) >= saleTotals.total) {
                            return "Amount paid must be less than Grand Total";
                          }
                          return true;
                        }
                      })}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white disabled:opacity-50"
                      placeholder={watchPaymentStatus === 'Pending' ? "0" : "Enter amount paid"}
                    />
                    {errors.amountPaid && <p className="text-red-500 text-[10px] mt-1">{errors.amountPaid.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Remaining Due (Balance)</label>
                    <div className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/30 dark:border-slate-800 rounded-xl text-xs font-bold text-red-500 dark:text-red-400">
                      ₹{Math.max(0, saleTotals.total - (watchPaymentStatus === 'Pending' ? 0 : Number(watchAmountPaid))).toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {/* Line Items Section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cart Line Items</span>
                  <button
                    type="button"
                    onClick={() => append({ productId: products[0]?.id || '', quantity: 1, discountPercent: 0 })}
                    className="flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <FiPlusCircle className="w-3.5 h-3.5" />
                    <span>Add Item Line</span>
                  </button>
                </div>

                {fields.map((field, idx) => {
                  const lineProductWatch = watch(`products.${idx}.productId`);
                  const matchedProd = products.find(p => p.id === lineProductWatch);
                  
                  return (
                    <div key={field.id} className="grid grid-cols-12 gap-3 items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850">
                      
                      {/* Product Selector */}
                      <div className="col-span-5">
                        <select
                          {...register(`products.${idx}.productId`, { required: true })}
                          className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none dark:text-white"
                        >
                          <option value="">Select Catalog Product</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="col-span-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="Qty"
                          {...register(`products.${idx}.quantity`, { required: true })}
                          className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none dark:text-white text-center"
                        />
                      </div>

                      {/* Discount Pct */}
                      <div className="col-span-2">
                        <input
                          type="number"
                          placeholder="Disc %"
                          {...register(`products.${idx}.discountPercent`)}
                          className="w-full px-2 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none dark:text-white text-center"
                        />
                      </div>

                      {/* Info Label Rate / Total */}
                      <div className="col-span-2 text-[10px] text-right font-medium text-slate-500">
                        {matchedProd ? (
                          <div>
                            <p>Rate: ₹{matchedProd.sellingPrice}</p>
                            <p className="font-bold text-slate-700 dark:text-slate-350">GST: {matchedProd.gst}%</p>
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </div>

                      {/* Remove Line */}
                      <div className="col-span-1 text-center">
                        <button
                          type="button"
                          disabled={fields.length === 1}
                          onClick={() => remove(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>

              {/* Running summary totals */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-4 gap-4 bg-slate-50 dark:bg-slate-950/20 p-4 rounded-xl">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Subtotal</span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">₹{saleTotals.subtotal.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Discounts</span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">- ₹{saleTotals.discount.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">GST Taxes</span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">₹{saleTotals.gst.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Grand Total</span>
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">₹{saleTotals.total.toLocaleString()}</span>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsLogSaleOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                >
                  Post Sale & Print
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Invoice Detail / Visual Receipt Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-[20px] max-w-2xl w-full p-6 overflow-hidden shadow-2xl relative">
            
            {/* Control buttons */}
            <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-100 dark:border-slate-800 no-print">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">TAX INVOICE DETAILS</h3>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleDownloadPDF(selectedInvoice)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-850 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 text-slate-650 dark:text-slate-300 cursor-pointer"
                >
                  <FiDownload /> PDF
                </button>
                <button 
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <FiPrinter /> Print Invoice
                </button>
                <button 
                  onClick={() => setSelectedInvoice(null)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Visual Invoice Page Layout */}
            <div className="p-4 border border-slate-150 dark:border-slate-850 rounded-2xl bg-white dark:bg-slate-950 shadow-inner max-h-[58vh] overflow-y-auto">
              {/* Receipt Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h4 className="text-md font-bold text-slate-800 dark:text-white uppercase">{settings.shopName}</h4>
                  <p className="text-[10px] text-slate-400 mt-1 max-w-xs">{settings.address}</p>
                  <p className="text-[10px] text-slate-400">GSTIN: {settings.gstNumber}</p>
                  <p className="text-[10px] text-slate-400">Phone: {settings.phone}</p>
                </div>
                <div className="text-right">
                  <h5 className="text-lg font-black text-slate-300 dark:text-slate-700 tracking-wider">INVOICE</h5>
                  <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Invoice: {selectedInvoice.invoiceNumber}</p>
                  <p className="text-[10px] text-slate-400">Date: {selectedInvoice.date}</p>
                  <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                    selectedInvoice.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-105 text-red-800'
                  }`}>
                    {selectedInvoice.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Billed To */}
              <div className="mb-6 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-850">
                <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 block">Billed Customer Details</span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1">{selectedInvoice.customerName}</p>
                <p className="text-[10px] text-slate-450 mt-0.5">Phone: {selectedInvoice.customerPhone}</p>
                <p className="text-[10px] text-slate-450">Billing Address: {selectedInvoice.customerAddress}</p>
              </div>

              {/* Invoice Products Table */}
              <table className="w-full text-left text-xs border-collapse mb-6">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase font-bold text-slate-400">
                    <th className="py-2">Item Description</th>
                    <th className="py-2 text-center">Rate</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-center">Disc</th>
                    <th className="py-2 text-center">GST %</th>
                    <th className="py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {selectedInvoice.products.map((item, idx) => (
                    <tr key={idx} className="text-slate-700 dark:text-slate-350">
                      <td className="py-2.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</div>
                        <span className="text-[9px] text-slate-400">{item.category}</span>
                      </td>
                      <td className="py-2.5 text-center">₹{item.price.toLocaleString()}</td>
                      <td className="py-2.5 text-center font-medium">{item.quantity} {item.unit}s</td>
                      <td className="py-2.5 text-center text-slate-500">{item.discountPercent}%</td>
                      <td className="py-2.5 text-center text-slate-500">{item.gstRate}%</td>
                      <td className="py-2.5 text-right font-semibold text-slate-850 dark:text-slate-150">₹{item.total.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Total calculations & QR Code */}
              <div className="flex justify-between items-end border-t border-slate-150 dark:border-slate-800 pt-4">
                {/* QR Code Canvas Mockup */}
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-center p-1.5 flex-shrink-0">
                    {/* Simulated pixel QR grid */}
                    <div className="w-full h-full bg-slate-900 dark:bg-slate-300 flex flex-wrap justify-between gap-px opacity-75">
                      {Array.from({ length: 9 }).map((_, i) => (
                        <div key={i} className="w-[18px] h-[18px] border-2 border-white dark:border-slate-950 bg-black dark:bg-slate-950" />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Unified UPI Receipt</span>
                    <p className="text-[9px] text-slate-500 max-w-[200px]">Scan for instant payment confirmation or verification log.</p>
                  </div>
                </div>

                {/* Sub totals */}
                <div className="w-48 text-xs text-slate-650 dark:text-slate-400 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Gross Subtotal:</span>
                    <span className="font-semibold text-slate-750 dark:text-slate-300">₹{selectedInvoice.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount:</span>
                    <span className="font-semibold text-slate-750 dark:text-slate-300">- ₹{selectedInvoice.discount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST Taxes:</span>
                    <span className="font-semibold text-slate-750 dark:text-slate-300">₹{selectedInvoice.gst.toLocaleString()}</span>
                  </div>
                  <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
                  <div className="flex justify-between text-sm text-slate-800 dark:text-white font-bold">
                    <span>Grand Total:</span>
                    <span className="text-blue-600 dark:text-blue-400">₹{selectedInvoice.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-sm w-full p-6 text-center shadow-xl">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 mx-auto mb-4">
              <FiX className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-1">Delete Invoice Receipt?</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">This will cancel the invoice log. It will NOT automatically reverse product inventory stock unless done manually.</p>
            
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
              >
                No, Keep
              </button>
              <button
                onClick={() => {
                  deleteSale(showDeleteConfirm);
                  setShowDeleteConfirm(null);
                }}
                className="px-4 py-2 bg-red-650 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/25 transition-all cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Sales;
