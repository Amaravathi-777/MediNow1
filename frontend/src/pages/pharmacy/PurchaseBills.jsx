import CameraCapture from "../../components/CameraCapture";
import { Camera } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import {
  Upload,
  FileText,
  Search,
  Trash2,
  Eye,
  CheckCircle,
  Clock,
  X,
} from "lucide-react";
import "./PurchaseBills.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const initialBills = [];

function normalizePurchaseExpiry(value) {
  if (!value) return "";
  const match = value.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[- ](20\d{2})/i);
  if (!match) return "";
  const months = { jan:"01",feb:"02",mar:"03",apr:"04",may:"05",jun:"06",jul:"07",aug:"08",sep:"09",oct:"10",nov:"11",dec:"12" };
  const month = months[match[1].slice(0,3).toLowerCase()];
  const lastDay = new Date(Number(match[2]), Number(month), 0).getDate();
  return `${match[2]}-${month}-${String(lastDay).padStart(2,"0")}`;
}

function PurchaseBills({ products, setProducts }) {
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const [bills, setBills] = useState(initialBills);
  const [selectedFile, setSelectedFile] = useState(null);
  const [supplier, setSupplier] = useState("");
  const [invoice, setInvoice] = useState("");
  const [billDate, setBillDate] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [items, setItems] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [showCamera, setShowCamera] = useState(false);

  const [savingPurchase, setSavingPurchase] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("medinow_token");
    if (!token) return;
    fetch("${API}/api/pharmacy/purchases", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load purchases");
        if (Array.isArray(data.bills)) setBills(data.bills);
      })
      .catch(error => console.error("Purchase history loading error:", error));
  }, []);

  const handleFile = (file) => {
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

    if (!allowed.includes(file.type)) {
      setMessage("Please upload a JPG, PNG, WEBP or PDF file.");
      return;
    }

    setSelectedFile(file);
    setMessage("");
    setItems([]);
  };


