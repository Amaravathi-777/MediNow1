
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Edit2, Trash2, Package,
  AlertTriangle, CalendarDays, X, Filter,
  ClipboardCheck
} from "lucide-react";
import "./Inventory.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const categories = [
  "Medicines",
  "Medical Equipment",
  "First Aid",
  "Baby Care",
  "Personal Care",
  "Health Supplements",
  "Hygiene Products",
  "Other"
];

export const initialProducts = [
  {
    id: 1,
    name: "Paracetamol 500mg",
    category: "Medicines",
    batch: "PCM24001",
    manufacturer: "ABC Pharma",
    purchasePrice: 12,
    sellingPrice: 18,
    quantity: 120,
    minStock: 20,
    mfgDate: "2025-08-01",
    expiryDate: "2027-07-31"
  },
  {
    id: 2,
    name: "Amoxicillin 500mg",
    category: "Medicines",
    batch: "AMX24002",
    manufacturer: "MediCare Labs",
    purchasePrice: 45,
    sellingPrice: 60,
    quantity: 12,
    minStock: 20,
    mfgDate: "2025-04-01",
    expiryDate: "2027-03-31"
  },
  {
    id: 3,
    name: "Cotton Roll",
    category: "First Aid",
    batch: "",
    manufacturer: "Health Plus",
    purchasePrice: 20,
    sellingPrice: 35,
    quantity: 40,
    minStock: 10,
    mfgDate: "",
    expiryDate: ""
  },
  {
    id: 4,
    name: "Digital Thermometer",
    category: "Medical Equipment",
    batch: "",
    manufacturer: "MediTech",
    purchasePrice: 150,
    sellingPrice: 220,
    quantity: 15,
    minStock: 5,
    mfgDate: "",
    expiryDate: ""
  },
  {
    id: 5,
    name: "Baby Diapers",
    category: "Baby Care",
    batch: "",
    manufacturer: "BabyCare",
    purchasePrice: 200,
    sellingPrice: 260,
    quantity: 30,
    minStock: 8,
    mfgDate: "",
    expiryDate: ""
  }
];

const emptyForm = {
  name: "",
  category: "Medicines",
  batch: "",
  manufacturer: "",
  purchasePrice: "",
  sellingPrice: "",
  quantity: "",
  minStock: "10",
  mfgDate: "",
  expiryDate: ""
};

