# Shop ERP Dashboard — Client Handoff Guide

A premium, modern **Soft UI Sales and Inventory Management Dashboard** designed for cement, steel rod, and fertilizer businesses.

---

## 🌟 Key Features

1. **Analytical Dashboard Home**
   - 10 core business KPI cards with animated count-up counters.
   - High-impact tabbed interactive charts (Daily/Monthly/Yearly sales, category share, income vs expenses, profit trend).
   - Category performance cards (Cement, Steel Rod, Fertilizer) with deep-dive detailed logs.

2. **Invoicing & Billing System**
   - Real-time cart billing forms with automatic rate fetching, custom discounts, and GST calculation.
   - Beautiful visual invoice templates with print styling and direct PDF download options.
   - Unified UPI QR code display on invoices.

3. **Restocking & Stock Management**
   - Low stock warning lists, manual stock adjustments (audits, damage write-offs), and warehouse yard transfers.
   - Unifies sales and purchases into a chronological stock movement log.

4. **Financial Reports & Audit Ledger**
   - Period presets (Daily, Weekly, Monthly, Yearly) and custom date range filters.
   - Custom reports for Sales, Purchases, Stock asset values, and Gross Profit.
   - **GST Report**: Details CGST/SGST collected (Output) vs paid (Input credit) for tax filing.
   - Every single data table has a professional **"Export to Excel"** button powered by SheetJS.

5. **Theme Toggle (Light & Dark)**
   - Smooth transition between a clean light Soft UI and a premium dark aesthetic.

6. **Database Backup & Restoration**
   - 100% serverless! Saves all records in local storage.
   - Backup the entire system (all products, clients, transaction histories) to a `.json` backup file.
   - Start fresh using the **"Reset Database to Zero"** button to purge demo data and prepare the catalog for real inventory entry.

---

## 🔐 Credentials

Use the following pre-configured credentials to access the ERP:

| Role | Username | Password | Access Privileges |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin` | Full read, write, update, and delete access. |
| **Staff Member** | `staff` | `staff` | Restricted access (cannot view purchases, profits, expenses, or delete products). |

---

## 🚀 Running the Application

### Method 1: Local Development
To run the project in development mode:
1. Ensure [Node.js](https://nodejs.org/) is installed.
2. In the project directory, install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the displayed local URL (typically `http://localhost:5173/`).

### Method 2: Serving Production Build
The project has been compiled into a production-optimized package in the `/dist` directory. To serve it locally:
1. Install a static file server:
   ```bash
   npm install -g serve
   ```
2. Run the server pointing to `/dist`:
   ```bash
   serve dist
   ```
3. Open `http://localhost:3000/`.

---

## 🌐 Free Deploying & Hosting Options

Since the application is serverless and persistency is handled entirely by client-side browser local storage, you can host it for free in under a minute:

### Netlify (Drag & Drop)
1. Go to [Netlify Drop](https://app.netlify.com/drop).
2. Drag and drop the compiled **`/dist`** folder from the project directory.
3. Your live, shareable URL is generated instantly!

### Vercel CLI
1. Install Vercel CLI: `npm install -g vercel`.
2. Run `vercel` in the project directory, select the `/dist` folder as build output, and deploy!
