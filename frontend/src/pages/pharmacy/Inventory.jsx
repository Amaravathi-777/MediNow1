
import { useMemo, useState } from "react";
import Tesseract from "tesseract.js";
import {
  Plus, Search, Edit2, Trash2, Package,
  AlertTriangle, CalendarDays, X, Filter,
  Upload, ScanLine, LoaderCircle, CheckCircle,
  FileText, Camera, ClipboardCheck
} from "lucide-react";
import "./Inventory.css";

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

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrRows, setOcrRows] = useState([]);
  const [showOcrReview, setShowOcrReview] = useState(false);
  const [billName, setBillName] = useState("");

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

  // Basic OCR line-item suggestions.
  // All suggested fields must be reviewed by the pharmacist.
  

const parseBillLines = text => {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const rows = [];

  const categoryPatterns = [
    { pattern: /medical\s*equipment|medical\s*equipmeng/i, category: "Medical Equipment" },
    { pattern: /first\s*aid/i, category: "First Aid" },
    { pattern: /baby\s*care/i, category: "Baby Care" },
    { pattern: /health\s*supplement/i, category: "Health Supplements" },
    { pattern: /hygiene\s*products?|hygiana\s*products?/i, category: "Hygiene Products" },
    { pattern: /personal\s*care/i, category: "Personal Care" },
    { pattern: /medicine|medicines/i, category: "Medicines" }
  ];

  const toNumber = value => {
    const normalized = value.replace(",", ".");
    return Number(normalized);
  };

  lines.forEach((originalLine, index) => {
    // Only process numbered product rows.
    const rowMatch = originalLine.match(/^\s*(\d{1,3})\s+(.+)$/);
    if (!rowMatch) return;

    let line = rowMatch[2];

    // Ignore non-product rows.
    if (/subtotal|grand total|gst|invoice|authorized|sample|payment|supplier|buyer/i.test(line)) {
      return;
    }

    // Detect category.
    let category = "Other";
    let categoryMatch = null;

    for (const item of categoryPatterns) {
      const match = line.match(item.pattern);
      if (match) {
        category = item.category;
        categoryMatch = match;
        break;
      }
    }

    // Extract numeric values from the row.
    const numberMatches = [...line.matchAll(/\d+(?:[.,]\d{1,2})?/g)];

    if (numberMatches.length < 2) return;

    const values = numberMatches.map(match => ({
      raw: match[0],
      index: match.index,
      value: toNumber(match[0])
    }));

    const last = values.length - 1;
    const amount = values[last].value;

    let quantity = 0;
    let price = 0;

    if (values.length >= 3) {
      quantity = values[last - 2].value;
      price = values[last - 1].value;
    } else {
      price = values[last - 1].value;

      // Correct OCR values such as 14500 -> 145.00
      if (
        !values[last - 1].raw.includes(".") &&
        !values[last - 1].raw.includes(",") &&
        values[last - 1].raw.length >= 4
      ) {
        const correctedPrice = price / 100;
        const inferredQuantity = amount / correctedPrice;

        if (
          Number.isInteger(inferredQuantity) &&
          inferredQuantity > 0 &&
          inferredQuantity <= 10000
        ) {
          price = correctedPrice;
          quantity = inferredQuantity;
        }
      }

      // Infer quantity when only unit price and amount are present.
      if (!quantity) {
        const inferredQuantity = amount / price;

        if (
          Number.isInteger(inferredQuantity) &&
          inferredQuantity > 0 &&
          inferredQuantity <= 10000
        ) {
          quantity = inferredQuantity;
        }
      }
    }

    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > 10000 ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) return;

    // Product name is the text before the numeric columns.
    let name = line.substring(0, values[values.length - (values.length >= 3 ? 3 : 2)].index);

    // Remove category text.
    if (categoryMatch) {
      name = name.replace(categoryMatch[0], " ");
    }

    name = name
      .replace(/\s+/g, " ")
      .replace(/[|]+/g, " ")
      .trim();

    // Correct common OCR spelling mistakes.
    name = name
      .replace(/poracetamol/i, "Paracetamol")
      .replace(/cetikine/i, "Cetirizine")
      .replace(/coton\s*roll/i, "Cotton Roll")
      .replace(/wend\s*sanitizer/i, "Hand Sanitizer")
      .replace(/equipmeng/i, "Equipment")
      .replace(/ald/i, "Aid")
      .trim();

    if (name.length < 3 || !/[a-zA-Z]/.test(name)) return;

    rows.push({
      id: `${Date.now()}-${index}`,
      name,
      category,
      batch: "",
      manufacturer: "",
      purchasePrice: Number(price.toFixed(2)),
      sellingPrice: Number(price.toFixed(2)),
      quantity,
      minStock: 10,
      mfgDate: "",
      expiryDate: "",
      selected: true
    });
  });

  return rows;
};


  const handleBillUpload = async event => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image of the purchase bill.");
      return;
    }

    setBillName(file.name);
    setOcrRows([]);
    setOcrProgress(0);
    setShowOcrReview(true);
    setOcrLoading(true);

    try {
      const result = await Tesseract.recognize(
        file,
        "eng",
        {
          logger: message => {
            if (message.status === "recognizing text") {
              setOcrProgress(Math.round(message.progress * 100));
            }
          }
        }
      );
      console.log("RAW OCR TEXT:", result.data.text);
      const suggestions = parseBillLines(result.data.text);

      if (!suggestions.length) {
        alert(
          "Text was read, but product rows could not be identified reliably. Please try a clearer bill or enter products manually."
        );
      }

      setOcrRows(suggestions);
    } catch (error) {
      console.error("OCR failed:", error);
      alert("Unable to scan the bill. Please try another image.");
      setShowOcrReview(false);
    } finally {
      setOcrLoading(false);
    }
  };

  const updateOcrRow = (id, field, value) => {
    setOcrRows(previous =>
      previous.map(row =>
        row.id === id ? { ...row, [field]: value } : row
      )
    );
  };

  const confirmOcrProducts = () => {
    const selected = ocrRows.filter(row => row.selected);

    if (!selected.length) {
      alert("Select at least one product.");
      return;
    }

    const invalid = selected.some(row =>
      !row.name.trim() ||
      Number(row.quantity) <= 0 ||
      Number(row.purchasePrice) < 0 ||
      Number(row.sellingPrice) <= 0
    );

    if (invalid) {
      alert("Please correct the selected product details.");
      return;
    }

    const confirmed = selected.map(row => ({
      ...row,
      id: Date.now() + Math.random(),
      purchasePrice: Number(row.purchasePrice),
      sellingPrice: Number(row.sellingPrice),
      quantity: Number(row.quantity),
      minStock: Number(row.minStock)
    }));

    setProducts(previous => [...previous, ...confirmed]);
    setShowOcrReview(false);
    setOcrRows([]);

    alert(`${confirmed.length} products added to inventory after review.`);
  };

  const updateOcrField = (id, field, value) => {
    updateOcrRow(id, field, value);
  };

  return (
    <div className="inventory-page">

      <div className="inventory-heading">
        <div>
          <span className="inventory-tag">DEMO MEDICALS</span>
          <h1>Product Inventory</h1>
          <p>Manage all medical store products, stock and expiry.</p>
        </div>

        <div className="inventory-heading-actions">
          <label className="inventory-upload-btn">
            <Camera size={18} />
            Upload Bill / OCR
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleBillUpload}
              hidden
            />
          </label>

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
                <option key={category} value={category}>{category}</option>
              ))}
            <option value="Low Stock">Low Stock</option>