function Inventory({ products, setProducts }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loadingStock, setLoadingStock] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("medinow_token");
    if (!token) return;
    let active = true;
    setLoadingStock(true);
    fetch("fetch(`${API}/api/pharmacy/inventory`, {", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load inventory");
        if (active && Array.isArray(data.products)) setProducts(data.products);
      })
      .catch(error => console.error("Inventory loading error:", error))
      .finally(() => { if (active) setLoadingStock(false); });
    return () => { active = false; };
  }, [setProducts]);


  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getExpiryDays = (date) => {
    if (!date) return Infinity;
    const expiry = new Date(`${date}T00:00:00`);
    return Math.ceil((expiry - today) / 86400000);
  };

  const getStatus = product => {
  const days = getExpiryDays(product.expiryDate);
  const quantity = Number(product.quantity) || 0;
  const minStock = Number(product.minStock) || 0;

  if (days < 0) return "Expired";
  if (quantity <= 0) return "Out of Stock";
  if (days <= 30) return "Expiring Soon";
  if (quantity <= minStock) return "Low Stock";

  return "Available";
};

  const summary = useMemo(() => ({
    total: products.length,
    units: products.reduce((sum, item) => sum + item.quantity, 0),
    low: products.filter(item => getStatus(item) === "Low Stock").length,
    expiry: products.filter(item =>
      ["Expired", "Expiring Soon"].includes(getStatus(item))
    ).length
  }), [products]);

  const filteredProducts = products.filter(product => {
    
    const searchText = search.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(searchText) ||
      product.category.toLowerCase().includes(searchText) ||
      product.batch.toLowerCase().includes(searchText) ||
      product.manufacturer.toLowerCase().includes(searchText);

    const status = getStatus(product);

    const matchesFilter =
      filter === "All" ||
      filter === product.category ||
      filter === status;

    return matchesSearch && matchesFilter;
  });

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = product => {
    setEditingId(product.id);
    setForm({
      ...product,
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      quantity: String(product.quantity),
      minStock: String(product.minStock)
    });
    setShowForm(true);
  };

  const handleChange = event => {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  };

  const handleSubmit = event => {
    event.preventDefault();

    const purchasePrice = Number(form.purchasePrice);
    const sellingPrice = Number(form.sellingPrice);
    const quantity = Number(form.quantity);
    const minStock = Number(form.minStock);

    if (
      !form.name.trim() ||
      !Number.isFinite(purchasePrice) ||
      !Number.isFinite(sellingPrice) ||
      !Number.isInteger(quantity) ||
      !Number.isInteger(minStock) ||
      purchasePrice < 0 ||
      sellingPrice <= 0 ||
      quantity < 0 ||
      minStock < 0
    ) {
      alert("Please enter valid product details.");
      return;
    }

    if (
      form.mfgDate &&
      form.expiryDate &&
      new Date(form.expiryDate) < new Date(form.mfgDate)
    ) {
      alert("Expiry date cannot be before manufacturing date.");
      return;
    }

    const productData = {
      ...form,
      name: form.name.trim(),
      purchasePrice,
      sellingPrice,
      quantity,
      minStock
    };

    if (editingId !== null) {
      setProducts(previous =>
        previous.map(item =>
          item.id === editingId
            ? { ...productData, id: editingId }
            : item
        )
      );
    } else {
      setProducts(previous => [
        ...previous,
        { ...productData, id: Date.now() }
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteProduct = id => {
    if (window.confirm("Delete this product?")) {
      setProducts(previous => previous.filter(item => item.id !== id));
    }
  };

  return (
    <div className="inventory-page">

      <div className="inventory-heading">
        <div>
          <span className="inventory-tag">DEMO MEDICALS</span>
          <h1>Product Inventory</h1>
          <p>View current stock. Supplier bills are uploaded and confirmed in Purchase Bills.</p>
        </div>

        <div className="inventory-heading-actions">
<button className="inventory-add-btn" onClick={openAddForm}>
            <Plus size={19} /> Add Product
          </button>
        </div>
      </div>

      <div className="inventory-stats">
        <div className="inventory-stat">
          <Package />
          <span>Total Products</span>
          <strong>{summary.total}</strong>
        </div>

        <div className="inventory-stat">
          <ClipboardCheck />
          <span>Total Stock Units</span>
          <strong>{summary.units}</strong>
        </div>

        <div className="inventory-stat warning-stat">
          <AlertTriangle />
          <span>Low Stock</span>
          <strong>{summary.low}</strong>
        </div>

        <div className="inventory-stat expiry-stat">
          <CalendarDays />
          <span>Expiry Alerts</span>
          <strong>{summary.expiry}</strong>
        </div>
      </div>

      <section className="inventory-panel">
        <div className="inventory-toolbar">
          <div className="inventory-search">
            <Search size={18} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search product, batch, brand..."
            />
          </div>

          <div className="inventory-filter">
            <Filter size={17} />
            <select value={filter} onChange={event => setFilter(event.target.value)}>
             <option value="All">All Products</option>

              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}

              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
              <option value="Expiring Soon">Expiring Soon</option>
              <option value="Expired">Expired</option>
              <option value="Available">Available</option>
            </select>
          </div>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            

           
<thead>
  <tr>
    <th>#</th>
    <th>Product Name</th>
    <th>Category</th>
    <th>Batch Number</th>
    <th>Manufacturer</th>
    <th>MFG Date</th>
    <th>Expiry Date</th>
    <th>Quantity</th>
    <th>Purchase Price</th>
    <th>Selling Price</th>
  </tr>
</thead>
<tbody>
  {filteredProducts.length > 0 ? (
    filteredProducts.map((product, index) => (
      <tr key={product.id}>
        <td>{index + 1}</td>

        <td>{product.name || "-"}</td>

        <td>{product.category || "-"}</td>

        <td>{product.batch || "-"}</td>

        <td>{product.manufacturer || "-"}</td>

        <td>{product.mfgDate || "-"}</td>

        <td>{product.expiryDate || "-"}</td>

        <td>{product.quantity ?? 0}</td>

        <td>₹{Number(product.purchasePrice || 0).toFixed(2)}</td>

        <td>₹{Number(product.sellingPrice || 0).toFixed(2)}</td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="10" style={{ textAlign: "center", padding: "30px" }}>
        {loadingStock ? "Loading inventory..." : "No products found. Add opening stock or confirm a purchase bill."}
      </td>
    </tr>
  )}
</tbody>
</table>
        </div>
      </section>

      {/* Manual Product Form */}
      {showForm && (
        <div className="inventory-modal-backdrop">
          <div className="inventory-modal">
            <div className="inventory-modal-header">
              <div>
                <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
                <p>Enter the product details.</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="inventory-form-grid">
                <label>
                  Product Name *
                  <input name="name" value={form.name} onChange={handleChange} required />
                </label>

                <label>
                  Category *
                  <select name="category" value={form.category} onChange={handleChange}>
                    {categories.map(category => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Batch Number (if applicable)
                  <input name="batch" value={form.batch} onChange={handleChange} />
                </label>

                <label>
                  Brand / Manufacturer
                  <input name="manufacturer" value={form.manufacturer} onChange={handleChange} />
                </label>

                <label>
                  Purchase Price (₹) *
                  <input type="number" min="0" step="0.01" name="purchasePrice" value={form.purchasePrice} onChange={handleChange} required />
                </label>

                <label>
                  Selling Price (₹) *
                  <input type="number" min="0.01" step="0.01" name="sellingPrice" value={form.sellingPrice} onChange={handleChange} required />
                </label>

                <label>
                  Quantity *
                  <input type="number" min="0" step="1" name="quantity" value={form.quantity} onChange={handleChange} required />
                </label>

                <label>
                  Minimum Stock Alert
                  <input type="number" min="0" step="1" name="minStock" value={form.minStock} onChange={handleChange} required />
                </label>

                <label>
                  Manufacturing Date (optional)
                  <input type="date" name="mfgDate" value={form.mfgDate} onChange={handleChange} />
                </label>

                <label>
                  Expiry Date (optional)
                  <input type="date" name="expiryDate" value={form.expiryDate} onChange={handleChange} />
                </label>
              </div>

              <div className="inventory-form-actions">
                <button type="button" className="inventory-cancel" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="inventory-save">
                  {editingId ? "Save Changes" : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Inventory;
