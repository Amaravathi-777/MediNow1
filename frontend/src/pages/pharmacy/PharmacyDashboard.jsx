import Inventory from "./Inventory";
import { initialProducts } from "./Inventory";
import { useState, useEffect } from "react";
import POSSales from "./POSSales";
import OnlineOrders from "./OnlineOrders";
import PurchaseBills from "./PurchaseBills";
import Reports from "./Reports";

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Receipt,
  FileText,
  BarChart3,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle,
  Pill,
  IndianRupee,
  Users,
  CalendarDays,
  ArrowUpRight,
  LogOut
} from "lucide-react";

import "./PharmacyDashboard.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function PharmacyDashboard({ user, token, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState(initialProducts);

  const [pharmacySettings, setPharmacySettings] = useState({
  pharmacyName: "Demo Medicals",
  ownerName: "",
  email: "",
  phone: "",
  address: "Chintamani",
  openingTime: "09:00 AM",
  city: "",
state: "",
pincode: "",
location: {
  latitude: null,
  longitude: null
},
  closingTime: "09:00 PM",
  newOrders: true,
  lowStock: true,
  expiryAlerts: true,
});

const [settingsSaved, setSettingsSaved] = useState(false);
const [locationLoading, setLocationLoading] = useState(false);
const [locationError, setLocationError] = useState("");

const getCurrentLocation = () => {
  if (!navigator.geolocation) {
    setLocationError("Your browser does not support GPS location.");
    return;
  }

  setLocationLoading(true);
  setLocationError("");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      setPharmacySettings((previous) => ({
        ...previous,
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
      }));

      setLocationLoading(false);
    },
    (error) => {
      setLocationError(error.message || "Unable to get your location.");
      setLocationLoading(false);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  );
};

useEffect(() => {
  const loadSettings = async () => {
    // First, load details from the logged-in pharmacy account
    setPharmacySettings((previous) => ({
      ...previous,
      pharmacyName:
        user?.pharmacy?.pharmacyName || previous.pharmacyName,
      ownerName:
        user?.pharmacy?.ownerName ||
        user?.name ||
        previous.ownerName,
      email: user?.email || previous.email,
      phone: user?.mobile || previous.phone,
      address:
        user?.pharmacy?.address || previous.address,
    }));

    if (!token) return;

    try {
      const response = await fetch(
        "${API}/api/pharmacy/settings",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load pharmacy settings"
        );
      }

      // Update the form with saved MongoDB details
      setPharmacySettings((previous) => ({
        ...previous,
        ...data.settings,
      }));

    } catch (error) {
      console.error("Pharmacy settings loading error:", error);
    }
  };

  loadSettings();
}, [token, user]);