const processBill = async () => {
  if (!selectedFile) {
    setMessage("Please select a purchase bill first.");
    return;
  }

  if (selectedFile.type === "application/pdf") {
    setMessage("Please upload a JPG, PNG or WEBP bill image.");
    return;
  }

  setProcessing(true);
  setMessage("");
  setItems([]);

  try {
    const Tesseract = (await import("tesseract.js")).default;
    const result = await Tesseract.recognize(selectedFile, "eng");

    const text = result.data.text || "";

    console.log("FULL OCR TEXT:", text);
    console.log("OCR CONFIDENCE:", result.data.confidence);

    // Automatically identify invoice details where possible
    const invoiceMatch = text.match(
      /Invoice No\.?\s*[:©]?\s*([A-Z0-9-]+)/i
    );

    if (invoiceMatch) {
      setInvoice(invoiceMatch[1]);
    }

    const supplierMatch = text.match(
      /(?:HealthPlus Distributors|Demo Pharma Distributors)/i
    );

    if (supplierMatch) {
      setSupplier(supplierMatch[0]);
    }

    const dateMatch = text.match(
      /Invoice Date\s*[: ]+\s*(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{4})/i
    );

    if (dateMatch) {
      const months = {
        jan: "01", feb: "02", mar: "03",
        apr: "04", may: "05", jun: "06",
        jul: "07", aug: "08", sep: "09",
        oct: "10", nov: "11", dec: "12"
      };

      const month = months[dateMatch[2].toLowerCase()];

      if (month) {
        setBillDate(
          `${dateMatch[3]}-${month}-${dateMatch[1].padStart(2, "0")}`
        );
      }
    }

    const rows = text
      .split(/\n/)
      .map(line => line.trim())
      .filter(Boolean);

    const extracted = [];

    rows.forEach((line, index) => {
      // Find medicine/product batch number
      const batchMatch = line.match(
        /\b[A-Z]{2,6}\d{3,6}\b/i
      );

      if (!batchMatch) return;

      const batch = batchMatch[0];
      const batchPosition = line.indexOf(batch);

      // Remove OCR table borders and the serial-number column before the
      // medicine name. OCR commonly returns rows like "| 6 | Amlodipine...".
      const name = line
        .slice(0, batchPosition)
        .replace(/^\s*(?:[|¦]\s*)*\d{1,3}\s*(?:[|¦.)-]\s*)+/, "")
        .replace(/^[|¦\s]+/, "")
        .replace(/[|¦:,-]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();

      // Find expiry date after batch number
      const afterBatch = line.slice(
        batchPosition + batch.length
      );

      const expiryMatch = afterBatch.match(
        /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[- ](20\d{2})\b/i
      );

      // Find quantity and unit
      const quantityMatch = line.match(
        /\b(\d+)\s*(Strips?|Bottles?|Packs?|Pieces?|Rolls?)\b/i
      );

      // Find decimal currency values
      const moneyMatches = [
        ...line.matchAll(
          /(\d[\d,]*\.\d{2})/g
        )
      ];

      // Require batch, expiry, quantity and amount
      if (
        !expiryMatch ||
        !quantityMatch ||
        moneyMatches.length < 2
      ) {
        console.log("ROW NEEDS REVIEW:", line);
        return;
      }

      const quantity = Number(quantityMatch[1]);

      const unitPrice = Number(
        moneyMatches[moneyMatches.length - 2][1]
          .replace(/,/g, "")
      );

      const amount = Number(
        moneyMatches[moneyMatches.length - 1][1]
          .replace(/,/g, "")
      );

      extracted.push({
        id: Date.now() + index,
        name: name,
        batch: batch,
        expiryDate: normalizePurchaseExpiry(expiryMatch[0]),
        quantity: quantity,
        unit: quantityMatch[2],
        unitPrice: unitPrice,
        amount: amount,
        needsReview: !name
      });
    });

    if (extracted.length === 0) {
      setMessage(
        "No product rows detected. Please check the image quality or enter products manually."
      );
    } else {
      setItems(extracted);

      const missingNames = extracted.filter(
        item => !item.name
      ).length;

      setMessage(
        `${extracted.length} product rows extracted successfully. ` +
        `${missingNames} product name(s) need manual correction. Verify all details before adding stock.`
      );
    }

  } catch (error) {
    console.error("Bill extraction error:", error);

    setMessage(
      "Bill extraction failed. Please try a clearer image."
    );

  } finally {
    setProcessing(false);
  }
};

  const updateItem = (id, field, value) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, [field]: ["name", "batch", "expiryDate", "manufacturer"].includes(field) ? value : Number(value) }
          : item
      )
    );
  };

  const addManualItem = () => {
    setItems((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: "",
        quantity: 1,
        batch: "",
        expiryDate: "",
        manufacturer: "",
        unitPrice: 0,
        amount: 0,
      },
    ]);
  };

  const removeItem = (id) => {
    setItems((previous) => previous.filter((item) => item.id !== id));
  };

  const confirmPurchase = async () => {
    if (!supplier.trim() || !invoice.trim() || !items.length) {
      setMessage("Enter supplier, invoice number and at least one product.");
      return;
    }
    if (items.some(item =>
      !item.name.trim() || !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) <= 0 || !Number.isFinite(Number(item.unitPrice)) ||
      Number(item.unitPrice) < 0
    )) {
      setMessage("Please check all product names, quantities and prices.");
      return;
    }
    const token = localStorage.getItem("medinow_token");
    if (!token) {
      setMessage("Please sign in again. Your session token was not found.");
      return;
    }

    setSavingPurchase(true);
    setMessage("");
    try {
      const response = await fetch("${API}/api/pharmacy/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          supplier: supplier.trim(), invoice: invoice.trim(), billDate,
          items: items.map(item => ({
            name: item.name.trim(), category: item.category || "Other",
            batch: (item.batch || "").trim().toUpperCase(),
            manufacturer: item.manufacturer || "", expiryDate: item.expiryDate || "",
            mfgDate: item.mfgDate || "", quantity: Number(item.quantity),
            purchasePrice: Number(item.unitPrice),
            sellingPrice: Number(item.sellingPrice || item.unitPrice),
            minStock: Number(item.minStock || 10)
          }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Purchase could not be saved.");
      if (Array.isArray(data.products)) setProducts(data.products);
      setBills(previous => [data.bill, ...previous.filter(b => b.invoice !== data.bill.invoice)]);
      setItems([]);
      setSelectedFile(null);
      setSupplier("");
      setInvoice("");
      setMessage("Purchase saved successfully. Inventory stock has been updated.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      setMessage(error.message || "Unable to save purchase.");
    } finally {
      setSavingPurchase(false);
    }
  };

  const totalPurchases = bills.reduce((sum, bill) => sum + bill.amount, 0);

  return (
    <div className="purchase-bills">
      <div className="purchase-heading">
        <div>
          <h2>Purchase Bills</h2>
          <p>Upload supplier bills and update pharmacy stock.</p>
        </div>
        <div className="purchase-total">
          Total Purchases: ₹{totalPurchases.toFixed(2)}
        </div>
      </div>

      
        
<section className="bill-upload-card">
  <h3><Upload size={19} /> Upload Purchase Bill</h3>
  <p>Choose a bill from your device or capture a photo.</p>

  <div className="bill-upload-options">
    <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
        />
    <button
        type="button"
        className="upload-option-btn"
        onClick={() => setShowCamera(true)}
        >
        <Camera size={22} />
        <strong>Open Camera</strong>
        <span>Capture purchase bill directly</span>
        </button>

    <button
      type="button"
      className="upload-option-btn"
      onClick={() => fileInputRef.current?.click()}
    >
      <FileText size={22} />
      <strong>Upload Bill File</strong>
      <span>PDF, JPG, PNG, WEBP</span>
    </button>

    
  </div>

  {selectedFile && (
    <div className="selected-file">
      <FileText size={18} />
      {selectedFile.name}
      <button
        onClick={() => {
          setSelectedFile(null);
          setItems([]);
          if (fileInputRef.current) fileInputRef.current.value = "";
          if (photoInputRef.current) photoInputRef.current.value = "";
        }}
      >
        <X size={16} />
      </button>
    </div>
  )}

  <button
    className="process-bill-btn"
    onClick={processBill}
    disabled={processing || !selectedFile}
  >
    {processing ? "Reading Bill..." : "Extract Bill Details"}
  </button>
</section>


      {message && <div className="purchase-message">{message}</div>}

      <section className="bill-details-card">
        <h3>Supplier Details</h3>

        <div className="purchase-form-grid">
          <label>
            Supplier Name
            <input
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="Enter supplier name"
            />
          </label>

          <label>
            Invoice Number
            <input
              value={invoice}
              onChange={(e) => setInvoice(e.target.value)}
              placeholder="Enter invoice number"
            />
          </label>

          <label>
            Bill Date
            <input
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="bill-details-card">
        <div className="purchase-items-heading">
          <h3>Extracted Product Details</h3>
          <button onClick={addManualItem}>+ Add Product Manually</button>
        </div>

        {items.length === 0 ? (
          <p className="empty-purchase">No products added yet. Upload a bill or add products manually.</p>
        ) : (
          <div className="purchase-table-wrap">
            <table className="purchase-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch Number</th>
                  <th>Expiry Date</th>
                  <th>Quantity</th>
                  <th>Unit Price (₹)</th>
                  <th>Amount (₹)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <input
                        value={item.name}
                        onChange={(e) => updateItem(item.id, "name", e.target.value)}
                      />
                    </td>
                    <td><input value={item.batch || ""} placeholder="Batch no." onChange={(e) => updateItem(item.id, "batch", e.target.value)} /></td>
                    <td><input type="date" value={item.expiryDate || ""} onChange={(e) => updateItem(item.id, "expiryDate", e.target.value)} /></td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(item.id, "unitPrice", e.target.value)}
                      />
                    </td>
                    <td>₹{(item.quantity * item.unitPrice).toFixed(2)}</td>
                    <td>
                      <button
                        className="remove-purchase-item"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {items.length > 0 && (
          <>
            <div className="purchase-grand-total">
              Grand Total: ₹{items.reduce(
                (sum, item) => sum + item.quantity * item.unitPrice, 0
              ).toFixed(2)}
            </div>

            <button className="confirm-purchase-btn" onClick={confirmPurchase} disabled={savingPurchase}>
              <CheckCircle size={18} /> {savingPurchase ? "Saving..." : "Verify & Add Stock"}
            </button>
          </>
        )}
      </section>

      <section className="bill-details-card">
        <h3>Purchase History</h3>

        <div className="purchase-history-list">
          {bills.map((bill) => (
            <div className="purchase-history-row" key={bill.id}>
              <div>
                <strong>{bill.invoice}</strong>
                <p>{bill.supplier} · {bill.date}</p>
                <span>{bill.items} product types</span>
              </div>
              <div className="purchase-history-right">
                <strong>₹{bill.amount.toFixed(2)}</strong>
                <span className="verified-bill">
                  <CheckCircle size={14} /> {bill.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
            {showCamera && (
        <CameraCapture
          onCapture={(file) => {
            handleFile(file);
            setShowCamera(false);
          }}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}

export default PurchaseBills;