<option value="Out of Stock">Out of Stock</option>
<option value="Expiring Soon">Expiring Soon</option>
<option value="Expired">Expired</option>
<option value="Available">Available</option>
              <option value="Available">Available</option>
            </select>
          </div>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            

           
<thead>
  <tr>
    <th>Select</th>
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
  {ocrRows.map(row => (
    <tr key={row.id}>
      <td>
        <input
          type="checkbox"
          checked={row.selected}
          onChange={e => updateOcrField(row.id, "selected", e.target.checked)}
        />
      </td>

      <td>
        <input
          value={row.name || ""}
          onChange={e => updateOcrField(row.id, "name", e.target.value)}
        />
      </td>

      <td>
        <select
          value={row.category || "Other"}
          onChange={e => updateOcrField(row.id, "category", e.target.value)}
        >
          {categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </td>

      <td>
        <input
          value={row.batch || ""}
          placeholder="Batch No."
          onChange={e => updateOcrField(row.id, "batch", e.target.value)}
        />
      </td>

      <td>
        <input
          value={row.manufacturer || ""}
          placeholder="Manufacturer"
          onChange={e => updateOcrField(row.id, "manufacturer", e.target.value)}
        />
      </td>

      <td>
        <input
          type="date"
          value={row.mfgDate || ""}
          onChange={e => updateOcrField(row.id, "mfgDate", e.target.value)}
        />
      </td>

      <td>
        <input
          type="date"
          value={row.expiryDate || ""}
          onChange={e => updateOcrField(row.id, "expiryDate", e.target.value)}
        />
      </td>

      <td>
        <input
          type="number"
          min="1"
          value={row.quantity}
          onChange={e => updateOcrField(row.id, "quantity", e.target.value)}
        />
      </td>

      <td>
        <input
          type="number"
          min="0"
          step="0.01"
          value={row.purchasePrice}
          onChange={e => updateOcrField(row.id, "purchasePrice", e.target.value)}
        />
      </td>

      <td>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={row.sellingPrice}
          onChange={e => updateOcrField(row.id, "sellingPrice", e.target.value)}
        />
      </td>
    </tr>
  ))}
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

      {/* OCR Review Modal */}
      {showOcrReview && (
        <div className="inventory-modal-backdrop">
          <div className="inventory-modal ocr-review-modal">
            <div className="inventory-modal-header">
              <div>
                <h2>Purchase Bill OCR Review</h2>
                <p>{billName}</p>
              </div>
              <button onClick={() => setShowOcrReview(false)} aria-label="Close">
                <X />
              </button>
            </div>

            {ocrLoading ? (
              <div className="ocr-loading">
                <LoaderCircle className="ocr-spinner" size={38} />
                <h3>Scanning your bill...</h3>
                <p>OCR progress: {ocrProgress}%</p>
                <div className="ocr-progress">
                  <div style={{ width: `${ocrProgress}%` }} />
                </div>
              </div>
            ) : (
              <>
                <div className="ocr-notice">
                  <ScanLine size={20} />
                  Review every suggested field. OCR results may contain mistakes.
                </div>

                <div className="ocr-review-table-wrap">
                  <table className="ocr-review-table">
                    <thead>
                      <tr>
                        <th>Select</th>
                        <th>Product Name</th>
                        <th>Category</th>
                        <th>Quantity</th>
                        <th>Purchase Price</th>
                        <th>Selling Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ocrRows.map(row => (
                        <tr key={row.id}>
                          <td>
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={event =>
                                updateOcrRow(row.id, "selected", event.target.checked)
                              }
                            />
                          </td>
                          <td>
                            <input value={row.name} onChange={event => updateOcrField(row.id, "name", event.target.value)} />
                          </td>
                          <td>
                            <select value={row.category} onChange={event => updateOcrField(row.id, "category", event.target.value)}>
                              {categories.map(category => (
                                <option key={category}>{category}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input type="number" min="1" value={row.quantity} onChange={event => updateOcrField(row.id, "quantity", event.target.value)} />
                          </td>
                          <td>
                            <input type="number" min="0" step="0.01" value={row.purchasePrice} onChange={event => updateOcrField(row.id, "purchasePrice", event.target.value)} />
                          </td>
                          <td>
                            <input type="number" min="0.01" step="0.01" value={row.sellingPrice} onChange={event => updateOcrField(row.id, "sellingPrice", event.target.value)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {ocrRows.length === 0 && (
                  <div className="ocr-empty">
                    No product rows could be identified automatically.
                    You can close this window and add products manually.
                  </div>
                )}

                <p className="ocr-warning">
                  Batch numbers, expiry dates and brands are not reliably extracted in this prototype. Enter or correct them manually before adding products when applicable.
                </p>

                <div className="inventory-form-actions">
                  <button className="inventory-cancel" onClick={() => setShowOcrReview(false)}>
                    Cancel
                  </button>
                  <button
                    className="inventory-save"
                    onClick={confirmOcrProducts}
                    disabled={ocrRows.length === 0}
                  >
                    <CheckCircle size={17} /> Confirm & Add Selected Products
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default Inventory;
