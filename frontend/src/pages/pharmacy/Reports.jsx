
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Download,
  IndianRupee,
  Package,
  Printer,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import "./Reports.css";

// Clearly labelled demonstration data.
// Replace with real API data when the reports backend is available.
const TODAY = "2026-12-25";

const SAMPLE_SALES = [
  { id: "S001", date: "2026-12-25", medicine: "Paracetamol 500mg", quantity: 10, amount: 180, cost: 120 },
  { id: "S002", date: "2026-12-25", medicine: "Cetirizine 10mg", quantity: 5, amount: 100, cost: 65 },
  { id: "S003", date: "2026-12-24", medicine: "Vitamin C Tablets", quantity: 8, amount: 240, cost: 160 },
  { id: "S004", date: "2026-12-23", medicine: "Amoxicillin 500mg", quantity: 4, amount: 240, cost: 180 },
  { id: "S005", date: "2026-12-22", medicine: "Cough Syrup", quantity: 3, amount: 210, cost: 150 },
  { id: "S006", date: "2026-12-21", medicine: "Cotton Roll", quantity: 6, amount: 210, cost: 120 },
];

const SAMPLE_PURCHASES = [
  { id: "P001", date: "2026-12-25", supplier: "ABC Pharma", items: 5, amount: 2500, status: "Confirmed" },
  { id: "P002", date: "2026-12-23", supplier: "HealthCare Distributors", items: 8, amount: 4200, status: "Confirmed" },
  { id: "P003", date: "2026-12-20", supplier: "MediSupply", items: 4, amount: 1800, status: "Pending" },
];

const SAMPLE_STOCK = [
  { id: 1, name: "Paracetamol 500mg", category: "Medicines", batch: "PCM24001", quantity: 120, minStock: 20, purchasePrice: 12, sellingPrice: 18 },
  { id: 2, name: "Amoxicillin 500mg", category: "Medicines", batch: "AMX24002", quantity: 12, minStock: 20, purchasePrice: 45, sellingPrice: 60 },
  { id: 3, name: "Cetirizine 10mg", category: "Medicines", batch: "CET24003", quantity: 0, minStock: 10, purchasePrice: 8, sellingPrice: 12 },
  { id: 4, name: "Cotton Roll", category: "First Aid", batch: "COT24004", quantity: 40, minStock: 10, purchasePrice: 20, sellingPrice: 35 },
];

const SAMPLE_EXPIRY = [
  { id: 1, name: "Paracetamol 500mg", batch: "PCM24001", expiryDate: "2027-07-31", quantity: 120 },
  { id: 2, name: "Amoxicillin 500mg", batch: "AMX24002", expiryDate: "2027-01-10", quantity: 12 },
  { id: 3, name: "Vitamin C Tablets", batch: "VIT24003", expiryDate: "2026-12-10", quantity: 8 },
];

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN")
    : "—";

const getExpiryDays = (date) => {
  if (!date) return Infinity;

  const today = new Date(`${TODAY}T00:00:00`);
  const expiry = new Date(`${date}T00:00:00`);

  return Math.ceil((expiry - today) / 86400000);
};

function InventoryStatus({ item }) {
  if (item.quantity <= 0) {
    return <span className="reports-status urgent">Out of Stock</span>;
  }

  if (item.quantity <= item.minStock) {
    return <span className="reports-status warning">Low Stock</span>;
  }

  return <span className="reports-status available">Available</span>;
}

function ExpiryStatus({ date }) {
  const days = getExpiryDays(date);

  if (days < 0) {
    return <span className="reports-status expired">Expired</span>;
  }

  if (days <= 30) {
    return <span className="reports-status urgent">Within 30 Days</span>;
  }

  if (days <= 60) {
    return <span className="reports-status warning">Within 60 Days</span>;
  }

  if (days <= 90) {
    return <span className="reports-status soon">Within 90 Days</span>;
  }

  return <span className="reports-status available">Safe</span>;
}

