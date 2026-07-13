import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { 
  FiSearch, FiPlus, FiDownload, FiEdit2, FiTrash2, FiChevronLeft, FiChevronRight, FiDollarSign, FiAlertCircle 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Customers = () => {
  const { customers, addCustomer, editCustomer, deleteCustomer, collectCustomerPayment, triggerToast } = useApp();

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPending, setFilterPending] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("Add"); // Add, Edit
  const [selectedCust, setSelectedCust] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [paymentCollector, setPaymentCollector] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Filter
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchesSearch = 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone.includes(searchTerm) ||
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.address.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesPending = !filterPending || c.pendingAmount > 0;

      return matchesSearch && matchesPending;
    });
  }, [customers, searchTerm, filterPending]);

  // Paginated
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCustomers, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / itemsPerPage));

  // Reset page
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterPending]);

  const handleOpenAdd = () => {
    setModalMode("Add");
    setSelectedCust(null);
    reset({
      name: '',
      phone: '',
      email: '',
      address: '',
      pendingAmount: 0,
      notes: 'Retail walk-in buyer'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cust) => {
    setModalMode("Edit");
    setSelectedCust(cust);
    reset({
      name: cust.name,
      phone: cust.phone,
      email: cust.email,
      address: cust.address,
      pendingAmount: cust.pendingAmount,
      notes: cust.notes
    });
    setIsModalOpen(true);
  };

  const onSubmit = (data) => {
    const formatted = {
      ...data,
      pendingAmount: Math.round(Number(data.pendingAmount || 0))
    };

    if (modalMode === "Add") {
      addCustomer(formatted);
    } else {
      editCustomer({
        ...selectedCust,
        ...formatted
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    deleteCustomer(id);
    setShowDeleteConfirm(null);
  };

  const handleExportExcel = () => {
    const formatted = filteredCustomers.map(c => ({
      "Customer ID": c.id,
      "Customer Name": c.name,
      "Phone": c.phone,
      "Email": c.email,
      "Address": c.address,
      "Total Purchase (INR)": c.totalPurchase,
      "Pending Balance (INR)": c.pendingAmount,
      "Status": c.pendingAmount > 0 ? "Pending" : "Cleared",
      "Last Purchase Date": c.lastPurchaseDate,
      "Notes": c.notes
    }));
    exportTableToExcel(formatted, "ERP_Customers_CRM", "Customers");
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Customer CRM Directory</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Track builder contractors, walk-in clients, invoice totals, and accounts receivables</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={handleExportExcel}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Customers</span>
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Register Client</span>
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="glass-panel p-5 rounded-[20px] flex flex-col sm:flex-row justify-between gap-4 items-center">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search name, contact, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          />
        </div>

        {/* Pending receivables check */}
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filterPending}
            onChange={(e) => setFilterPending(e.target.checked)}
            className="w-4 h-4 border border-slate-200 rounded-lg text-blue-600 focus:ring-0 cursor-pointer"
          />
          <span>Show Pending Receivables Only</span>
        </label>
      </div>

      {/* Customers Table */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Customer ID</th>
                <th className="px-6 py-4">Client Name</th>
                <th className="px-6 py-4">Contact Info</th>
                <th className="px-6 py-4">Billing Address</th>
                <th className="px-6 py-4 text-right">Total Purchases</th>
                <th className="px-6 py-4 text-right">Credit Balance</th>
                <th className="px-6 py-4">Last Purchase</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No customers found matching search criteria.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map(cust => (
                  <tr key={cust.id} className="text-slate-700 dark:text-slate-350 hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-400">{cust.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="font-semibold text-slate-850 dark:text-slate-200">{cust.name}</div>
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                          cust.pendingAmount > 0 ? 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        }`}>
                          {cust.pendingAmount > 0 ? 'Pending' : 'Cleared'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 max-w-[120px] truncate">{cust.notes}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-700 dark:text-slate-300">{cust.phone}</div>
                      <div className="text-[10px] text-slate-400">{cust.email}</div>
                    </td>
                    <td className="px-6 py-4 max-w-[150px] truncate text-slate-500 dark:text-slate-405" title={cust.address}>
                      {cust.address}
                    </td>
                    <td className="px-6 py-4 font-semibold text-right">
                      ₹{cust.totalPurchase.toLocaleString()}
                    </td>
                    <td className={`px-6 py-4 font-bold text-right ${cust.pendingAmount > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                      ₹{cust.pendingAmount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-450">{cust.lastPurchaseDate}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-2">
                        {cust.pendingAmount > 0 && (
                          <button
                            onClick={() => setPaymentCollector(cust)}
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/60 rounded-lg text-emerald-650 dark:text-emerald-400 transition-colors cursor-pointer"
                            title="Collect Outstanding Balance"
                          >
                            <FiDollarSign className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEdit(cust)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(cust.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/60 rounded-lg text-red-650 dark:text-red-400 transition-colors cursor-pointer"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredCustomers.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredCustomers.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredCustomers.length, currentPage * itemsPerPage)} of {filteredCustomers.length} entries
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

      {/* Add / Edit Client Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-md w-full overflow-hidden shadow-2xl">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                {modalMode === 'Edit' ? 'Modify Client Profile' : 'Register New Client'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold bg-slate-100 dark:bg-slate-850 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  {...register("name", { required: "Name is required" })}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  placeholder="e.g. Ramesh Patil"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Phone Number</label>
                  <input
                    type="text"
                    {...register("phone", { required: "Phone is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                    placeholder="+91 99..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    {...register("email")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                    placeholder="name@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Billing Address</label>
                <input
                  type="text"
                  {...register("address", { required: "Address is required" })}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  placeholder="Street and City"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Credit / Pending Balance (₹)</label>
                  <input
                    type="number"
                    disabled={modalMode === 'Edit' && selectedCust?.totalPurchase > 0} // lock balance during editing if they have transactions
                    {...register("pendingAmount")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Client Tag/Notes</label>
                  <select
                    {...register("notes")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Retail walk-in buyer">Retail walk-in buyer</option>
                    <option value="Regular building contractor">Regular building contractor</option>
                    <option value="Agri-bulk purchaser">Agri-bulk purchaser</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                >
                  Save Profile
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-sm w-full p-6 text-center shadow-xl">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-650 dark:text-red-400 mx-auto mb-4">
              <FiAlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-1">Delete Customer Record?</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">This customer CRM profile will be permanently deleted. Invoice logs will remain archived.</p>
            
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-305 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 bg-red-650 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/25 transition-all cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Collector Modal */}
      {paymentCollector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-md w-full overflow-hidden shadow-2xl animate-fade-in">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-955/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                Collect Payment Received
              </h3>
              <button 
                onClick={() => setPaymentCollector(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold bg-slate-100 dark:bg-slate-850 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Form Content */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const amt = e.target.amount.value;
                if (!amt || Number(amt) <= 0 || Number(amt) > paymentCollector.pendingAmount) {
                  triggerToast("Please enter a valid amount within outstanding balance limit.", "error");
                  return;
                }
                collectCustomerPayment(paymentCollector.id, Number(amt));
                setPaymentCollector(null);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Record cash, card, or UPI payments collected to pay off this customer's account balance.
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Customer Name</span>
                <p className="text-xs font-bold text-slate-855 dark:text-white mt-1">{paymentCollector.name}</p>
                <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-slate-200/40 dark:border-slate-800/40">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Purchases</span>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">₹{paymentCollector.totalPurchase.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Current Outstanding Balance</span>
                    <p className="text-xs font-bold text-red-500 mt-1">₹{paymentCollector.pendingAmount.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Amount Collected (₹)</label>
                <input
                  type="number"
                  name="amount"
                  max={paymentCollector.pendingAmount}
                  min={1}
                  defaultValue={paymentCollector.pendingAmount}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Collection Payment Method</label>
                <select
                  name="method"
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI/QR Code</option>
                  <option value="Card">Card Reader</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPaymentCollector(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  Record Payment
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Customers;
