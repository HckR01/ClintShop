import React, { useState, useMemo } from 'react';
import { 
  FiFileText, FiCalendar, FiDownload, FiDollarSign, FiPercent, FiTrendingUp, FiShoppingBag, FiCreditCard 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Reports = () => {
  const { sales, purchases, products, expenses, customers, suppliers } = useApp();

  // Date selectors
  const [rangePreset, setRangePreset] = useState("Monthly"); // Daily, Weekly, Monthly, Yearly, Custom
  const [startDate, setStartDate] = useState(() => {
    // Default: first day of current month (July 2026)
    return "2026-07-01";
  });
  const [endDate, setEndDate] = useState("2026-07-14"); // Current mock date
  const [reportType, setReportType] = useState("Sales"); // Sales, Purchase, Stock, Profit, Expense, GST, Customer, Supplier

  // Adjust dates based on preset select
  const handlePresetChange = (preset) => {
    setRangePreset(preset);
    const today = new Date("2026-07-14");
    let start = new Date("2026-07-14");
    
    if (preset === "Daily") {
      setStartDate("2026-07-14");
      setEndDate("2026-07-14");
    } else if (preset === "Weekly") {
      start.setDate(today.getDate() - 7);
      setStartDate(start.toISOString().split('T')[0]);
      setEndDate("2026-07-14");
    } else if (preset === "Monthly") {
      start.setDate(today.getDate() - 30);
      setStartDate(start.toISOString().split('T')[0]);
      setEndDate("2026-07-14");
    } else if (preset === "Yearly") {
      setStartDate("2026-01-01");
      setEndDate("2026-07-14");
    }
  };

  // Compile Report Data (useMemo)
  const reportData = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const isInRange = (dateStr) => {
      const date = new Date(dateStr);
      return date >= start && date <= end;
    };

    switch (reportType) {
      case "Sales": {
        const list = sales.filter(s => isInRange(s.date));
        const totalAmount = list.reduce((sum, s) => sum + s.total, 0);
        const totalGST = list.reduce((sum, s) => sum + s.gst, 0);
        const totalDiscount = list.reduce((sum, s) => sum + s.discount, 0);
        
        return {
          headers: ["Invoice #", "Customer", "Date", "Payment", "Subtotal", "GST", "Total"],
          summary: [
            { label: "Total Invoices", value: list.length },
            { label: "Net GST Collected", value: `₹${totalGST.toLocaleString()}` },
            { label: "Discounts Issued", value: `₹${totalDiscount.toLocaleString()}` },
            { label: "Net Sales Revenue", value: `₹${totalAmount.toLocaleString()}` }
          ],
          rows: list.map(s => [
            s.invoiceNumber, s.customerName, s.date, `${s.paymentMethod} (${s.paymentStatus})`,
            `₹${s.subtotal.toLocaleString()}`, `₹${s.gst.toLocaleString()}`, `₹${s.total.toLocaleString()}`
          ]),
          raw: list
        };
      }
      
      case "Purchase": {
        const list = purchases.filter(p => isInRange(p.purchaseDate));
        const totalAmount = list.reduce((sum, p) => sum + p.totalAmount, 0);
        const totalGST = list.reduce((sum, p) => sum + p.gst, 0);
        
        return {
          headers: ["Purchase ID", "Supplier", "Invoice #", "Date", "Status", "GST Tax", "Total Paid"],
          summary: [
            { label: "Total Shipments", value: list.length },
            { label: "Net Input GST Paid", value: `₹${totalGST.toLocaleString()}` },
            { label: "Asset Restock Cost", value: `₹${(totalAmount - totalGST).toLocaleString()}` },
            { label: "Total Acquisition Cost", value: `₹${totalAmount.toLocaleString()}` }
          ],
          rows: list.map(p => [
            p.id, p.supplierName, p.invoiceNumber, p.purchaseDate, p.status,
            `₹${p.gst.toLocaleString()}`, `₹${p.totalAmount.toLocaleString()}`
          ]),
          raw: list
        };
      }

      case "Stock": {
        const list = products;
        const valuation = list.reduce((sum, p) => sum + (p.currentStock * p.purchasePrice), 0);
        const lowStock = list.filter(p => p.currentStock <= p.minStock).length;
        
        return {
          headers: ["Product ID", "Product Name", "Category", "Supplier", "Unit Price", "Stock Level", "Asset Value"],
          summary: [
            { label: "Unique Items", value: list.length },
            { label: "Low Stock Alert Count", value: lowStock },
            { label: "Average Unit Cost", value: `₹${Math.round(valuation / list.length).toLocaleString()}` },
            { label: "Total Stock Valuation", value: `₹${Math.round(valuation).toLocaleString()}` }
          ],
          rows: list.map(p => [
            p.id, p.name, p.category, p.supplier, `₹${p.purchasePrice}`, `${p.currentStock} ${p.unit}s`,
            `₹${Math.round(p.currentStock * p.purchasePrice).toLocaleString()}`
          ]),
          raw: list
        };
      }

      case "Profit": {
        // Net profit calculation on sales
        const list = sales.filter(s => isInRange(s.date));
        let revenue = 0;
        let cogs = 0; // Cost of Goods Sold
        let netProfit = 0;

        list.forEach(sale => {
          revenue += sale.total;
          sale.products.forEach(item => {
            const prod = products.find(p => p.id === item.productId);
            const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
            const cost = pPrice * item.quantity;
            cogs += cost;
          });
        });

        // Net Profit = Revenue - COGS - GST
        // Wait, Revenue includes GST, so GST is typically liability.
        // Let's simply compute Gross Margin = revenue - cogs
        netProfit = revenue - cogs;

        return {
          headers: ["Invoice #", "Customer", "Billing Date", "Sales Revenue", "Estimated COGS Cost", "Margin profit"],
          summary: [
            { label: "Total Orders Closed", value: list.length },
            { label: "Gross Revenues", value: `₹${revenue.toLocaleString()}` },
            { label: "Cost of Goods Sold (COGS)", value: `₹${Math.round(cogs).toLocaleString()}` },
            { label: "Gross Estimated Profit", value: `₹${Math.round(netProfit).toLocaleString()}` }
          ],
          rows: list.map(s => {
            let sCogs = 0;
            s.products.forEach(item => {
              const prod = products.find(p => p.id === item.productId);
              const pPrice = prod ? prod.purchasePrice : item.price * 0.85;
              sCogs += pPrice * item.quantity;
            });
            const sProfit = s.total - sCogs;
            return [
              s.invoiceNumber, s.customerName, s.date, `₹${s.total.toLocaleString()}`,
              `₹${Math.round(sCogs).toLocaleString()}`, `₹${Math.round(sProfit).toLocaleString()}`
            ];
          }),
          raw: list
        };
      }

      case "Expense": {
        const list = expenses.filter(e => isInRange(e.date));
        const totalAmount = list.reduce((sum, e) => sum + e.amount, 0);
        
        return {
          headers: ["Expense ID", "Category", "Description", "Date", "Status", "Amount (INR)"],
          summary: [
            { label: "Logged Vouchers", value: list.length },
            { label: "Rent / Salary Outflow", value: `₹${list.filter(e => e.category === 'Rent' || e.category === 'Salary').reduce((sum, e) => sum + e.amount, 0).toLocaleString()}` },
            { label: "Electricity / Transport Bills", value: `₹${list.filter(e => e.category === 'Electricity' || e.category === 'Transport').reduce((sum, e) => sum + e.amount, 0).toLocaleString()}` },
            { label: "Total Operations Cost", value: `₹${totalAmount.toLocaleString()}` }
          ],
          rows: list.map(e => [
            e.id, e.category, e.description, e.date, e.status, `₹${e.amount.toLocaleString()}`
          ]),
          raw: list
        };
      }

      case "GST": {
        // GST liability = Sales output tax - Purchase input tax credit
        const sList = sales.filter(s => isInRange(s.date));
        const pList = purchases.filter(p => isInRange(p.purchaseDate));

        const outputGST = sList.reduce((sum, s) => sum + s.gst, 0);
        const inputGST = pList.reduce((sum, p) => sum + p.gst, 0);
        const netGSTLiability = outputGST - inputGST;

        return {
          headers: ["Month/Date", "Invoice / Ref #", "Type", "Taxable Amount", "GST Tax (INR)", "Status"],
          summary: [
            { label: "Sales Output GST Collected", value: `₹${outputGST.toLocaleString()}` },
            { label: "Purchase Input GST Paid", value: `₹${inputGST.toLocaleString()}` },
            { label: "Tax Liability Margin", value: netGSTLiability >= 0 ? "PAYABLE" : "CREDIT REFUND" },
            { label: "Net GST Liability Due", value: `₹${Math.abs(netGSTLiability).toLocaleString()}` }
          ],
          rows: [
            ...sList.map(s => [s.date, s.invoiceNumber, "Sales (Output)", `₹${(s.total - s.gst).toLocaleString()}`, `₹${s.gst.toLocaleString()}`, s.paymentStatus]),
            ...pList.map(p => [p.purchaseDate, p.invoiceNumber, "Purchase (Input)", `₹${(p.totalAmount - p.gst).toLocaleString()}`, `₹${p.gst.toLocaleString()}`, p.status])
          ].sort((a, b) => new Date(b[0]) - new Date(a[0])),
          raw: { outputGST, inputGST, netGSTLiability }
        };
      }

      case "Customer": {
        const list = customers;
        return {
          headers: ["Customer ID", "Customer Name", "Contact", "Total Purchase Vol", "Outstanding Balance", "Last Purchase Date"],
          summary: [
            { label: "Active CRM Accounts", value: list.length },
            { label: "Total Sales Realized", value: `₹${list.reduce((sum, c) => sum + c.totalPurchase, 0).toLocaleString()}` },
            { label: "Total Receivables Outstanding", value: `₹${list.reduce((sum, c) => sum + c.pendingAmount, 0).toLocaleString()}` },
            { label: "Average Purchase / Client", value: `₹${Math.round(list.reduce((sum, c) => sum + c.totalPurchase, 0) / list.length).toLocaleString()}` }
          ],
          rows: list.map(c => [
            c.id, c.name, c.phone, `₹${c.totalPurchase.toLocaleString()}`, `₹${c.pendingAmount.toLocaleString()}`, c.lastPurchaseDate
          ]),
          raw: list
        };
      }

      case "Supplier": {
        const list = suppliers;
        return {
          headers: ["Supplier ID", "Supplier Corporate", "GSTIN", "Total Purchased Cost", "Accounts Payable Dues", "Supply Type"],
          summary: [
            { label: "Active Supplier Lines", value: list.length },
            { label: "Total Restock Purchases", value: `₹${list.reduce((sum, s) => sum + s.totalPurchase, 0).toLocaleString()}` },
            { label: "Accounts Payable Dues", value: `₹${list.reduce((sum, s) => sum + s.balanceDue, 0).toLocaleString()}` },
            { label: "Average Order Value", value: `₹${Math.round(list.reduce((sum, s) => sum + s.totalPurchase, 0) / list.length).toLocaleString()}` }
          ],
          rows: list.map(s => [
            s.id, s.name, s.gstNumber, `₹${s.totalPurchase.toLocaleString()}`, `₹${s.balanceDue.toLocaleString()}`, s.productsSupplied
          ]),
          raw: list
        };
      }

      default:
        return { headers: [], summary: [], rows: [], raw: [] };
    }
  }, [sales, purchases, products, expenses, customers, suppliers, reportType, startDate, endDate]);

  const handleExportReportExcel = () => {
    // Formatting rows for SheetJS JSON
    let formatted = [];
    if (reportType === "GST") {
      formatted = reportData.rows.map(row => ({
        "Date": row[0],
        "Reference ID": row[1],
        "Type": row[2],
        "Taxable Subtotal": row[3],
        "GST Amount": row[4],
        "Status": row[5]
      }));
    } else {
      formatted = reportData.rows.map(row => {
        const rowObj = {};
        reportData.headers.forEach((header, idx) => {
          rowObj[header] = row[idx];
        });
        return rowObj;
      });
    }

    exportTableToExcel(formatted, `ERP_Report_${reportType}`, reportType);
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Financial & Audit Reports</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Compile tax declarations, audit purchase margins, assess operational cash flows, and generate Excel worksheets</p>
        </div>
        <button 
          onClick={handleExportReportExcel}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/25 transition-all cursor-pointer"
        >
          <FiDownload className="w-4 h-4" />
          <span>Export Excel Report</span>
        </button>
      </div>

      {/* Selectors Panel */}
      <div className="glass-panel p-5 rounded-[20px] grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        
        {/* Preset date ranges */}
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Time Preset</label>
          <select
            value={rangePreset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
          >
            <option value="Daily">Daily Preset (Today)</option>
            <option value="Weekly">Weekly Preset (Last 7d)</option>
            <option value="Monthly">Monthly Preset (Last 30d)</option>
            <option value="Yearly">Yearly Preset (YTD)</option>
            <option value="Custom">Custom Date Range</option>
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Start Date</label>
          <input
            type="date"
            disabled={rangePreset !== "Custom"}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white disabled:opacity-50"
          />
        </div>

        {/* End Date */}
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">End Date</label>
          <input
            type="date"
            disabled={rangePreset !== "Custom"}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white disabled:opacity-50"
          />
        </div>

        {/* Report Category */}
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Report Category</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
          >
            <option value="Sales">Sales Revenue Report</option>
            <option value="Purchase">Supplier Restocking Report</option>
            <option value="Stock">Stock Asset Valuation</option>
            <option value="Profit">Gross Profit Margins</option>
            <option value="Expense">Operational Expenditures</option>
            <option value="GST">GST Tax Returns (Input vs Output)</option>
            <option value="Customer">Customer CRM Report</option>
            <option value="Supplier">Supplier Account Balance Sheet</option>
          </select>
        </div>

      </div>

      {/* Summary KPI Panel inside Report */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {reportData.summary.map((kpi, idx) => (
          <div key={idx} className="glass-panel p-4 rounded-[20px] text-left">
            <span className="text-[9px] uppercase font-bold text-slate-400 block">{kpi.label}</span>
            <p className="text-base font-extrabold text-slate-850 dark:text-slate-100 mt-1.5">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Compile Table List Card */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-100/10 dark:bg-slate-950/10 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <FiFileText />
            Generated {reportType} Report Log Table ({reportData.rows.length} rows)
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">Range: {startDate} to {endDate}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-955/10 text-[10px] uppercase font-bold text-slate-400">
                {reportData.headers.map((h, i) => (
                  <th key={i} className="px-6 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-slate-700 dark:text-slate-350">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.headers.length} className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No matching report entries generated for this date range.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    {row.map((cell, cellIdx) => (
                      <td 
                        key={cellIdx} 
                        className={`px-6 py-3.5 ${
                          cellIdx === 0 && reportType !== 'GST' ? 'font-bold text-slate-800 dark:text-slate-200' : ''
                        } ${
                          (cell.toString().startsWith('₹') && cellIdx === row.length - 1) || (reportType === 'GST' && cellIdx === 4) ? 'font-bold text-slate-800 dark:text-slate-250 text-right' : ''
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Reports;
