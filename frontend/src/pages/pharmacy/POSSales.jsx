
import { useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Receipt,
  Printer,
  CheckCircle,
  X
} from "lucide-react";
import "./POSSales.css";

function POSSales({ products, setProducts }) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [lastBill, setLastBill] = useState(null);

  const availableProducts = products.filter(product =>
    product.name.toLowerCase().includes(search.toLowerCase()) &&
    product.quantity > 0
  );

  const addToCart = product => {
    setCart(previous => {
      const existing = previous.find(item => item.id === product.id);

      if (existing) {
        if (existing.quantity >= product.quantity) {
          alert("Not enough stock available.");
          return previous;
        }

        return previous.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, amount) => {
    setCart(previous =>
      previous.map(item => {
        if (item.id !== id) return item;

        const stock = products.find(product => product.id === id)?.quantity || 0;
        const next = item.quantity + amount;

        if (next < 1 || next > stock) return item;

        return { ...item, quantity: next };
      })
    );
  };

  const removeFromCart = id => {
    setCart(previous => previous.filter(item => item.id !== id));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.sellingPrice * item.quantity,
    0
  );

  const completeSale = () => {
    if (!cart.length) {
      alert("Please add products to the cart.");
      return;
    }

    const insufficient = cart.some(item => {
      const current = products.find(product => product.id === item.id);
      return !current || current.quantity < item.quantity;
    });

    if (insufficient) {
      alert("Stock changed. Please review your cart.");
      return;
    }

    const bill = {
      id: `POS-${Date.now()}`,
      customer: customerName.trim() || "Walk-in Customer",
      phone: customerPhone.trim(),
      items: cart.map(item => ({ ...item })),
      total: subtotal,
      date: new Date().toLocaleString("en-IN")
    };

    setProducts(previous =>
      previous.map(product => {
        const soldItem = cart.find(item => item.id === product.id);

        return soldItem
          ? { ...product, quantity: product.quantity - soldItem.quantity }
          : product;
      })
    );

    setLastBill(bill);
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
  };

  const printBill = () => {
    if (!lastBill) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the bill.");
      return;
    }

    const rows = lastBill.items.map(item => `
      <tr>
        <td>${item.name}</td>
        <td>${item.quantity}</td>
        <td>₹${Number(item.sellingPrice).toFixed(2)}</td>
        <td>₹${(item.quantity * item.sellingPrice).toFixed(2)}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>${lastBill.id}</title>
          <style>
            body { font-family: Arial; padding: 30px; }
            h1, p { text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 25px; }
            th, td { border-bottom: 1px solid #ddd; padding: 12px; text-align: left; }
            .total { text-align: right; margin-top: 25px; font-size: 22px; }
          </style>
        </head>
        <body>
          <h1>MediNow - Demo Medicals</h1>
          <p>Chintamani</p>
          <hr />
          <p>Bill: ${lastBill.id}</p>
          <p>Customer: ${lastBill.customer}</p>
          <p>Date: ${lastBill.date}</p>
          <table>
            <thead>
              <tr><th>Product</th><th>Qty</th><th>Price</th><th>Amount</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <h2 class="total">Total: ₹${lastBill.total.toFixed(2)}</h2>
          <p>Thank you for shopping with MediNow!</p>
          <script>window.onload = () => window.print();<\/script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="pos-page">
      <div className="pos-heading">
        <div>
          <span className="pos-tag">DEMO MEDICALS</span>
          <h1>POS Counter Sales</h1>
          <p>Create customer bills and manage counter purchases.</p>
        </div>
        <div className="pos-heading-icon">
          <Receipt size={28} />
        </div>
      </div>

      <div className="pos-layout">
        <section className="pos-products">
          <div className="pos-search">
            <Search size={19} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search products..."
            />
          </div>

          <div className="pos-product-grid">
            {availableProducts.map(product => (
              <article className="pos-product-card" key={product.id}>
                <div className="pos-product-icon">
                  <ShoppingCart size={23} />
                </div>
                <h3>{product.name}</h3>
                <p>{product.category}</p>
                <div className="pos-product-bottom">
                  <strong>₹{Number(product.sellingPrice).toFixed(2)}</strong>
                  <span>{product.quantity} in stock</span>
                </div>
                <button onClick={() => addToCart(product)}>
                  <Plus size={16} /> Add to Cart
                </button>
              </article>
            ))}

            {availableProducts.length === 0 && (
              <div className="pos-empty">
                No available products found.
              </div>
            )}
          </div>
        </section>

        <aside className="pos-cart">
          <div className="pos-cart-heading">
            <h2><ShoppingCart size={20} /> Current Bill</h2>
            <span>{cart.length} items</span>
          </div>

          <div className="pos-customer-fields">
            <input
              placeholder="Customer name (optional)"
              value={customerName}
              onChange={event => setCustomerName(event.target.value)}
            />
            <input
              placeholder="Phone number (optional)"
              value={customerPhone}
              onChange={event => setCustomerPhone(event.target.value)}
            />
          </div>

          <div className="pos-cart-items">
            {cart.map(item => (
              <div className="pos-cart-item" key={item.id}>
                <div className="pos-cart-item-info">
                  <strong>{item.name}</strong>
                  <span>₹{Number(item.sellingPrice).toFixed(2)} each</span>
                </div>

                <div className="pos-quantity-controls">
                  <button onClick={() => changeQuantity(item.id, -1)}>
                    <Minus size={14} />
                  </button>
                  <span>{item.quantity}</span>
                  <button onClick={() => changeQuantity(item.id, 1)}>
                    <Plus size={14} />
                  </button>
                  <button
                    className="pos-remove"
                    onClick={() => removeFromCart(item.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}

            {cart.length === 0 && (
              <div className="pos-cart-empty">
                <ShoppingCart size={35} />
                <p>Your cart is empty.</p>
                <span>Add products to create a bill.</span>
              </div>
            )}
          </div>

          <div className="pos-total">
            <span>Subtotal</span>
            <strong>₹{subtotal.toFixed(2)}</strong>
          </div>

          <button
            className="pos-complete-btn"
            onClick={completeSale}
            disabled={cart.length === 0}
          >
            <CheckCircle size={19} /> Complete Sale
          </button>
        </aside>
      </div>

      {lastBill && (
        <div className="pos-success">
          <div className="pos-success-icon">
            <CheckCircle size={24} />
          </div>
          <div>
            <h3>Sale completed successfully!</h3>
            <p>{lastBill.id} · ₹{lastBill.total.toFixed(2)}</p>
          </div>
          <button onClick={printBill}>
            <Printer size={17} /> Print Bill
          </button>
          <button
            className="pos-dismiss"
            onClick={() => setLastBill(null)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default POSSales;
