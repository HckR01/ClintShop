import React, { createContext, useState, useEffect, useContext } from 'react';
import { loadAllMockData } from '../utils/dummyData';

const AppContext = createContext();

const DEFAULT_SETTINGS = {
  shopName: "Balaji Agro & Builders Cement",
  ownerName: "Vijay Patel",
  gstNumber: "27ABCDE1234F1Z9",
  address: "Plot 104, Grain Market, Phase 2, Pune, Maharashtra",
  phone: "+91 9876543210",
  email: "contact@balajierp.com",
  logo: null,
  theme: "light",
  currency: "INR", // INR (₹) or USD ($)
  monthlyTarget: 1500000 // 15 Lakhs sales target
};

export const AppProvider = ({ children }) => {
  // --- Auth State ---
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('shop_erp_user');
    return saved ? JSON.parse(saved) : null;
  });

  // --- ERP Core Data States ---
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // --- Notifications State ---
  const [notifications, setNotifications] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);

  // Trigger toast notification
  const triggerToast = (message, type = "success") => {
    setToastMessage({ message, type, id: Date.now() });
  };

  // --- Initialize / Load Data ---
  useEffect(() => {
    try {
      // Force migration to clear old dummy data once
      if (localStorage.getItem('shop_erp_cleared_dummy') !== 'true') {
        localStorage.removeItem('shop_erp_core_data');
        localStorage.setItem('shop_erp_cleared_dummy', 'true');
      }

      const storedData = localStorage.getItem('shop_erp_core_data');
      const storedSettings = localStorage.getItem('shop_erp_settings');

      if (storedSettings) {
        setSettings(JSON.parse(storedSettings));
      }

      if (storedData) {
        const parsed = JSON.parse(storedData);
        setProducts(parsed.products || []);
        setSales(parsed.sales || []);
        setPurchases(parsed.purchases || []);
        setExpenses(parsed.expenses || []);
        setCustomers(parsed.customers || []);
        setSuppliers(parsed.suppliers || []);
      } else {
        // Initialize as completely empty
        const initial = {
          products: [],
          sales: [],
          purchases: [],
          expenses: [],
          customers: [],
          suppliers: []
        };
        setProducts(initial.products);
        setSales(initial.sales);
        setPurchases(initial.purchases);
        setExpenses(initial.expenses);
        setCustomers(initial.customers);
        setSuppliers(initial.suppliers);
        
        // Save to localStorage immediately
        localStorage.setItem('shop_erp_core_data', JSON.stringify(initial));
      }
    } catch (e) {
      console.error("Error loading localStorage data", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // --- Persist Core Data changes ---
  const saveCoreData = (updatedData) => {
    localStorage.setItem('shop_erp_core_data', JSON.stringify({
      products: updatedData.products ?? products,
      sales: updatedData.sales ?? sales,
      purchases: updatedData.purchases ?? purchases,
      expenses: updatedData.expenses ?? expenses,
      customers: updatedData.customers ?? customers,
      suppliers: updatedData.suppliers ?? suppliers
    }));
  };

  // --- Theme Toggle Side-effect ---
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('shop_erp_settings', JSON.stringify(settings));
  }, [settings]);

  // --- Dynamic Notifications Calculation ---
  useEffect(() => {
    if (isLoading || products.length === 0) return;

    const list = [];
    
    // 1. Low Stock Alerts
    const lowStock = products.filter(p => p.currentStock <= p.minStock && p.currentStock > 0);
    if (lowStock.length > 0) {
      list.push({
        id: "low-stock",
        type: "warning",
        title: "Low Stock Alert",
        description: `${lowStock.length} items are running below minimum stock level.`,
        count: lowStock.length,
        items: lowStock.slice(0, 5).map(p => ({ name: p.name, stock: p.currentStock, unit: p.unit }))
      });
    }

    // 2. Out of Stock Alerts
    const outOfStock = products.filter(p => p.currentStock === 0);
    if (outOfStock.length > 0) {
      list.push({
        id: "out-of-stock",
        type: "danger",
        title: "Out of Stock Alert",
        description: `${outOfStock.length} products are currently out of stock.`,
        count: outOfStock.length,
        items: outOfStock.slice(0, 5).map(p => ({ name: p.name }))
      });
    }

    // 3. Pending Payments
    const pendingCustomers = customers.filter(c => c.pendingAmount > 10000);
    if (pendingCustomers.length > 0) {
      list.push({
        id: "pending-payments",
        type: "info",
        title: "Pending High Receivables",
        description: `${pendingCustomers.length} customers have balances above ₹10,000.`,
        count: pendingCustomers.length,
        items: pendingCustomers.slice(0, 5).map(c => ({ name: c.name, amount: c.pendingAmount }))
      });
    }

    // 4. Monthly Target Progress
    const thisMonth = new Date().toISOString().substring(0, 7); // "YYYY-MM"
    const monthlySalesTotal = sales
      .filter(s => s.date.startsWith(thisMonth))
      .reduce((sum, s) => sum + s.total, 0);
    const progressPct = Math.min(100, Math.round((monthlySalesTotal / settings.monthlyTarget) * 100));
    
    list.push({
      id: "monthly-target",
      type: "success",
      title: "Monthly Sales Target",
      description: `Target: ₹${(settings.monthlyTarget/100000).toFixed(1)} Lakhs. Progress: ${progressPct}% (₹${(monthlySalesTotal/100000).toFixed(1)}L)`,
      progress: progressPct
    });

    setNotifications(list);
  }, [products, customers, sales, settings.monthlyTarget, isLoading]);

  // --- Auth Actions ---
  const login = (username, password, role) => {
    const formattedUser = username.toLowerCase().trim();
    if ((formattedUser === "admin" && password === "admin" && role === "Admin") ||
        (formattedUser === "staff" && password === "staff" && role === "Staff")) {
      const loggedUser = { username: formattedUser, role };
      setUser(loggedUser);
      localStorage.setItem('shop_erp_user', JSON.stringify(loggedUser));
      triggerToast(`Welcome back, ${role === 'Admin' ? 'Administrator' : 'Staff Member'}!`, "success");
      return true;
    }
    triggerToast("Invalid credentials or role mismatch.", "error");
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('shop_erp_user');
    triggerToast("Logged out successfully.", "info");
  };

  // --- Settings Actions ---
  const updateSettings = (newSettings) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem('shop_erp_settings', JSON.stringify(updated));
    triggerToast("Settings updated successfully.", "success");
  };

  // --- Backup & Restore ---
  const backupData = () => {
    const exportObj = {
      products,
      sales,
      purchases,
      expenses,
      customers,
      suppliers,
      settings
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `shop_erp_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast("Backup JSON file generated.", "success");
  };

  const restoreData = (jsonData) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed.products && parsed.sales && parsed.customers) {
        setProducts(parsed.products);
        setSales(parsed.sales);
        setPurchases(parsed.purchases || []);
        setExpenses(parsed.expenses || []);
        setCustomers(parsed.customers);
        setSuppliers(parsed.suppliers || []);
        if (parsed.settings) setSettings(parsed.settings);
        
        // Save to localStorage
        localStorage.setItem('shop_erp_core_data', JSON.stringify({
          products: parsed.products,
          sales: parsed.sales,
          purchases: parsed.purchases || [],
          expenses: parsed.expenses || [],
          customers: parsed.customers,
          suppliers: parsed.suppliers || []
        }));
        
        if (parsed.settings) {
          localStorage.setItem('shop_erp_settings', JSON.stringify(parsed.settings));
        }

        triggerToast("Database restored successfully!", "success");
        return true;
      } else {
        triggerToast("Invalid backup format. Missing core datasets.", "error");
        return false;
      }
    } catch (e) {
      triggerToast("Failed to parse JSON file.", "error");
      return false;
    }
  };

  const resetDataToZero = () => {
    const resetProducts = products.map(p => ({
      ...p,
      currentStock: 0,
      status: "Inactive"
    }));
    const resetSales = [];
    const resetPurchases = [];
    const resetExpenses = [];
    const resetCustomers = customers.map(c => ({
      ...c,
      totalPurchase: 0,
      pendingAmount: 0,
      lastPurchaseDate: "-"
    }));
    const resetSuppliers = suppliers.map(s => ({
      ...s,
      totalPurchase: 0,
      balanceDue: 0
    }));

    setProducts(resetProducts);
    setSales(resetSales);
    setPurchases(resetPurchases);
    setExpenses(resetExpenses);
    setCustomers(resetCustomers);
    setSuppliers(resetSuppliers);

    localStorage.setItem('shop_erp_core_data', JSON.stringify({
      products: resetProducts,
      sales: resetSales,
      purchases: resetPurchases,
      expenses: resetExpenses,
      customers: resetCustomers,
      suppliers: resetSuppliers
    }));

    triggerToast("All metrics and stock counts reset to zero!", "warning");
  };

  // --- CRUD: Products ---
  const addProduct = (product) => {
    const newProd = {
      ...product,
      id: `PROD-${String(products.length + 1).padStart(3, '0')}`,
      dateAdded: new Date().toISOString().split('T')[0],
      status: product.currentStock > 0 ? "Active" : "Inactive"
    };
    const updated = [newProd, ...products];
    setProducts(updated);
    saveCoreData({ products: updated });
    triggerToast("Product added successfully.", "success");
  };

  const editProduct = (updatedProd) => {
    const updated = products.map(p => p.id === updatedProd.id ? {
      ...updatedProd,
      status: updatedProd.currentStock > 0 ? "Active" : "Inactive"
    } : p);
    setProducts(updated);
    saveCoreData({ products: updated });
    triggerToast("Product details updated.", "success");
  };

  const deleteProduct = (id) => {
    if (user?.role !== 'Admin') {
      triggerToast("Permission Denied: Staff cannot delete products.", "error");
      return;
    }
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    saveCoreData({ products: updated });
    triggerToast("Product removed successfully.", "success");
  };

  // --- CRUD: Sales ---
  const addSale = (sale) => {
    // Generate Invoice Number
    const lastInvoiceNum = sales.length > 0 ? parseInt(sales[0].invoiceNumber.split('-')[2]) : 100000;
    const invoiceNum = `INV-${new Date().getFullYear()}-${String(lastInvoiceNum + 1)}`;
    
    const newSale = {
      invoiceNumber: invoiceNum,
      customerName: sale.customerName,
      customerPhone: sale.customerPhone || "+91 9999999999",
      customerAddress: sale.customerAddress || "Walk-in Customer",
      products: sale.products, // [{productId, quantity, price, discountPercent, gstRate}]
      subtotal: Math.round(sale.subtotal),
      discount: Math.round(sale.discount),
      gst: Math.round(sale.gst),
      total: Math.round(sale.total),
      paymentMethod: sale.paymentMethod,
      paymentStatus: sale.paymentStatus,
      amountPaid: Math.round(sale.amountPaid ?? sale.total),
      amountDue: Math.round(sale.amountDue ?? 0),
      date: sale.date || new Date().toISOString().split('T')[0]
    };

    // Update Product Stock Levels & Supplier metrics if applicable
    const updatedProducts = products.map(p => {
      const saleItem = sale.products.find(item => item.productId === p.id);
      if (saleItem) {
        const remainingStock = Math.max(0, p.currentStock - parseFloat(saleItem.quantity));
        return {
          ...p,
          currentStock: p.category === "Steel Rod" ? parseFloat(remainingStock.toFixed(2)) : Math.round(remainingStock),
          status: remainingStock > 0 ? "Active" : "Inactive"
        };
      }
      return p;
    });

    // Update Customer Accounts
    const updatedCustomers = customers.map(c => {
      if (c.name === sale.customerName) {
        const extraPending = Math.round(sale.amountDue ?? 0);
        return {
          ...c,
          totalPurchase: c.totalPurchase + sale.total,
          pendingAmount: c.pendingAmount + extraPending,
          lastPurchaseDate: newSale.date
        };
      }
      return c;
    });

    const updatedSales = [newSale, ...sales];
    setSales(updatedSales);
    setProducts(updatedProducts);
    setCustomers(updatedCustomers);
    saveCoreData({ sales: updatedSales, products: updatedProducts, customers: updatedCustomers });
    triggerToast(`Invoice ${invoiceNum} generated!`, "success");
  };

  const deleteSale = (invoiceNumber) => {
    if (user?.role !== 'Admin') {
      triggerToast("Permission Denied: Staff cannot delete invoices.", "error");
      return;
    }
    const updated = sales.filter(s => s.invoiceNumber !== invoiceNumber);
    setSales(updated);
    saveCoreData({ sales: updated });
    triggerToast("Sale transaction deleted.", "success");
  };

  // --- CRUD: Purchases ---
  const addPurchase = (purchase) => {
    const id = `PUR-${String(purchases.length + 1).padStart(3, '0')}`;
    const newPur = {
      id,
      supplierName: purchase.supplierName,
      invoiceNumber: purchase.invoiceNumber,
      products: purchase.products, // [{productId, quantity, price, gstRate}]
      quantity: purchase.products.reduce((sum, item) => sum + parseFloat(item.quantity), 0),
      purchaseCost: Math.round(purchase.purchaseCost),
      transportCharge: Math.round(purchase.transportCharge || 0),
      gst: Math.round(purchase.gst),
      totalAmount: Math.round(purchase.totalAmount),
      purchaseDate: purchase.purchaseDate || new Date().toISOString().split('T')[0],
      status: purchase.status || "Received"
    };

    // Update stock levels
    const updatedProducts = products.map(p => {
      const purItem = purchase.products.find(item => item.productId === p.id);
      if (purItem && (purchase.status === "Received" || !purchase.status)) {
        const addedStock = p.currentStock + parseFloat(purItem.quantity);
        return {
          ...p,
          currentStock: p.category === "Steel Rod" ? parseFloat(addedStock.toFixed(2)) : Math.round(addedStock),
          status: "Active"
        };
      }
      return p;
    });

    // Update Supplier Balance
    const updatedSuppliers = suppliers.map(s => {
      if (s.name === purchase.supplierName) {
        const debt = purchase.status === "Received" ? 0 : Math.round(purchase.totalAmount * 0.5); // Mock credit logic
        return {
          ...s,
          totalPurchase: s.totalPurchase + purchase.totalAmount,
          balanceDue: s.balanceDue + debt
        };
      }
      return s;
    });

    const updatedPurchases = [newPur, ...purchases];
    setPurchases(updatedPurchases);
    setProducts(updatedProducts);
    setSuppliers(updatedSuppliers);
    saveCoreData({ purchases: updatedPurchases, products: updatedProducts, suppliers: updatedSuppliers });
    triggerToast(`Purchase ${purchase.invoiceNumber} logged.`, "success");
  };

  // --- CRUD: Expenses ---
  const addExpense = (expense) => {
    const newExp = {
      ...expense,
      id: `EXP-${String(expenses.length + 1).padStart(3, '0')}`,
      date: expense.date || new Date().toISOString().split('T')[0]
    };
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    saveCoreData({ expenses: updated });
    triggerToast("Expense logged successfully.", "success");
  };

  const editExpense = (updatedExp) => {
    const updated = expenses.map(e => e.id === updatedExp.id ? updatedExp : e);
    setExpenses(updated);
    saveCoreData({ expenses: updated });
    triggerToast("Expense record updated.", "success");
  };

  const deleteExpense = (id) => {
    if (user?.role !== 'Admin') {
      triggerToast("Permission Denied: Staff cannot delete expenses.", "error");
      return;
    }
    const updated = expenses.filter(e => e.id !== id);
    setExpenses(updated);
    saveCoreData({ expenses: updated });
    triggerToast("Expense record removed.", "success");
  };

  // --- CRUD: Customers ---
  const addCustomer = (cust) => {
    const newCust = {
      ...cust,
      id: `CUST-${String(customers.length + 1).padStart(3, '0')}`,
      totalPurchase: 0,
      pendingAmount: cust.pendingAmount ? Math.round(cust.pendingAmount) : 0,
      lastPurchaseDate: "-"
    };
    const updated = [...customers, newCust];
    setCustomers(updated);
    saveCoreData({ customers: updated });
    triggerToast("Customer registered.", "success");
  };

  const editCustomer = (updatedCust) => {
    const updated = customers.map(c => c.id === updatedCust.id ? updatedCust : c);
    setCustomers(updated);
    saveCoreData({ customers: updated });
    triggerToast("Customer information updated.", "success");
  };

  const deleteCustomer = (id) => {
    const updated = customers.filter(c => c.id !== id);
    setCustomers(updated);
    saveCoreData({ customers: updated });
    triggerToast("Customer record deleted.", "success");
  };

  const collectCustomerPayment = (id, amount) => {
    const collected = Math.round(Number(amount));
    const updated = customers.map(c => {
      if (c.id === id) {
        const remaining = Math.max(0, c.pendingAmount - collected);
        return {
          ...c,
          pendingAmount: remaining
        };
      }
      return c;
    });
    setCustomers(updated);
    saveCoreData({ customers: updated });
    triggerToast(`Recorded payment of ₹${collected.toLocaleString()} successfully.`, "success");
  };

  // --- CRUD: Suppliers ---
  const addSupplier = (supp) => {
    const newSupp = {
      ...supp,
      id: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
      totalPurchase: 0,
      balanceDue: supp.balanceDue ? Math.round(supp.balanceDue) : 0
    };
    const updated = [...suppliers, newSupp];
    setSuppliers(updated);
    saveCoreData({ suppliers: updated });
    triggerToast("Supplier registered.", "success");
  };

  const editSupplier = (updatedSupp) => {
    const updated = suppliers.map(s => s.id === updatedSupp.id ? updatedSupp : s);
    setSuppliers(updated);
    saveCoreData({ suppliers: updated });
    triggerToast("Supplier details updated.", "success");
  };

  const deleteSupplier = (id) => {
    const updated = suppliers.filter(s => s.id !== id);
    setSuppliers(updated);
    saveCoreData({ suppliers: updated });
    triggerToast("Supplier record deleted.", "success");
  };

  // --- Stock Adjustments ---
  const adjustStock = (productId, adjustmentQty, type, reason) => {
    const updatedProducts = products.map(p => {
      if (p.id === productId) {
        let newStock = p.currentStock;
        if (type === "Add") newStock += adjustmentQty;
        else if (type === "Subtract") newStock = Math.max(0, p.currentStock - adjustmentQty);
        
        return {
          ...p,
          currentStock: p.category === "Steel Rod" ? parseFloat(newStock.toFixed(2)) : Math.round(newStock),
          status: newStock > 0 ? "Active" : "Inactive"
        };
      }
      return p;
    });
    setProducts(updatedProducts);
    saveCoreData({ products: updatedProducts });
    triggerToast(`Adjusted stock of ${products.find(p => p.id === productId)?.name} due to ${reason}`, "success");
  };

  return (
    <AppContext.Provider value={{
      user,
      login,
      logout,
      
      products,
      addProduct,
      editProduct,
      deleteProduct,
      
      sales,
      addSale,
      deleteSale,
      
      purchases,
      addPurchase,
      
      expenses,
      addExpense,
      editExpense,
      deleteExpense,
      
      customers,
      addCustomer,
      editCustomer,
      deleteCustomer,
      collectCustomerPayment,
      
      suppliers,
      addSupplier,
      editSupplier,
      deleteSupplier,
      
      adjustStock,
      
      settings,
      updateSettings,
      backupData,
      restoreData,
      resetDataToZero,
      
      notifications,
      toastMessage,
      setToastMessage,
      triggerToast,
      
      isLoading
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
