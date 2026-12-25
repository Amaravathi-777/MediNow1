
import './App.css'

function App() {
  return (
    <div className="app">
      <header className="navbar">
        <h2 className="logo">💊 MediNow</h2>

        <nav>
          <a href="#home">Home</a>
          <a href="#medicines">Medicines</a>
          <a href="#pharmacies">Pharmacies</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-buttons">
          <button className="login">Login</button>
          <button className="signup">Sign Up</button>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="tag">YOUR HEALTH, OUR PRIORITY</span>
          <h1>Medicines delivered <br />
            <span>with care.</span>
          </h1>
          <p>
            Find medicines from trusted nearby pharmacies.
            Order online or visit your preferred pharmacy.
          </p>

          <div className="search-box">
            <input placeholder="Search medicines..." />
            <button>Search</button>
          </div>

          <p className="small-text">
            Trusted local pharmacies • Easy ordering • Better healthcare
          </p>
        </div>

        <div className="hero-image">
          <div className="medicine-card">
            <div className="medicine-icon">💊</div>
            <h3>Your Health Matters</h3>
            <p>Healthcare made simpler.</p>
          </div>
        </div>
      </section>

      <section className="features" id="about">
        <h2>Why Choose MediNow?</h2>
        <div className="feature-grid">
          <div className="feature">
            <span>🏥</span>
            <h3>Nearby Pharmacies</h3>
            <p>Discover trusted pharmacies around you.</p>
          </div>
          <div className="feature">
            <span>🚚</span>
            <h3>Home Delivery</h3>
            <p>Get medicines delivered to your doorstep.</p>
          </div>
          <div className="feature">
            <span>📦</span>
            <h3>Live Availability</h3>
            <p>Check medicine availability and prices.</p>
          </div>
          <div className="feature">
            <span>🛒</span>
            <h3>Easy Shopping</h3>
            <p>Choose medicines and order conveniently.</p>
          </div>
        </div>
      </section>

      <footer>
        <h2>💊 MediNow</h2>
        <p>Smart Multi-Pharmacy Medicine Marketplace</p>
        <p>© 2026 MediNow. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
