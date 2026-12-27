
import { useState, useEffect } from "react";
import PharmacyDashboard from "./pages/pharmacy/PharmacyDashboard";
import {
  Search, ShoppingCart, MapPin, UserRound, Menu, ArrowRight,
  ShieldCheck, Truck, Clock, Pill, HeartPulse, Baby,
  Stethoscope, Plus, CheckCircle
} from "lucide-react";
import "./App.css";
import { Eye, EyeOff } from "lucide-react";

const categories = [
  { name: "All", icon: Pill },
  { name: "Healthcare", icon: HeartPulse },
  { name: "Personal Care", icon: ShieldCheck },
  { name: "Baby Care", icon: Baby },
  { name: "Wellness", icon: Stethoscope }
];

const medicines = [
  { id: 1, name: "Paracetamol", description: "500 mg · Sample listing", price: 25, category: "Healthcare", icon: "💊", stock: "Available" },
  { id: 2, name: "Vitamin C", description: "Supplement · Sample listing", price: 120, category: "Wellness", icon: "🍊", stock: "Available" },
  { id: 3, name: "Hand Sanitizer", description: "100 ml · Sample listing", price: 65, category: "Personal Care", icon: "🧴", stock: "Available" },
  { id: 4, name: "Baby Lotion", description: "100 ml · Sample listing", price: 150, category: "Baby Care", icon: "🍼", stock: "Available" }
];

function App() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartCount, setCartCount] = useState(0);
  const [message, setMessage] = useState("");
  const [authMode, setAuthMode] = useState("");
  const [role, setRole] = useState("customer");
  const [showPassword, setShowPassword] = useState(false);
 