const handleSaveSettings = async (e) => {
  e.preventDefault();
  setSettingsSaved(false);

  try {
    const response = await fetch(
      "${API}/api/pharmacy/settings",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pharmacyName: pharmacySettings.pharmacyName,
          ownerName: pharmacySettings.ownerName,
          phone: pharmacySettings.phone,
          address: pharmacySettings.address,
          openingTime: pharmacySettings.openingTime,
          closingTime: pharmacySettings.closingTime,
          newOrders: pharmacySettings.newOrders,
          lowStock: pharmacySettings.lowStock,
          expiryAlerts: pharmacySettings.expiryAlerts,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to save settings.");
    }

    setSettingsSaved(true);
    alert("Pharmacy settings saved successfully!");
  } catch (error) {
    console.error("Settings save error:", error);
    alert(error.message || "Unable to save settings.");
  }
};

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Inventory", icon: Package },
    { name: "Online Orders", icon: ShoppingCart },
    { name: "POS Sales", icon: Receipt },
    { name: "Purchase Bills", icon: FileText },
    { name: "Reports", icon: BarChart3 },
    { name: "Settings", icon: Settings }
  ];

  const stats = [
    {
      title: "Total Medicines",
      value: "1,248",
      change: "+12 this month",
      icon: Pill,
      color: "green"
    },
    {
      title: "Today's Sales",
      value: "₹18,450",
      change: "+8.5% from yesterday",
      icon: IndianRupee,
      color: "blue"
    },
    {
      title: "Pending Orders",
      value: "24",
      change: "Needs attention",
      icon: ShoppingCart,
      color: "orange"
    },
    {
      title: "Low Stock Items",
      value: "16",
      change: "Restock required",
      icon: AlertTriangle,
      color: "red"
    }
  ];

  const orders = [
    {
      id: "MN1001",
      customer: "Rahul Kumar",
      medicine: "Paracetamol 500mg",
      amount: "₹250",
      status: "Processing"
    },
    {
      id: "MN1002",
      customer: "Priya Sharma",
      medicine: "Vitamin C Tablets",
      amount: "₹180",
      status: "Pending"
    },
    {
      id: "MN1003",
      customer: "Arun Kumar",
      medicine: "Cetirizine 10mg",
      amount: "₹120",
      status: "Completed"
    },
    {
      id: "MN1004",
      customer: "Sneha R",
      medicine: "Azithromycin 500mg",
      amount: "₹320",
      status: "Processing"
    }
  ];

  const stockItems = [
    {
      name: "Paracetamol 500mg",
      category: "Pain Relief",
      stock: 12,
      status: "Low Stock"
    },
    {
      name: "Vitamin C Tablets",
      category: "Supplements",
      stock: 85,
      status: "Available"
    },
    {
      name: "Cetirizine 10mg",
      category: "Allergy",
      stock: 8,
      status: "Low Stock"
    },
    {
      name: "ORS Sachets",
      category: "Healthcare",
      stock: 120,
      status: "Available"
    }
  ];

  const weeklySales = [
    { day: "Mon", height: 45, amount: "₹8,500" },
    { day: "Tue", height: 65, amount: "₹12,000" },
    { day: "Wed", height: 50, amount: "₹9,500" },
    { day: "Thu", height: 80, amount: "₹15,000" },
    { day: "Fri", height: 60, amount: "₹11,000" },
    { day: "Sat", height: 95, amount: "₹18,000" },
    { day: "Sun", height: 72, amount: "₹14,000" }
  ];

  const handleMenuClick = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  return (
    <div className="pharmacy-layout">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`pharmacy-sidebar ${sidebarOpen ? "open" : ""}`}>

        <div className="pharmacy-brand">
          <div className="brand-icon">
            <Pill size={23} />
          </div>
          <div>
            <h2>MediNow</h2>
            <span>Pharmacy Portal</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <nav className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`menu-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => handleMenuClick(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="pharmacy-profile">
            <div className="profile-avatar">SM</div>
            <div>
              <h4>Demo medicals</h4>
              <p>Chintamani</p>
            </div>
          </div>

          <button className="menu-item">
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="pharmacy-main">

        {/* Header */}
        <header className="pharmacy-header">
          <div className="header-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div>
              <h2>{activePage}</h2>
              <p>Welcome back, DEMO Medicals!</p>
            </div>
          </div>

          <div className="header-actions">
            <div className="header-search">
              <Search size={18} />
              <input placeholder="Search here..." />
            </div>

            <button className="notification-btn" aria-label="Notifications">
              <Bell size={20} />
              <span></span>
            </button>

            <div className="header-user">
              <div className="profile-avatar">SM</div>
            </div>
          </div>
        </header>

        <div className="dashboard-content">

          {activePage === "Dashboard" ? (
                // Keep your existing Dashboard JSX here
            <>
              {/* Heading */}
              <div className="page-heading">
                <div>
                  <h1>Dashboard Overview</h1>
                  <p>Here's what's happening with your pharmacy today.</p>
                </div>

                <div className="date-label">
                  <CalendarDays size={17} />
                  <span>{new Date().toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                  })}</span>
                </div>
              </div>

              {/* Statistics */}
              <div className="stats-grid">
                {stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <div className="stat-card" key={stat.title}>
                      <div className="stat-top">
                        <div className={`stat-icon ${stat.color}`}>
                          <Icon size={22} />
                        </div>
                      </div>

                      <p>{stat.title}</p>
                      <h2>{stat.value}</h2>

                      <div className="stat-change">
                        {stat.color === "green" || stat.color === "blue" ? (
                          <TrendingUp size={15} />
                        ) : (
                          <AlertTriangle size={15} />
                        )}
                        <span>{stat.change}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts and Expiry */}
              <div className="dashboard-grid">

                <section className="panel sales-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Weekly Sales Overview</h3>
                      <p>Your sales performance this week</p>
                    </div>
                    <span className="trend-label">
                      <TrendingUp size={15} /> +12.8%
                    </span>
                  </div>

                  <div className="sales-chart">
                    {weeklySales.map((item) => (
                      <div className="chart-column" key={item.day}>
                        <span className="chart-caption">{item.amount}</span>
                        <div
                          className="chart-bar"
                          style={{ height: `${item.height}%` }}
                          title={item.amount}
                        />
                        <span>{item.day}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel expiry-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Expiry Alerts</h3>
                      <p>Medicines nearing expiry</p>
                    </div>
                    <AlertTriangle size={21} color="#e58b35" />
                  </div>

                  <div className="expiry-alert">
                    <div className="expiry-symbol red-symbol">
                      <AlertTriangle size={19} />
                    </div>
                    <div>
                      <h4>Amoxicillin 500mg</h4>
                      <p>Expires in 7 days</p>
                    </div>
                    <span className="view-details">7d</span>
                  </div>

                  <div className="expiry-alert">
                    <div className="expiry-symbol">
                      <Clock size={19} />
                    </div>
                    <div>
                      <h4>Vitamin D3</h4>
                      <p>Expires in 15 days</p>
                    </div>
                    <span className="view-details">15d</span>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => handleMenuClick("Inventory")}
                  >
                    View all expiry items <ArrowUpRight size={16} />
                  </button>
                </section>

              </div>

              {/* Recent Orders */}
              <section className="panel orders-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Online Orders</h3>
                    <p>Latest orders from your customers</p>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => handleMenuClick("Online Orders")}
                  >
                    View all <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Medicine</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>{order.id}</td>
                          <td>{order.customer}</td>
                          <td>{order.medicine}</td>
                          <td>{order.amount}</td>
                          <td>
                            <span
                              className={`status-badge ${
                                order.status.toLowerCase()
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Stock Overview */}
              <section className="panel stock-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Inventory Stock Overview</h3>
                    <p>Current medicine stock availability</p>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => handleMenuClick("Inventory")}
                  >
                    Manage inventory <ArrowUpRight size={16} />
                  </button>
                </div>

                {stockItems.map((item) => (
                  <div className="stock-item" key={item.name}>
                    <div className="stock-details">
                      <h4>{item.name}</h4>
                      <p>{item.category}</p>
                    </div>

                    <div className="stock-quantity">
                      <strong>{item.stock} units</strong>
                      <span
                        className={
                          item.stock <= 20 ? "stock-low" : "stock-normal"
                        }
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </section>

            </>
      
) : activePage === "Inventory" ? (
  <Inventory
    products={products}
    setProducts={setProducts}
  />
) : activePage === "POS Sales" ? (
  <POSSales
    products={products}
    setProducts={setProducts}
  />
) : activePage === "Online Orders" ? (
  <OnlineOrders />
) : activePage === "Purchase Bills" ? (
  <PurchaseBills
    products={products}
    setProducts={setProducts}
  />
) : activePage === "Reports" ? (
  <Reports />
) : activePage === "Settings" ? (
  <section className="settings-page">
    <div className="page-heading">
      <div>
        <h1>Pharmacy Settings</h1>
        <p>Manage your pharmacy information and preferences.</p>
      </div>
    </div>

    <form
  className="settings-form"
  onSubmit={handleSaveSettings}
>
      <div className="panel">
        <h3>Pharmacy Profile</h3>

        <label>Pharmacy Name</label>
        <input
          value={pharmacySettings.pharmacyName}
          onChange={(e) => {
            setPharmacySettings({
              ...pharmacySettings,
              pharmacyName: e.target.value,
            });
            setSettingsSaved(false);
          }}
        />

        <label>Owner Name</label>
        <input
          value={pharmacySettings.ownerName}
          onChange={(e) => {
            setPharmacySettings({
              ...pharmacySettings,
              ownerName: e.target.value,
            });
            setSettingsSaved(false);
          }}
        />

        <label>Email</label>
        <input
          type="email"
          value={pharmacySettings.email}
          onChange={(e) => {
            setPharmacySettings({
              ...pharmacySettings,
              email: e.target.value,
            });
            setSettingsSaved(false);
          }}
        />

        <label>Phone Number</label>
        <input
          value={pharmacySettings.phone}
          onChange={(e) => {
            setPharmacySettings({
              ...pharmacySettings,
              phone: e.target.value,
            });
            setSettingsSaved(false);
          }}
        />

        <label>Address</label>
        <textarea
          value={pharmacySettings.address}
          onChange={(e) => {
            setPharmacySettings({
              ...pharmacySettings,
              address: e.target.value,
            });
            setSettingsSaved(false);
          }}
        />
      </div>

      <div className="panel">
        <h3>Business Hours</h3>

        <input
  type="text"
  placeholder="09:00 AM"
  value={pharmacySettings.openingTime}
  onChange={e =>
    setPharmacySettings(prev => ({
      ...prev,
      openingTime: e.target.value
    }))
  }
/>

       <input
  type="text"
  placeholder="09:00 PM"
  value={pharmacySettings.closingTime}
  onChange={e =>
    setPharmacySettings(prev => ({
      ...prev,
      closingTime: e.target.value
    }))
  }
/>
      </div>

      <div className="panel">
        <h3>Notifications</h3>

        {[
          ["newOrders", "New order notifications"],
          ["lowStock", "Low stock alerts"],
          ["expiryAlerts", "Medicine expiry alerts"],
        ].map(([key, label]) => (
          <label className="settings-toggle" key={key}>
            <span>{label}</span>
            <input
              type="checkbox"
              checked={pharmacySettings[key]}
              onChange={(e) => {
                setPharmacySettings({
                  ...pharmacySettings,
                  [key]: e.target.checked,
                });
                setSettingsSaved(false);
              }}
            />
          </label>
        ))}
      </div>

      <button type="submit" className="settings-save">
        Save Settings
      </button>

      {settingsSaved && (
        <p className="settings-success">
          Settings saved for this session!
        </p>
      )}
    </form>
  </section>
) : (
  <section className="module-placeholder">
    <div className="placeholder-icon">
      {activePage === "Online Orders" && <ShoppingCart size={35} />}
      {activePage === "POS Sales" && <Receipt size={35} />}
      {activePage === "Purchase Bills" && <FileText size={35} />}
      {activePage === "Reports" && <BarChart3 size={35} />}
      {activePage === "Settings" && <Settings size={35} />}
    </div>

    <h2>{activePage}</h2>
    <p>
      The {activePage} module will be developed in the next phase.
    </p>
    <p className="placeholder-note">
      This section is currently a demonstration placeholder.
    </p>
  </section>
)}

          <footer className="dashboard-footer">
            <p>© 2026 MediNow Pharmacy Portal. All rights reserved.</p>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default PharmacyDashboard;
