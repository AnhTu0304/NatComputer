# Admin Dashboard Redesign Specification
**Date**: 2026-09-27
**Target Application**: NAT Computer - Modern PC & Components E-Commerce Platform
**Scope**: Full Redesign of the Store Administration Dashboard (`/admin`)

---

## 1. Overview & Business Objectives

The NAT Computer Admin Dashboard is a production-ready management hub designed for store administrators, warehouse operators, and sales staff. It focuses on high-efficiency operations for PC builds, hardware components, gaming gear, inventory levels, order fulfillment, warranty tracking, and business analytics.

### Visual Language & Design System
* **Style**: SaaS Tech Minimalist
* **Palette**: 
  * Clean white & light neutral backgrounds (`#f8fafc` / `#ffffff`)
  * Crisp borders (`1px solid #e2e8f0` / dark: `#334155`)
  * Accent: Professional Electric Indigo / Deep Blue (`#4f46e5` - `#2563eb`)
  * Semantic Indicators:
    * Green (`#10b981`): In Stock, Paid, Completed, Positive Trend
    * Amber (`#f59e0b`): Low Stock, Pending, Processing
    * Red (`#ef4444`): Out of Stock, Cancelled, Negative Trend
    * Sky Blue (`#0284c7`): Backorder, Shipped
* **Typography & Density**: Clean sans-serif hierarchy, compact padding (comfortable data density without clutter).
* **Responsive**: Desktop-first layout with smooth collapsible sidebar for tablet and drawer navigation for mobile.

---

## 2. Layout & Information Architecture

### A. Sidebar Navigation
* **Core**:
  * `dashboard`: Business Overview (Homepage)
  * `orders`: Order Management & Realtime Pipeline
* **Catalog & Builds**:
  * `products`: Products Catalog (All Products, Add Product, Categories, Brands)
  * `pc-builds`: Pre-configured PC Systems (Gaming, AI, Office, Workstation)
  * `inventory`: Warehouse & Stock Tracking (Stock Overview, Low Stock Alerts, Adjustments)
* **Relations & Marketing**:
  * `customers`: Customer Profiles & Order History
  * `reviews`: Product Reviews & Ratings Management
  * `promotions`: Discount Codes & Vouchers
  * `warranties`: Warranty Claims & Returns Management
* **Insights & Administration**:
  * `reports`: Sales Analytics, Performance Trends
  * `notifications`: Realtime System Alerts & Order Notifications
  * `admin-management`: Staff Roles & Access Permissions
  * `settings`: Payment / VietQR Bank Settings & Store Configuration

### B. Top Header
* **Global Search**: Instant search for Products, SKU, Order IDs, and Customers.
* **Date Range Selector**: Filter analytics by Today, 7 Days, 30 Days, This Month, Custom.
* **Realtime Order Chime Simulation**: Sound effect and test order simulator for staff training.
* **Notifications Bell**: Dropdown with unread alerts count and quick-read actions.
* **Admin Profile**: Avatar, name, role badge, status.
* **Quick Action**: Primary CTA button for fast product addition or stock update.

### C. Dashboard Homepage (Business Overview)
1. **6 KPI Metric Cards**:
   * Total Revenue: Formatted currency, percentage change vs previous period, trend indicator.
   * Total Orders: Count of processed orders and status breakdown.
   * Total Customers: Registered user count and growth rate.
   * Average Order Value (AOV): Mean order spending.
   * Products Sold: Total units shipped.
   * Low Stock Products: Urgent inventory warning count.
2. **Main Analytics Section**:
   * **Revenue & Orders Interactive Chart**: Switchable between Revenue (VND) and Orders (Count), timeframe selectors (Daily, Weekly, Monthly), SVG area/line chart.
   * **Sales By Category**: Share of sales across PC Gaming, VGA/GPU, CPU/Motherboard, Monitors, Peripherals, Accessories.
3. **Actionable Operations Widgets**:
   * **Recent Orders Table**: ID, Customer, Date/Time, Items count, Total, Payment status, Order status, Quick actions (Approve payment, View invoice).
   * **Low Stock PC Hardware Widget**: SKU, Item Name, Current Stock, Min Threshold, Status (`Low Stock`, `Out of Stock`, `Backorder`), Quick Restock CTA.
4. **Product & Store Activity**:
   * **Top-Selling Products Table**: Image, Name, SKU, Category, Units Sold, Revenue, Stock, Status.
   * **Store Activity Feed**: Realtime log of orders placed, inventory modified, user registrations.

---

## 3. Component Architecture & File Organization

To prevent bloated monolithic files and ensure high maintainability, components are structured modularly:

```
frontend/src/
  pages/
    AdminPage.jsx                      # Main orchestrator & routing coordinator
    AdminPage.test.js                  # Integration tests
  components/
    admin/
      AdminSidebar.jsx                 # Sidebar navigation with collapsible submenus & badges
      AdminHeader.jsx                  # Topbar with search, date selector, alerts, profile
      DashboardHome.jsx                # Homepage: 6 KPI cards, charts, recent tables, low stock widget
      KpiCard.jsx                      # Reusable KPI card with trend & sparkline
      RevenueChart.jsx                 # Interactive SVG revenue/orders trend chart
      CategorySalesChart.jsx           # Category breakdown visualizer
      RecentOrdersTable.jsx            # Recent orders with inline action buttons
      LowStockWidget.jsx               # PC hardware inventory attention list
      TopProductsTable.jsx             # Best selling components & builds
      InventoryView.jsx                # Dedicated stock overview & adjustments view
      PcBuildsView.jsx                 # Pre-built PC configuration manager
      WarrantyReturnsView.jsx          # RMA, warranty registration, returns tracking
      ReportsView.jsx                  # Analytics, revenue reports & export view
      AdminManagementView.jsx          # Administrator accounts & role permissions
```

---

## 4. Testing & Verification Plan

* Run `npm test -- --watchAll=false src/pages/AdminPage.test.js` to ensure zero regressions.
* Test active tab switching for all modules: Dashboard, Orders, Products, PC Builds, Inventory, Customers, Reviews, Promotions, Warranties, Reports, Notifications, Admins, Settings.
* Test realtime alerts chime and VietQR payment confirmation integration.
* Test responsiveness across 1440px desktop, 1024px tablet, and 375px mobile viewports.
