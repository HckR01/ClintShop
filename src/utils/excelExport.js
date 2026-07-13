import * as XLSX from 'xlsx';

// Auto column width calculation helper
const fitToColumn = (dataArray) => {
  if (dataArray.length === 0) return [];
  const keys = Object.keys(dataArray[0]);
  return keys.map(key => {
    let maxLength = key.toString().length;
    dataArray.forEach(row => {
      const val = row[key];
      if (val !== null && val !== undefined) {
        const len = val.toString().length;
        if (len > maxLength) maxLength = len;
      }
    });
    return { wch: Math.min(50, Math.max(maxLength + 3, 10)) }; // Padding of 3, min width 10, max 50
  });
};

export const exportProductsToExcel = (productsList) => {
  const wb = XLSX.utils.book_new();

  // Split into Category-wise lists
  const categories = ["Cement", "Steel Rod", "Fertilizer"];

  categories.forEach(cat => {
    const catProds = productsList.filter(p => p.category === cat);
    
    // Format dataset for spreadsheet display
    const formattedProds = catProds.map(p => ({
      "Product ID": p.id,
      "Product Name": p.name,
      "Brand": p.brand,
      "Manufacturer/Company": p.company,
      "Size Specification": p.size,
      "Unit": p.unit,
      "Purchase Price (INR)": p.purchasePrice,
      "Selling Price (INR)": p.sellingPrice,
      "GST Rate (%)": p.gst,
      "Current Stock": p.currentStock,
      "Min Stock Threshold": p.minStock,
      "Supplier Partner": p.supplier,
      "Barcode": p.barcode,
      "Date Added": p.dateAdded,
      "Status": p.status
    }));

    if (formattedProds.length > 0) {
      const ws = XLSX.utils.json_to_sheet(formattedProds);
      ws['!cols'] = fitToColumn(formattedProds);
      XLSX.utils.book_append_sheet(wb, ws, cat);
    }
  });

  // If no products, append empty default
  if (wb.SheetNames.length === 0) {
    const ws = XLSX.utils.json_to_sheet([{ "Alert": "No Product Records Available" }]);
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
  }

  XLSX.writeFile(wb, `ERP_Products_Catalog_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportSalesToExcel = (salesList) => {
  const wb = XLSX.utils.book_new();

  // Raw Sales Sheet
  const formattedSales = salesList.map(s => ({
    "Invoice Number": s.invoiceNumber,
    "Customer Name": s.customerName,
    "Customer Contact": s.customerPhone,
    "Subtotal Amount (INR)": s.subtotal,
    "Discount Applied (INR)": s.discount,
    "GST Tax (INR)": s.gst,
    "Grand Total (INR)": s.total,
    "Amount Paid (INR)": s.amountPaid ?? s.total,
    "Amount Due (INR)": s.amountDue ?? 0,
    "Payment Mode": s.paymentMethod,
    "Payment Status": s.paymentStatus,
    "Billing Date": s.date
  }));

  const ws = XLSX.utils.json_to_sheet(formattedSales);
  ws['!cols'] = fitToColumn(formattedSales);
  XLSX.utils.book_append_sheet(wb, ws, "Sales Summary");

  // Create detail breakdown sheets if any sales
  if (salesList.length > 0) {
    const formattedDetails = [];
    salesList.forEach(s => {
      s.products.forEach(item => {
        formattedDetails.push({
          "Invoice #": s.invoiceNumber,
          "Date": s.date,
          "Customer": s.customerName,
          "Product Name": item.name,
          "Category": item.category,
          "Qty Sold": item.quantity,
          "Unit": item.unit,
          "Unit Price (INR)": item.price,
          "Discount %": item.discountPercent,
          "GST %": item.gstRate,
          "Total Item Cost (INR)": item.total
        });
      });
    });

    const wsDetails = XLSX.utils.json_to_sheet(formattedDetails);
    wsDetails['!cols'] = fitToColumn(formattedDetails);
    XLSX.utils.book_append_sheet(wb, wsDetails, "Sales Items Detail");
  }

  XLSX.writeFile(wb, `ERP_Sales_Register_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// Generic Table Exporter
export const exportTableToExcel = (data, filename = 'ERP_Data_Export', sheetName = 'Records') => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = fitToColumn(data);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
};
