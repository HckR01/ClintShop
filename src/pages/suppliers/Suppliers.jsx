import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { 
  FiSearch, FiPlus, FiDownload, FiEdit2, FiTrash2, FiChevronLeft, FiChevronRight, FiAlertCircle 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportTableToExcel } from '../../utils/excelExport';

const Suppliers = () => {
  const { suppliers, addSupplier, editSupplier, deleteSupplier, triggerToast } = useApp();

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBalance, setFilterBalance] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("Add"); // Add, Edit
  const [selectedSupp, setSelectedSupp] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Filter
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => {
      const matchesSearch = 
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.phone.includes(searchTerm) ||
        s.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.gstNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.productsSupplied.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesBalance = !filterBalance || s.balanceDue > 0;

      return matchesSearch && matchesBalance;
    });
  }, [suppliers, searchTerm, filterBalance]);

  // Paginated
  const paginatedSuppliers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredSuppliers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredSuppliers, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredSuppliers.length / itemsPerPage));

  // Reset page
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterBalance]);

  const handleOpenAdd = () => {
    setModalMode("Add");
    setSelectedSupp(null);
    reset({
      name: '',
      phone: '',
      address: '',
      gstNumber: '',
      productsSupplied: 'Cement',
      balanceDue: 0
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (supp) => {
    setModalMode("Edit");
    setSelectedSupp(supp);
    reset({
      name: supp.name,
      phone: supp.phone,
      address: supp.address,
      gstNumber: supp.gstNumber,
      productsSupplied: supp.productsSupplied,
      balanceDue: supp.balanceDue
    });
    setIsModalOpen(true);
  };

  const onSubmit = (data) => {
    const formatted = {
      ...data,
      balanceDue: Math.round(Number(data.balanceDue || 0))
    };

    if (modalMode === "Add") {
      addSupplier(formatted);
    } else {
      editSupplier({
        ...selectedSupp,
        ...formatted
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    deleteSupplier(id);
    setShowDeleteConfirm(null);
  };

  const handleExportExcel = () => {
    const formatted = filteredSuppliers.map(s => ({
      "Supplier ID": s.id,
      "Supplier Name": s.name,
      "Phone": s.phone,
      "Address": s.address,
      "GSTIN Registration": s.gstNumber,
      "Supplied Categories": s.productsSupplied,
      "Total Purchased (INR)": s.totalPurchase,
      "Dues Outstanding (INR)": s.balanceDue
    }));
    exportTableToExcel(formatted, "ERP_Suppliers_Directory", "Suppliers");
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Supplier Partners Directory</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Audit agrochemical suppliers, steel mill yards, cement distributors, and accounts payable balances</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={handleExportExcel}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Suppliers</span>
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Register Supplier</span>
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-panel p-5 rounded-[20px] flex flex-col sm:flex-row justify-between gap-4 items-center">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search supplier, GSTIN, material..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          />
        </div>

        {/* Dues filter */}
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filterBalance}
            onChange={(e) => setFilterBalance(e.target.checked)}
            className="w-4 h-4 border border-slate-200 rounded-lg text-blue-600 focus:ring-0 cursor-pointer"
          />
          <span>Show Outstanding Dues Only</span>
        </label>
      </div>

      {/* Suppliers Table */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Supplier ID</th>
                <th className="px-6 py-4">Corporate Title</th>
                <th className="px-6 py-4">GST Number</th>
                <th className="px-6 py-4">Supplied Categories</th>
                <th className="px-6 py-4 text-right">Total Purchased</th>
                <th className="px-6 py-4 text-right">Outstanding Dues</th>
                <th className="px-6 py-4">Warehouse Depot</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedSuppliers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No supplier partners registered.
                  </td>
                </tr>
              ) : (
                paginatedSuppliers.map(supp => (
                  <tr key={supp.id} className="text-slate-700 dark:text-slate-355 hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-400">{supp.id}</td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-850 dark:text-slate-200">{supp.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Phone: {supp.phone}</div>
                    </td>
                    <td className="px-6 py-4 font-mono text-[10px] text-slate-500 dark:text-slate-405">{supp.gstNumber}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-semibold bg-blue-50 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
                        {supp.productsSupplied}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-right">
                      ₹{supp.totalPurchase.toLocaleString()}
                    </td>
                    <td className={`px-6 py-4 font-bold text-right ${supp.balanceDue > 0 ? 'text-red-500' : 'text-slate-450'}`}>
                      ₹{supp.balanceDue.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 max-w-[140px] truncate text-slate-450" title={supp.address}>
                      {supp.address}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(supp)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(supp.id)}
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
        {filteredSuppliers.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredSuppliers.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredSuppliers.length, currentPage * itemsPerPage)} of {filteredSuppliers.length} entries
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

      {/* Add / Edit Supplier Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-md w-full overflow-hidden shadow-2xl">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                {modalMode === 'Edit' ? 'Modify Supplier Record' : 'Register New Supplier'}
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
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Corporate Title / Company Name</label>
                <input
                  type="text"
                  {...register("name", { required: "Name is required" })}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  placeholder="e.g. Ultratech Industries"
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
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    {...register("gstNumber", { required: "GST number is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white font-mono"
                    placeholder="27ABCDE1234F..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Warehouse Yard Address</label>
                <input
                  type="text"
                  {...register("address", { required: "Address is required" })}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  placeholder="Yards and City"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Outstanding Debt Dues (₹)</label>
                  <input
                    type="number"
                    disabled={modalMode === 'Edit' && selectedSupp?.totalPurchase > 0} // lock balance during editing if they have transaction logs
                    {...register("balanceDue")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Supplied Categories</label>
                  <select
                    {...register("productsSupplied")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Cement">Cement</option>
                    <option value="Steel Rod">Steel Rod</option>
                    <option value="Fertilizer">Fertilizer</option>
                    <option value="Cement, Steel Rod">Cement, Steel Rod</option>
                    <option value="Cement, Fertilizer">Cement, Fertilizer</option>
                    <option value="Steel Rod, Fertilizer">Steel Rod, Fertilizer</option>
                    <option value="Cement, Steel Rod, Fertilizer">All (Cement, Steel, Fertilizer)</option>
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
                  Save Partner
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
            <h4 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-1">Delete Supplier Partner?</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">This partner profile will be permanently deleted. Purchase histories will remain archived.</p>
            
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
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

export default Suppliers;
