import React, { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { 
  FiSearch, FiPlus, FiDownload, FiEdit2, FiTrash2, FiChevronLeft, FiChevronRight, FiCreditCard, FiAlertCircle 
} from 'react-icons/fi';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Expenses = () => {
  const location = useLocation();
  const { expenses, addExpense, editExpense, deleteExpense, user, triggerToast } = useApp();

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("Add"); // Add, Edit
  const [selectedExp, setSelectedExp] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const expenseCategories = ["Electricity", "Transport", "Salary", "Rent", "Maintenance", "Office Expense", "Miscellaneous"];

  // Category wise pie chart data
  const pieChartData = useMemo(() => {
    const data = {};
    expenseCategories.forEach(cat => { data[cat] = 0; });
    
    expenses.forEach(e => {
      if (data[e.category] !== undefined) {
        data[e.category] += e.amount;
      }
    });

    return Object.keys(data)
      .map(key => ({ name: key, value: data[key] }))
      .filter(item => item.value > 0);
  }, [expenses]);

  const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#64748B'];

  // Filtering
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const matchesSearch = e.description.toLowerCase().includes(searchTerm.toLowerCase()) || e.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "All" || e.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchTerm, categoryFilter]);

  // Paginated
  const paginatedExpenses = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredExpenses.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredExpenses, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / itemsPerPage));

  // Reset page
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter]);

  const handleOpenAdd = () => {
    setModalMode("Add");
    setSelectedExp(null);
    reset({
      category: 'Electricity',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Paid'
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (location.state?.openAdd) {
      handleOpenAdd();
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleOpenEdit = (exp) => {
    setModalMode("Edit");
    setSelectedExp(exp);
    reset({
      category: exp.category,
      amount: exp.amount,
      description: exp.description,
      date: exp.date,
      status: exp.status
    });
    setIsModalOpen(true);
  };

  const onSubmit = (data) => {
    const formatted = {
      ...data,
      amount: Math.round(Number(data.amount || 0))
    };

    if (modalMode === "Add") {
      addExpense(formatted);
    } else {
      editExpense({
        ...selectedExp,
        ...formatted
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    deleteExpense(id);
    setShowDeleteConfirm(null);
  };

  const handleExportExcel = () => {
    const formatted = filteredExpenses.map(e => ({
      "Expense ID": e.id,
      "Expense Category": e.category,
      "Description": e.description,
      "Amount Spent (INR)": e.amount,
      "Transaction Date": e.date,
      "Payment Status": e.status
    }));
    exportTableToExcel(formatted, "ERP_Expense_Register", "Expenses");
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Operational Expenses</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Track worker payouts, cargo distribution logistics, municipal electrical grids bills, and warehouse rents</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={handleExportExcel}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Expenses</span>
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Log Expense</span>
          </button>
        </div>
      </div>

      {/* Visual chart and breakdown cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recharts pie card */}
        <div className="glass-panel p-5 rounded-[20px] md:col-span-2 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <FiCreditCard className="text-blue-500" />
              Category Expenses Distribution
            </h3>
            <p className="text-[11px] text-slate-400">Relative allocation percentages across departments</p>
          </div>
          
          <div className="h-[200px] w-full mt-4">
            {pieChartData.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">No expenses logged to chart.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Legend className="text-[10px]" layout="horizontal" verticalAlign="bottom" align="center" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expense cards metrics */}
        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-[20px]">
            <span className="text-[9px] uppercase font-bold text-slate-400 block font-sans">Total Monthly Budget Spent</span>
            <h3 className="text-xl font-bold mt-2 text-slate-800 dark:text-slate-100">
              ₹{expenses.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-2">Calculated across all historical expense logs</p>
          </div>
          <div className="glass-panel p-5 rounded-[20px]">
            <span className="text-[9px] uppercase font-bold text-slate-400 block font-sans">Pending Unpaid Bills</span>
            <h3 className="text-xl font-bold mt-2 text-red-500">
              ₹{expenses.filter(e => e.status === 'Pending').reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-2">Awaiting payment settlement</p>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-5 rounded-[20px] flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search description..."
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
          {expenseCategories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Expenses Table */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Expense ID</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Billing Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Amount</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedExpenses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No matching expenses found.
                  </td>
                </tr>
              ) : (
                paginatedExpenses.map(exp => (
                  <tr key={exp.id} className="text-slate-700 dark:text-slate-350 hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-400">{exp.id}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-805 dark:text-slate-200 max-w-[180px] truncate" title={exp.description}>
                      {exp.description}
                    </td>
                    <td className="px-6 py-4 text-slate-450">{exp.date}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        exp.status === 'Paid' ? 'bg-emerald-100 text-emerald-850 dark:bg-emerald-950/30 dark:text-emerald-300' : 'bg-amber-100 text-amber-850 dark:bg-amber-950/30 dark:text-amber-300'
                      }`}>
                        {exp.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-right text-slate-800 dark:text-slate-100">
                      ₹{exp.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(exp)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        {user?.role === 'Admin' && (
                          <button
                            onClick={() => setShowDeleteConfirm(exp.id)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/60 rounded-lg text-red-650 dark:text-red-400 transition-colors cursor-pointer"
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
        {filteredExpenses.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredExpenses.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredExpenses.length, currentPage * itemsPerPage)} of {filteredExpenses.length} entries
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

      {/* Log/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-md w-full overflow-hidden shadow-2xl">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                {modalMode === 'Edit' ? 'Modify Expense Log' : 'Log Operational Expense'}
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
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Expenditure Category</label>
                <select
                  {...register("category")}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                >
                  {expenseCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Expense Amount (₹)</label>
                  <input
                    type="number"
                    {...register("amount", { required: "Amount is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Billing Date</label>
                  <input
                    type="date"
                    {...register("date", { required: "Date is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Bill Description</label>
                <input
                  type="text"
                  {...register("description", { required: "Description required" })}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  placeholder="e.g. Workers bonus or Diesel Fuel"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Payment Status</label>
                <select
                  {...register("status")}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                >
                  <option value="Paid">Fully Settled (Paid)</option>
                  <option value="Pending">Unpaid (Awaiting Cashflow)</option>
                </select>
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
                  Save Bill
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
            <h4 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-1">Delete Expense Entry?</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">This expense record will be permanently deleted from database logs.</p>
            
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-all cursor-pointer"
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

    </div>
  );
};

export default Expenses;
