import React, { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { 
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiEye, 
  FiFilter, FiDownload, FiChevronLeft, FiChevronRight, FiAlertTriangle 
} from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { exportProductsToExcel } from '../../utils/excelExport';

const Products = () => {
  const location = useLocation();
  const { products, addProduct, editProduct, deleteProduct, suppliers, user, triggerToast } = useApp();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [brandFilter, setBrandFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All"); // All, Low Stock, Out of Stock, In Stock

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("Add"); // Add, Edit, View
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // stores ID of product to delete

  // React Hook Form
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm();
  const watchCategory = watch("category");

  // Dynamic filter values
  const brands = useMemo(() => {
    const list = new Set(products.map(p => p.brand));
    return ["All", ...Array.from(list)];
  }, [products]);

  // Filter & Search Logic
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = 
        (p.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.brand || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.company || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.barcode || "").includes(searchTerm);
      
      const matchesCategory = categoryFilter === "All" || p.category === categoryFilter;
      const matchesBrand = brandFilter === "All" || p.brand === brandFilter;
      
      let matchesStock = true;
      if (stockFilter === "Low Stock") {
        matchesStock = p.currentStock <= p.minStock && p.currentStock > 0;
      } else if (stockFilter === "Out of Stock") {
        matchesStock = p.currentStock === 0;
      } else if (stockFilter === "In Stock") {
        matchesStock = p.currentStock > 0;
      }

      return matchesSearch && matchesCategory && matchesBrand && matchesStock;
    });
  }, [products, searchTerm, categoryFilter, brandFilter, stockFilter]);

  // Paginated Products
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));

  // Reset pagination on filter change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, brandFilter, stockFilter]);

  // Handle Form Open (Add)
  const handleOpenAdd = () => {
    setModalMode("Add");
    setSelectedProduct(null);
    reset({
      name: '',
      category: 'Cement',
      brand: '',
      company: '',
      size: '',
      unit: 'Bag',
      purchasePrice: '',
      sellingPrice: '',
      gst: '28',
      currentStock: '',
      minStock: '',
      supplier: suppliers[0]?.name || 'Default Supplier',
      barcode: '',
      subcategory: ''
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (location.state?.openAdd) {
      handleOpenAdd();
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Handle Form Open (Edit/View)
  const handleOpenEditOrView = (prod, mode) => {
    setModalMode(mode);
    setSelectedProduct(prod);
    reset({
      name: prod.name,
      category: prod.category,
      brand: prod.brand,
      company: prod.company,
      size: prod.size,
      unit: prod.unit,
      purchasePrice: prod.purchasePrice,
      sellingPrice: prod.sellingPrice,
      gst: String(prod.gst),
      currentStock: prod.currentStock,
      minStock: prod.minStock,
      supplier: prod.supplier,
      barcode: prod.barcode,
      subcategory: prod.subcategory || ''
    });
    setIsModalOpen(true);
  };

  const onSubmit = (data) => {
    const formatted = {
      ...data,
      company: data.company || "",
      size: data.size || "",
      barcode: data.barcode || "",
      subcategory: data.category === 'Fertilizer' ? data.subcategory : '',
      purchasePrice: Math.round(Number(data.purchasePrice)),
      sellingPrice: Math.round(Number(data.sellingPrice)),
      gst: Number(data.gst),
      currentStock: Number(data.currentStock),
      minStock: Number(data.minStock),
    };

    if (modalMode === "Add") {
      addProduct(formatted);
    } else {
      editProduct({ ...formatted, id: selectedProduct.id, dateAdded: selectedProduct.dateAdded });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    if (user?.role !== 'Admin') {
      triggerToast("Access Denied: Staff cannot delete products.", "error");
      return;
    }
    deleteProduct(id);
    setShowDeleteConfirm(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Module Title & Upper buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Products Catalog</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">Manage shop items, inventory constraints, and custom pricing models</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={() => exportProductsToExcel(filteredProducts)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 shadow-sm transition-all cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Export Catalog</span>
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Panel */}
      <div className="glass-panel p-5 rounded-[20px] grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
        {/* Search Input */}
        <div className="relative col-span-1 sm:col-span-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search products, brand..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-xl text-xs outline-none transition-all dark:text-white"
          />
        </div>

        {/* Category Filter */}
        <div className="flex flex-col">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          >
            <option value="All">All Categories</option>
            <option value="Cement">Cement</option>
            <option value="Steel Rod">Steel Rod</option>
            <option value="Fertilizer">Fertilizer</option>
          </select>
        </div>

        {/* Brand Filter */}
        <div className="flex flex-col">
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          >
            <option value="All">All Brands</option>
            {brands.filter(b => b !== "All").map(brand => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
        </div>

        {/* Stock Level Filter */}
        <div className="flex flex-col">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
          >
            <option value="All">All Stock Levels</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="glass-panel rounded-[20px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-100/30 dark:bg-slate-950/20 text-[10px] uppercase font-bold text-slate-400">
                <th className="px-6 py-4">Product Details</th>
                <th className="px-6 py-4">Brand / Company</th>
                <th className="px-6 py-4">Cost / Selling Price</th>
                <th className="px-6 py-4">Stock Status</th>
                <th className="px-6 py-4">Supplier</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150/40 dark:divide-slate-800/50 text-xs">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No products found matching the criteria.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map(prod => (
                  <tr key={prod.id} className="text-slate-700 dark:text-slate-350 hover:bg-slate-100/10 dark:hover:bg-slate-850/10 transition-colors">
                    {/* ID & Name */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{prod.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-1">
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{prod.id}</span>
                        <span>{prod.category}{prod.subcategory ? ` (${prod.subcategory})` : ''}</span>
                        {prod.size && (
                          <>
                            <span>|</span>
                            <span>{prod.size}</span>
                          </>
                        )}
                      </div>
                    </td>
                    {/* Brand */}
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800 dark:text-slate-300">{prod.brand}</div>
                      <div className="text-[10px] text-slate-400">{prod.company}</div>
                    </td>
                    {/* Cost / Selling */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-blue-600 dark:text-blue-400">₹{prod.sellingPrice}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Cost: ₹{prod.purchasePrice} (GST {prod.gst}%)</div>
                    </td>
                    {/* Stock Status */}
                    <td className="px-6 py-4">
                      <div className={`font-bold ${
                        prod.currentStock === 0 ? 'text-red-500' :
                        prod.currentStock <= prod.minStock ? 'text-amber-500' : 'text-slate-700 dark:text-slate-200'
                      }`}>
                        {prod.currentStock} {prod.unit}s
                      </div>
                      <div className="text-[9px] text-slate-400 mt-0.5">Min Threshold: {prod.minStock}</div>
                    </td>
                    {/* Supplier */}
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 max-w-[140px] truncate">
                      {prod.supplier}
                    </td>
                    {/* Actions */}
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center items-center gap-2">
                        <button 
                          onClick={() => handleOpenEditOrView(prod, "View")}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <FiEye className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleOpenEditOrView(prod, "Edit")}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                          title="Edit Details"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => setShowDeleteConfirm(prod.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/60 rounded-lg text-red-650 dark:text-red-400 transition-colors cursor-pointer"
                          title="Delete Product"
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

        {/* Pagination Panel */}
        {filteredProducts.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-100/10 dark:bg-slate-950/10 text-xs text-slate-500">
            <span>
              Showing {Math.min(filteredProducts.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredProducts.length, currentPage * itemsPerPage)} of {filteredProducts.length} entries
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

      {/* Add / Edit / View Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-lg w-full overflow-hidden shadow-2xl">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-250/30 dark:border-slate-800/50 flex justify-between items-center bg-slate-50 dark:bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                {modalMode === 'View' ? 'Product Specifications' : modalMode === 'Edit' ? 'Modify Catalog Details' : 'Add New Product Record'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <fieldset disabled={modalMode === 'View'} className="space-y-4 border-none p-0 m-0">
                {/* Row 1: Name */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Product Name</label>
                  <input
                    type="text"
                    {...register("name", { required: "Name is required" })}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    placeholder="e.g. Tata Tiscon Steel Rod 12mm"
                  />
                  {errors.name && <p className="text-red-500 text-[10px] mt-1">{errors.name.message}</p>}
                </div>

                {/* Row 2: Category & Brand */}
                <div className={`grid grid-cols-1 ${watchCategory === 'Fertilizer' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Category</label>
                    <select
                      {...register("category")}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    >
                      <option value="Cement">Cement</option>
                      <option value="Steel Rod">Steel Rod</option>
                      <option value="Fertilizer">Fertilizer</option>
                    </select>
                  </div>

                  {watchCategory === 'Fertilizer' && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Subcategory</label>
                      <select
                        {...register("subcategory")}
                        className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                      >
                        <option value="Urea">Urea</option>
                        <option value="DAP">DAP</option>
                        <option value="NPK">NPK</option>
                        <option value="Potash">Potash</option>
                        <option value="Organic">Organic</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Brand</label>
                    <input
                      type="text"
                      {...register("brand", { required: "Brand is required" })}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                      placeholder="e.g. Tata"
                    />
                    {errors.brand && <p className="text-red-500 text-[10px] mt-1">{errors.brand.message}</p>}
                  </div>
                </div>

                {/* Row 3: Unit of Measure */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Unit of Measure</label>
                  <select
                    {...register("unit")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Bag">Bag</option>
                    <option value="Ton">Ton</option>
                    <option value="Kg">Kg</option>
                    <option value="Pcs">Pcs</option>
                  </select>
                </div>

                {/* Row 5: Purchase Price & Selling Price */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Purchase Price (₹)</label>
                    <input
                      type="number"
                      {...register("purchasePrice", { required: "Required" })}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Selling Price (₹)</label>
                    <input
                      type="number"
                      {...register("sellingPrice", { required: "Required" })}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">GST Tax (%)</label>
                    <select
                      {...register("gst")}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    >
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                </div>

                {/* Row 6: Stock & Thresholds */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Current Stock</label>
                    <input
                      type="number"
                      step="any"
                      {...register("currentStock", { required: "Required" })}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Min Alert Stock</label>
                    <input
                      type="number"
                      step="any"
                      {...register("minStock", { required: "Required" })}
                      className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                    />
                  </div>
                </div>

                {/* Row 7: Supplier */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Supplier Partner</label>
                  <select
                    {...register("supplier")}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 focus:border-blue-500 rounded-xl text-xs outline-none transition-all dark:text-white"
                  >
                    <option value="Default Supplier">Default Supplier</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </fieldset>

              {/* Submit Buttons */}
              {modalMode !== 'View' && (
                <div className="pt-4 border-t border-slate-250/30 dark:border-slate-800 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] max-w-sm w-full p-6 text-center shadow-xl">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-650 dark:text-red-400 mx-auto mb-4">
              <FiAlertTriangle className="w-6 h-6 animate-bounce" />
            </div>
            <h4 className="text-base font-bold text-slate-850 dark:text-slate-100 mb-1">Delete Product Item?</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">This action cannot be undone. This product record will be removed from the catalog listing.</p>
            
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 transition-all cursor-pointer"
              >
                No, Cancel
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

export default Products;