function Reports() {
  const [activeTab, setActiveTab] = useState("Sales");
  const [period, setPeriod] = useState("Daily");
  const [startDate, setStartDate] = useState("2026-12-19");
  const [endDate, setEndDate] = useState(TODAY);

  const filteredSales = useMemo(
    () =>
      SAMPLE_SALES.filter(
        (item) => item.date >= startDate && item.date <= endDate
      ),
    [startDate, endDate]
  );

  const filteredPurchases = useMemo(
    () =>
      SAMPLE_PURCHASES.filter(
        (item) => item.date >= startDate && item.date <= endDate
      ),
    [startDate, endDate]
  );

  const totalSales = filteredSales.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalCost = filteredSales.reduce(
    (sum, item) => sum + item.cost,
    0
  );

  const totalPurchases = filteredPurchases.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const stockUnits = SAMPLE_STOCK.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const stockValue = SAMPLE_STOCK.reduce(
    (sum, item) => sum + item.quantity * item.purchasePrice,
    0
  );

  const lowStockCount = SAMPLE_STOCK.filter(
    (item) => item.quantity > 0 && item.quantity <= item.minStock
  ).length;

  const outOfStockCount = SAMPLE_STOCK.filter(
    (item) => item.quantity <= 0
  ).length;

  const expiredCount = SAMPLE_EXPIRY.filter(
    (item) => getExpiryDays(item.expiryDate) < 0
  ).length;

  const nearExpiryCount = SAMPLE_EXPIRY.filter((item) => {
    const days = getExpiryDays(item.expiryDate);
    return days >= 0 && days <= 90;
  }).length;

  const totalQuantity = SAMPLE_STOCK.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const summaryCards = [
    {
      title: "Total Sales",
      value: money(totalSales),
      note: "Selected date range",
      icon: IndianRupee,
      color: "green",
    },
    {
      title: "Total Purchases",
      value: money(totalPurchases),
      note: "Selected date range",
      icon: ShoppingBag,
      color: "blue",
    },
    {
      title: "Gross Profit",
      value: money(totalSales - totalCost),
      note: "Sales minus recorded cost",
      icon: TrendingUp,
      color: "purple",
    },
    {
      title: "Stock Valuation",
      value: money(stockValue),
      note: "Available quantity × purchase price",
      icon: Package,
      color: "orange",
    },
  ];

  const getCurrentRows = () => {
    if (activeTab === "Sales") return filteredSales;
    if (activeTab === "Purchases") return filteredPurchases;
    if (activeTab === "Stock") return SAMPLE_STOCK;
    return SAMPLE_EXPIRY;
  };

  const exportCSV = () => {
    const rows = getCurrentRows();

    if (!rows.length) {
      alert("No records available to export.");
      return;
    }

    const headers = Object.keys(rows[0]);

    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        headers
          .map((header) => {
            const value = String(row[header] ?? "");
            return `"${value.replaceAll('"', '""')}"`;
          })
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `MediNow-${activeTab.toLowerCase()}-report.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    window.print();
  };

  const renderSales = () => (
    <>
      <div className="reports-period-control">
        <span>Sales period:</span>

        {["Daily", "Weekly", "Monthly"].map((item) => (
          <button
            key={item}
            className={period === item ? "selected" : ""}
            onClick={() => setPeriod(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="reports-table-wrap">
        <table className="reports-table">
          <thead>
            <tr>
              <th>Sale ID</th>
              <th>Date</th>
              <th>Medicine</th>
              <th>Quantity</th>
              <th>Sales Amount</th>
              <th>Cost</th>
              <th>Profit</th>
            </tr>
          </thead>

          <tbody>
            {filteredSales.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{formatDate(item.date)}</td>
                <td>{item.medicine}</td>
                <td>{item.quantity}</td>
                <td>{money(item.amount)}</td>
                <td>{money(item.cost)}</td>
                <td className="reports-profit">
                  {money(item.amount - item.cost)}
                </td>
              </tr>
            ))}

            {filteredSales.length === 0 && (
              <tr>
                <td colSpan="7" className="reports-empty">
                  No sales found for this date range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderPurchases = () => (
    <div className="reports-table-wrap">
      <table className="reports-table">
        <thead>
          <tr>
            <th>Bill ID</th>
            <th>Date</th>
            <th>Supplier</th>
            <th>Items</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {filteredPurchases.map((item) => (
            <tr key={item.id}>
              <td>{item.id}</td>
              <td>{formatDate(item.date)}</td>
              <td>{item.supplier}</td>
              <td>{item.items}</td>
              <td>{money(item.amount)}</td>
              <td>
                <span
                  className={`reports-status ${
                    item.status === "Confirmed"
                      ? "available"
                      : "warning"
                  }`}
                >
                  {item.status}
                </span>
              </td>
            </tr>
          ))}

          {filteredPurchases.length === 0 && (
            <tr>
              <td colSpan="6" className="reports-empty">
                No purchase records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderStock = () => (
    <div className="reports-table-wrap">
      <table className="reports-table">
        <thead>
          <tr>
            <th>Medicine</th>
            <th>Category</th>
            <th>Batch</th>
            <th>Quantity</th>
            <th>Minimum Stock</th>
            <th>Purchase Price</th>
            <th>Stock Value</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {SAMPLE_STOCK.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.category}</td>
              <td>{item.batch}</td>
              <td>{item.quantity}</td>
              <td>{item.minStock}</td>
              <td>{money(item.purchasePrice)}</td>
              <td>{money(item.quantity * item.purchasePrice)}</td>
              <td>
                <InventoryStatus item={item} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderExpiry = () => (
    <div className="reports-table-wrap">
      <table className="reports-table">
        <thead>
          <tr>
            <th>Medicine</th>
            <th>Batch Number</th>
            <th>Expiry Date</th>
            <th>Remaining Days</th>
            <th>Quantity</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {SAMPLE_EXPIRY.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.batch}</td>
              <td>{formatDate(item.expiryDate)}</td>
              <td>
                {getExpiryDays(item.expiryDate) < 0
                  ? "Expired"
                  : getExpiryDays(item.expiryDate)}
              </td>
              <td>{item.quantity}</td>
              <td>
                <ExpiryStatus date={item.expiryDate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Monitor pharmacy sales, purchases, stock and expiry.</p>
        </div>

        <span className="reports-demo-badge">SAMPLE DATA</span>
      </div>

      <div className="reports-demo-notice">
        <AlertTriangle size={18} />
        <span>
          These are demonstration records only. They are not connected to
          your live pharmacy database.
        </span>
      </div>

      <div className="reports-filter-bar">
        <label className="reports-date-field">
          <span>From date</span>
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>

        <label className="reports-date-field">
          <span>To date</span>
          <input
            type="date"
            value={endDate}
            min={startDate}
            max={TODAY}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>

        <div className="reports-filter-actions">
          <button className="reports-secondary-btn" onClick={exportCSV}>
            <Download size={16} />
            Export CSV
          </button>

          <button className="reports-primary-btn" onClick={printReport}>
            <Printer size={16} />
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="reports-summary-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="reports-summary-card" key={card.title}>
              <div className={`reports-summary-icon ${card.color}`}>
                <Icon size={21} />
              </div>

              <p>{card.title}</p>
              <h2>{card.value}</h2>
              <span>{card.note}</span>
            </div>
          );
        })}
      </div>

      <div className="reports-tabs">
        {[
          { name: "Sales", icon: BarChart3 },
          { name: "Purchases", icon: ShoppingBag },
          { name: "Stock", icon: Package },
          { name: "Expiry", icon: CalendarDays },
        ].map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.name}
              className={activeTab === tab.name ? "active" : ""}
              onClick={() => setActiveTab(tab.name)}
            >
              <Icon size={16} />
              {tab.name}
            </button>
          );
        })}
      </div>

      <section className="reports-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>{activeTab} Report</h3>
            <p>
              {activeTab === "Sales"
                ? `${period} sales records`
                : `Pharmacy ${activeTab.toLowerCase()} overview`}
            </p>
          </div>
        </div>

        {activeTab === "Sales" && renderSales()}
        {activeTab === "Purchases" && renderPurchases()}
        {activeTab === "Stock" && renderStock()}
        {activeTab === "Expiry" && renderExpiry()}

        <div className="reports-footnote">
          <span>
            <strong>Total stock units:</strong> {totalQuantity}
          </span>
          <span>
            <strong>Low stock:</strong> {lowStockCount}
          </span>
          <span>
            <strong>Out of stock:</strong> {outOfStockCount}
          </span>
          <span>
            <strong>Expired batches:</strong> {expiredCount}
          </span>
          <span>
            <strong>Near expiry (90 days):</strong> {nearExpiryCount}
          </span>
        </div>
      </section>

      <div className="reports-footer-note">
        <Package size={15} />
        Reports are based on the sample records shown above.
      </div>
    </div>
  );
}

export default Reports;
