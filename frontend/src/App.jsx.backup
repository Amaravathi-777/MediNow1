
import { useState } from "react";
import {
  Search,
  ShoppingCart,
  MapPin,
  UserRound,
  Menu,
  ArrowRight,
  ShieldCheck,
  Truck,
  Clock,
  Pill,
  HeartPulse,
  Baby,
  Stethoscope,
  Plus,
  CheckCircle,
} from "lucide-react";
import "./App.css";

const categories = [
  { name: "All", icon: Pill },
  { name: "Healthcare", icon: HeartPulse },
  { name: "Personal Care", icon: ShieldCheck },
  { name: "Baby Care", icon: Baby },
  { name: "Wellness", icon: Stethoscope },
];

const medicines = [
  {
    id: 1,
    name: "Paracetamol",
    description: "500 mg · Sample listing",
    price: 25,
    category: "Healthcare",
    icon: "💊",
    stock: "Available",
  },
  {
    id: 2,
    name: "Vitamin C",
    description: "Supplement · Sample listing",
    price: 120,
    category: "Wellness",
    icon: "🍊",
    stock: "Available",
  },
  {
    id: 3,
    name: "Hand Sanitizer",
    description: "100 ml · Sample listing",
    price: 65,
    category: "Personal Care",
    icon: "🧴",
    stock: "Available",
  },
  {
    id: 4,
    name: "Baby Lotion",
    description: "100 ml · Sample listing",
    price: 150,
    category: "Baby Care",
    icon: "🍼",
    stock: "Available",
  },
];

function App() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartCount, setCartCount] = useState(0);
  const [message, setMessage] = useState("");

  const filteredMedicines = medicines.filter((medicine) => {
    const matchesSearch =
      medicine.name.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      medicine.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  const addToCart = (medicine) => {
    setCartCount((count) => count + 1);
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
          <a href="#login" className="login-link">
            <UserRound size={18} /> Login
          </a>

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
                type="text"
                placeholder="Search medicines by name..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  document.getElementById("medicines")?.scrollIntoView({
                    behavior: "smooth",
                  });
                }}
              />
              <button
                onClick={() =>
                  document.getElementById("medicines")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
              >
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
            <div>
              <strong>Home Delivery</strong>
              <p>Convenient delivery options</p>
            </div>
          </div>

          <div className="benefit">
            <MapPin size={27} />
            <div>
              <strong>Local Pharmacies</strong>
              <p>Discover nearby stores</p>
            </div>
          </div>

          <div className="benefit">
            <ShieldCheck size={27} />
            <div>
              <strong>Registered Stores</strong>
              <p>Approved pharmacy listings</p>
            </div>
          </div>

          <div className="benefit">
            <Clock size={27} />
            <div>
              <strong>Easy Shopping</strong>
              <p>Simple online experience</p>
            </div>
          </div>
        </section>

        <section className="categories section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE OUR STORE</span>
              <h2>Shop by category</h2>
              <p>Find products in different healthcare categories.</p>
            </div>
          </div>

          <div className="category-list">
            {categories.map((category) => {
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
                      behavior: "smooth",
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
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
              />
            </div>
          </div>

          <div className="filter-row">
            {categories.map((category) => (
              <button
                key={category.name}
                className={
                  activeCategory === category.name ? "filter active" : "filter"
                }
                onClick={() => setActiveCategory(category.name)}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredMedicines.map((medicine) => (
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

        <section className="account-section section" id="login">
          <div>
            <span className="eyebrow">WELCOME TO MEDINOW</span>
            <h2>Your health shopping starts here.</h2>
            <p>Customer registration and login will be connected in the next development stage.</p>
          </div>
          <button className="account-button" onClick={() => setMessage("Login and registration are coming in the next stage.")}>
            Customer Login <ArrowRight size={18} />
          </button>
        </section>

        <section id="cart" className="cart-summary">
          <ShoppingCart size={22} />
          <span>Items in your demo cart: <strong>{cartCount}</strong></span>
        </section>
      </main>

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