const [form, setForm] = useState({
  name: "",
  pharmacyName: "",
  ownerName: "",
  email: "",
  mobile: "",
  password: "",
  licenseNumber: "",
  address: "",
  city: "",
  state: "",
  pincode: ""
});

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("medinow_token"));
  const [pendingPharmacies, setPendingPharmacies] = useState([]);

  const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

  useEffect(() => {
    if (!token) return;

    fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async response => {
        if (!response.ok) throw new Error("Session expired");
        return response.json();
      })
      .then(data => setUser(data.user || data.account || data))
      .catch(() => {
        localStorage.removeItem("medinow_token");
        localStorage.removeItem("medinow_user");
        setToken(null);
      });
  }, []);

  const logout = () => {
    localStorage.removeItem("medinow_token");
    localStorage.removeItem("medinow_user");
    setToken(null);
    setUser(null);
    setPendingPharmacies([]);
    setMessage("Logged out successfully");
  };

  const submitAuth = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const register = authMode === "register";
      const endpoint = register
        ? `/api/auth/register/${role}`
        : "/api/auth/login";

      const payload = register
        ? role === "customer"
          ? {
              name: form.name,
              email: form.email,
              mobile: form.mobile,
              password: form.password
            }
         : {
                pharmacyName: form.pharmacyName,
                ownerName: form.ownerName,
                email: form.email,
                mobile: form.mobile,
                password: form.password,
                licenseNumber: form.licenseNumber,
                address: form.address,
                city: form.city,
                state: form.state,
                pincode: form.pincode
              }
        : {
            email: form.email,
            password: form.password,
            role
          };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Please check your details.");
      }

      if (register && role === "pharmacy") {
        setAuthMode("");
        setMessage("Pharmacy registration submitted. Waiting for admin approval.");
        return;
      }

      const authToken = data.token || data.data?.token;
      const account =
        data.user ||
        data.account ||
        data.data?.user ||
        data.data?.account;

      if (!authToken) {
        throw new Error(data.message || "Login response did not contain an access token.");
      }

      localStorage.setItem("medinow_token", authToken);

      if (account) {
        localStorage.setItem("medinow_user", JSON.stringify(account));
      }

      setToken(authToken);
      setUser(account || { role });
      setAuthMode("");
      setForm({
        name: "", pharmacyName: "", ownerName: "",
        email: "", mobile: "", password: "",
        licenseNumber: "", address: ""
      });

    } catch (err) {
      setError(err.message || "Unable to connect to MediNow API.");
    } finally {
      setBusy(false);
    }
  };

  const loadPending = async () => {
    const response = await fetch(`${API}/api/admin/pharmacies`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load pharmacies");
    }

    setPendingPharmacies(data.pharmacies || data.data || []);
  };

  useEffect(() => {
    if (user?.role === "admin" && token) {
      loadPending().catch(err => setError(err.message));
    }
  }, [user, token]);

  const updatePharmacy = async (id, status) => {
    try {
      const response = await fetch(
        `${API}/api/admin/pharmacies/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed");
      }

      await loadPending();
      setMessage(`Pharmacy ${status} successfully.`);
    } catch (err) {
      setError(err.message);
    }
  };

  if (user?.role === "pharmacy") {
    return (
  <PharmacyDashboard
    user={user}
    token={token}
    onLogout={logout}
  />
);
  }

  if (user?.role === "admin") {
    return (
      <div className="role-dashboard">
        <header>
          <div className="logo">Medi<span>Now</span> Admin</div>
          <button onClick={logout}>Logout</button>
        </header>

        <h1>Admin Dashboard</h1>
        <p>Review pharmacy registrations and manage approval status.</p>

        {error && <p className="auth-error">{error}</p>}

        <div className="admin-list">
          {pendingPharmacies.length ? (
            pendingPharmacies.map(pharmacy => (
              <article key={pharmacy._id || pharmacy.id}>
                <div>
                  <h3>
                    {pharmacy.pharmacy?.pharmacyName ||
                      pharmacy.pharmacyName || "Pharmacy"}
                  </h3>
                  <p>
                    {pharmacy.name || pharmacy.pharmacy?.ownerName}
                    {" · "}
                    {pharmacy.email}
                  </p>
                  <small>
                    {pharmacy.pharmacy?.address || pharmacy.address}
                    {" · License: "}
                    {pharmacy.pharmacy?.licenseNumber ||
                      pharmacy.licenseNumber}
                  </small>
                </div>

                <span className={`approval ${pharmacy.approvalStatus}`}>
                  {pharmacy.approvalStatus}
                </span>

                <button onClick={() =>
                  updatePharmacy(pharmacy._id || pharmacy.id, "approved")
                }>
                  Approve
                </button>

                <button className="reject" onClick={() =>
                  updatePharmacy(pharmacy._id || pharmacy.id, "rejected")
                }>
                  Reject
                </button>
              </article>
            ))
          ) : (
            <p>No pharmacy registrations found.</p>
          )}
        </div>
      </div>
    );
  }

  const filteredMedicines = medicines.filter(medicine => {
    const matchesSearch = medicine.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      medicine.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  const addToCart = medicine => {
    setCartCount(count => count + 1);
    setMessage(`${medicine.name} added to your demo cart`);
    setTimeout(() => setMessage(""), 2500);
  };

  return (
    <div className="app">
      <div className="top-bar">
        <p>Welcome to MediNow – Your health, our priority.</p>
        <p>Trusted local pharmacy marketplace</p>
      </div>

      <header className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon"><Pill size={25} /></span>
          <span>Medi<span>Now</span></span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#categories">Categories</a>
          <a href="#medicines">Medicines</a>
          <a href="#pharmacies">Pharmacies</a>
        </nav>

        <div className="nav-actions">
          {user?.role === "customer" ? (
            <>
              <span className="customer-welcome">
                <UserRound size={18} />
                Hi, {user.name || "Customer"}
              </span>
              <button className="login-link auth-nav-button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="login-link auth-nav-button"
              onClick={() => {
                setAuthMode("login");
                setRole("customer");
                setError("");
              }}
            >
              <UserRound size={18} /> Login / Sign up
            </button>
          )}

          <a href="#cart" className="cart-button">
            <ShoppingCart size={19} />
            Cart
            <span className="cart-count">{cartCount}</span>
          </a>
        </div>

        <button className="mobile-menu" aria-label="Menu">
          <Menu size={25} />
        </button>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="hero-tag">
              <ShieldCheck size={16} /> YOUR HEALTH, OUR PRIORITY
            </span>

            <h1>
              Medicines made
              <br />
              <span>simple and accessible.</span>
            </h1>

            <p>
              Discover medicines from registered local pharmacies,
              compare availability and find convenient ways to shop.
            </p>

            <div className="hero-search">
              <Search size={22} />
              <input
                placeholder="Search medicines by name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <button onClick={() =>
                document.getElementById("medicines")?.scrollIntoView({
                  behavior: "smooth"
                })
              }>
                Search
              </button>
            </div>

            <div className="hero-points">
              <span><CheckCircle size={16} /> Pharmacy comparison</span>
              <span><CheckCircle size={16} /> Convenient ordering</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-circle">
              <div className="hero-medical-icon">
                <Pill size={105} strokeWidth={1.2} />
              </div>
              <div className="floating-card">
                <ShieldCheck size={22} />
                <div>
                  <strong>Trusted pharmacies</strong>
                  <small>Discover local options</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="benefits">
          <div className="benefit">
            <Truck size={27} />
            <div><strong>Home Delivery</strong><p>Convenient delivery options</p></div>
          </div>
          <div className="benefit">
            <MapPin size={27} />
            <div><strong>Local Pharmacies</strong><p>Discover nearby stores</p></div>
          </div>
          <div className="benefit">
            <ShieldCheck size={27} />
            <div><strong>Registered Stores</strong><p>Approved pharmacy listings</p></div>
          </div>
          <div className="benefit">
            <Clock size={27} />
            <div><strong>Easy Shopping</strong><p>Simple online experience</p></div>
          </div>
        </section>

        <section className="categories section" id="categories">
          <div className="section-heading">
            <span className="eyebrow">EXPLORE OUR STORE</span>
            <h2>Shop by category</h2>
            <p>Find products in different healthcare categories.</p>
          </div>

          <div className="category-list">
            {categories.map(category => {
              const Icon = category.icon;

              return (
                <button
                  key={category.name}
                  className={`category-card ${
                    activeCategory === category.name ? "active" : ""
                  }`}
                  onClick={() => {
                    setActiveCategory(category.name);
                    document.getElementById("medicines")?.scrollIntoView({
                      behavior: "smooth"
                    });
                  }}
                >
                  <span className="category-icon"><Icon size={29} /></span>
                  <strong>{category.name}</strong>
                  <ArrowRight size={17} />
                </button>
              );
            })}
          </div>
        </section>

        <section className="medicines-section section" id="medicines">
          <div className="section-heading medicine-heading">
            <div>
              <span className="eyebrow">MEDINOW COLLECTION</span>
              <h2>Explore medicines</h2>
              <p>Browse our sample medicine catalogue.</p>
            </div>

            <div className="medicine-search">
              <Search size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search products..."
              />
            </div>
          </div>

          <div className="filter-row">
            {categories.map(category => (
              <button
                key={category.name}
                className={activeCategory === category.name ? "filter active" : "filter"}
                onClick={() => setActiveCategory(category.name)}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredMedicines.map(medicine => (
              <article className="product-card" key={medicine.id}>
                <div className="product-image">
                  <span>{medicine.icon}</span>
                  <span className="stock-label">{medicine.stock}</span>
                </div>

                <div className="product-info">
                  <span className="product-category">{medicine.category}</span>
                  <h3>{medicine.name}</h3>
                  <p>{medicine.description}</p>

                  <div className="product-bottom">
                    <strong>₹{medicine.price}</strong>
                    <button onClick={() => addToCart(medicine)}>
                      <Plus size={17} /> Add
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredMedicines.length === 0 && (
            <div className="empty-state">
              <Search size={35} />
              <h3>No matching products</h3>
              <p>Try another medicine name or category.</p>
            </div>
          )}

          <p className="demo-note">
            Demo catalogue only. Product details, prices and availability
            must be verified against the connected pharmacy database.
          </p>
        </section>

        <section className="pharmacy-banner section" id="pharmacies">
          <div>
            <span className="eyebrow">FIND YOUR LOCAL STORE</span>
            <h2>Discover pharmacies near you.</h2>
            <p>
              Compare pharmacy listings, prices and available stock
              once location services and pharmacy data are connected.
            </p>
          </div>
          <a href="#medicines" className="banner-button">
            Explore medicines <ArrowRight size={18} />
          </a>
        </section>

        {!user && (
            <section className="account-section section" id="login">
              <div>
                <span className="eyebrow">WELCOME TO MEDINOW</span>
                <h2>Your health shopping starts here.</h2>
                <p>
                  Sign in as a customer or pharmacy, or access the administrator portal.
                </p>
              </div>

              <button
                className="account-button"
                onClick={() => {
                  setAuthMode("login");
                  setRole("customer");
                  setError("");
                }}
              >
                Login / Register <ArrowRight size={18} />
              </button>
            </section>
          )}
                    
        <section id="cart" className="cart-summary">
          <ShoppingCart size={22} />
          <span>Items in your demo cart: <strong>{cartCount}</strong></span>
        </section>
      </main>

      {authMode && (
        <div className="auth-overlay">
          <section className="auth-card">
            <button className="auth-close" onClick={() => {
              setAuthMode("");
              setError("");
            }}>×</button>

            <div className="auth-brand"><Pill size={25}/> Medi<span>Now</span></div>

            <h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="auth-subtitle">
              {authMode === "login"
                ? "Sign in to continue to your MediNow portal."
                : "Register with MediNow in a few simple steps."}
            </p>

            <div className="role-tabs">
              {["customer", "pharmacy", "admin"].map(r => (
                <button
                  key={r}
                  className={role === r ? "selected" : ""}
                  onClick={() => {
                    setRole(r);
                    setError("");
                  }}
                >
                  {r[0].toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>

            <form onSubmit={submitAuth}>
              {authMode === "register" && role === "customer" && (
                <input
                  required
                  placeholder="Full name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              )}

              {authMode === "register" && role === "pharmacy" && (
                <>
                  <input required placeholder="Pharmacy name" value={form.pharmacyName} onChange={e => setForm({ ...form, pharmacyName: e.target.value })}/>
                  <input required placeholder="Owner name" value={form.ownerName} onChange={e => setForm({ ...form, ownerName: e.target.value })}/>
                  <input required placeholder="Mobile number" value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })}/>
                  <input required placeholder="Drug license number" value={form.licenseNumber} onChange={e => setForm({ ...form, licenseNumber: e.target.value })}/>
                  <input required placeholder="Pharmacy address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}/>


<input
  required
  placeholder="City"
  value={form.city}
  onChange={e => setForm({ ...form, city: e.target.value })}
/>

<input
  required
  placeholder="State"
  value={form.state}
  onChange={e => setForm({ ...form, state: e.target.value })}
/>

<input
  required
  type="text"
  placeholder="6-digit PIN code"
  value={form.pincode}
  maxLength={6}
  pattern="[0-9]{6}"
  onChange={e => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })}
/>

                </>
              )}

              {authMode === "register" && role === "customer" && (
                <input
                  required
                  placeholder="Mobile number"
                  value={form.mobile}
                  onChange={e => setForm({ ...form, mobile: e.target.value })}
                />
              )}

              <input
                required
                type="email"
                placeholder="Email address"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />

              
                <div className="password-field">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                  </button>
                </div>

              {error && <p className="auth-error">{error}</p>}

              <button className="auth-submit" disabled={busy}>
                {busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}
              </button>
            </form>

            {role !== "admin" ? (
              <p className="auth-switch">
                {authMode === "login" ? "New to MediNow?" : "Already registered?"}
                <button onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setError("");
                }}>
                  {authMode === "login" ? "Create account" : "Sign in"}
                </button>
              </p>
            ) : (
              <p className="auth-switch">
                Admin access uses credentials configured by the project administrator.
              </p>
            )}
          </section>
        </div>
      )}

      {message && <div className="toast">{message}</div>}

      <footer className="footer">
        <a href="#home" className="logo footer-logo">
          <span className="logo-icon"><Pill size={23} /></span>
          Medi<span>Now</span>
        </a>
        <p>Smart Multi-Pharmacy Medicine Marketplace</p>
        <p>© 2026 MediNow. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
