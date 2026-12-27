
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();

// Validate required environment variables
const requiredEnv = [
  "MONGO_URI",
  "JWT_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD"
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));

app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again later." }
});

// Account model
const accountSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  mobile: { type: String, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ["customer", "pharmacy"],
    required: true
  },
 
pharmacy: {
  pharmacyName: String,
  ownerName: String,
  licenseNumber: String,
  address: String,
  city: String,
state: String,
pincode: String,

location: {
  latitude: Number,
  longitude: Number
},
  settings: {
    openingTime: {
      type: String,
      default: "09:00"
    },
    closingTime: {
      type: String,
      default: "21:00"
    },
    notifications: {
      newOrders: { type: Boolean, default: true },
      lowStock: { type: Boolean, default: true },
      expiryAlerts: { type: Boolean, default: true }
    }
  }
},

  approvalStatus: {
    type: String,
    enum: ["not_required", "pending", "approved", "rejected"],
    default: "not_required"
  }
}, { timestamps: true });

const Account = mongoose.model("Account", accountSchema);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    items: [
      {
        productId: String,
        name: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        category: String,
        pharmacyId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Account",
          default: null,
        },
      },
    ],

    deliveryAddress: {
      name: { type: String, required: true },
      mobile: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      pincode: { type: String, required: true },
      notes: { type: String, default: "" },
    },

    subtotal: {
      type: Number,
      required: true,
    },

    deliveryFee: {
      type: Number,
      default: 0,
    },

    total: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "placed",
        "accepted",
        "rejected",
        "preparing",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      default: "placed",
    },
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);


// Password hashing
async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

// JWT creation
function createToken(account) {
  return jwt.sign(
    {
      id: account._id,
      role: account.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

// Authentication middleware
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Login required." });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role === "admin") {
      req.user = { role: "admin" };
      return next();
    }

    const account = await Account.findById(decoded.id);

    if (!account || account.role !== decoded.role) {
      return res.status(401).json({ message: "Invalid account." });
    }

    if (
      account.role === "pharmacy" &&
      account.approvalStatus !== "approved"
    ) {
      return res.status(403).json({
        message: `Pharmacy account is ${account.approvalStatus}.`,
        approvalStatus: account.approvalStatus
      });
    }

    req.user = account;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
  }
}

// Role protection
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied." });
    }
    next();
  };
}

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MediNow API is running"
  });
});

// Customer registration
app.post("/api/auth/register/customer", authLimiter, async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await Account.findOne({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const account = await Account.create({
      name,
      email: normalizedEmail,
      mobile,
      password: await hashPassword(password),
      role: "customer",
      approvalStatus: "not_required"
    });

    res.status(201).json({
      message: "Customer registered successfully.",
      token: createToken(account),
      user: {
        id: account._id,
        name: account.name,
        email: account.email,
        role: account.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Customer registration failed." });
  }
});

// Pharmacy registration
app.post("/api/auth/register/pharmacy", authLimiter, async (req, res) => {
  try {
    const {
  pharmacyName,
  ownerName,
  email,
  mobile,
  password,
  licenseNumber,
  address,
  city,
  state,
  pincode
} = req.body;

    if (
      !pharmacyName || !ownerName || !email ||
      !password || !licenseNumber || !address
    ) {
      return res.status(400).json({
        message: "Please complete all required pharmacy details."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await Account.findOne({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const account = await Account.create({
      name: ownerName,
      email: normalizedEmail,
      mobile,
      password: await hashPassword(password),
      role: "pharmacy",
      
        pharmacy: {
          pharmacyName,
          ownerName,
          licenseNumber,
          address,
          city,
          state,
          pincode,
          location: {
    latitude: null,
    longitude: null
  }
},
      approvalStatus: "pending"
    });

    res.status(201).json({
      message: "Registration submitted. Await Admin approval.",
      approvalStatus: account.approvalStatus
    });
  } catch (error) {
    res.status(500).json({ message: "Pharmacy registration failed." });
  }
});


// Login: customer, pharmacy or Admin through Pharmacy sign-in
app.post("/api/auth/login", authLimiter, async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({
        message: "Email, password and account type are required."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!["customer", "pharmacy"].includes(role)) {
      return res.status(400).json({
        message: "Invalid account type."
      });
    }

    // Admin login is available through the Pharmacy tab.
    if (
      role === "pharmacy" &&
      normalizedEmail === process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      if (password !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({
          message: "Invalid login credentials."
        });
      }

      const token = jwt.sign(
        { role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      return res.json({
        success: true,
        message: "Admin login successful.",
        token,
        user: {
          name: process.env.ADMIN_NAME || "MediNow Admin",
          email: process.env.ADMIN_EMAIL,
          role: "admin"
        }
      });
    }

    // Normal customer and pharmacy login.
    const account = await Account.findOne({
      email: normalizedEmail,
      role
    });

    if (
      !account ||
      !(await bcrypt.compare(password, account.password))
    ) {
      return res.status(401).json({
        message: "Invalid login credentials."
      });
    }

    if (
      role === "pharmacy" &&
      account.approvalStatus !== "approved"
    ) {
      return res.status(403).json({
        message: `Your pharmacy registration is ${account.approvalStatus}.`,
        approvalStatus: account.approvalStatus
      });
    }

    return res.json({
      success: true,
      message: "Login successful.",
      token: createToken(account),
      user: {
        id: account._id,
        name: account.name,
        email: account.email,
        role: account.role,
        pharmacy: account.pharmacy
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed."
    });
  }
});


// Current logged-in user
app.get("/api/auth/me", authenticate, (req, res) => {
  if (req.user.role === "admin") {
    return res.json({
      user: {
        name: process.env.ADMIN_NAME || "MediNow Admin",
        email: process.env.ADMIN_EMAIL,
        role: "admin"
      }
    });
  }

  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      pharmacy: req.user.pharmacy
    }
  });
});

// Admin: list pending pharmacy registrations
app.get(
  "/api/admin/pharmacies",
  authenticate,
  allowRoles("admin"),
  async (req, res) => {
    const pharmacies = await Account.find({
      role: "pharmacy",
      approvalStatus: "pending"
    }).select("-password");

    res.json({ pharmacies });
  }
);

// Admin: approve or reject a pharmacy
app.patch(
  "/api/admin/pharmacies/:id/status",
  authenticate,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Status must be approved or rejected."
        });
      }

      const pharmacy = await Account.findOneAndUpdate(
        {
          _id: req.params.id,
          role: "pharmacy"
        },
        { approvalStatus: status },
        { new: true }
      ).select("-password");

      if (!pharmacy) {
        return res.status(404).json({
          message: "Pharmacy account not found."
        });
      }

      res.json({
        message: `Pharmacy ${status} successfully.`,
        pharmacy
      });
    } catch {
      res.status(400).json({
        message: "Unable to update pharmacy status."
      });
    }
  }
);

app.post(
  "/api/orders",
  authenticate,
  allowRoles("customer"),
  async (req, res) => {
    try {
      const { items, deliveryAddress } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Your cart is empty.",
        });


app.get(
  "/api/orders/my-orders",
  authenticate,
  allowRoles("customer"),
  async (req, res) => {
    try {
      const orders = await Order.find({
        customer: req.user._id,
      }).sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to fetch your orders.",
      });

app.get(
  "/api/orders/:id",
  authenticate,
  allowRoles("customer"),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID.",
        });
      }

      const order = await Order.findOne({
        _id: req.params.id,
        customer: req.user._id,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      res.json({
        success: true,
        order,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to fetch order details.",
      });
    }
  }
);

    }
  }
);

      }

      const requiredFields = [
        "name",
        "mobile",
        "address",
        "city",
        "pincode",
      ];

      if (
        !deliveryAddress ||
        requiredFields.some(
          (field) =>
            !String(deliveryAddress[field] || "").trim()
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide complete delivery details.",
        });
      }

      const cleanItems = items.map((item) => {
        const price = Number(item.price);
        const quantity = Number(item.quantity);

        if (
          !item.name ||
          !Number.isFinite(price) ||
          price <= 0 ||
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          quantity > 100
        ) {
          throw new Error("Invalid medicine or quantity.");
        }

        return {
          productId: String(item.productId || ""),
          name: String(item.name).trim(),
          price,
          quantity,
          category: String(item.category || ""),
          pharmacyId: null,
        };
      });

      const subtotal = cleanItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      const deliveryFee = 0;
      const total = subtotal + deliveryFee;

      const order = await Order.create({
        orderNumber: `MN-${Date.now()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        customer: req.user._id,
        items: cleanItems,
        deliveryAddress,
        subtotal,
        deliveryFee,
        total,
        status: "placed",
      });

      return res.status(201).json({
        success: true,
        message: "Order placed successfully!",
        order,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Unable to place order.",
      });
    }
  }
);


app.get(
  "/api/orders/my-orders",
  authenticate,
  allowRoles("customer"),
  async (req, res) => {
    try {
      const orders = await Order.find({
        customer: req.user._id,
      }).sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to fetch your orders.",
      });
    }
  }
);

app.get(
  "/api/orders/:id",
  authenticate,
  allowRoles("customer"),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID.",
        });
      }

      const order = await Order.findOne({
        _id: req.params.id,
        customer: req.user._id,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }

      res.json({ success: true, order });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to fetch order details.",
      });
    }
  }
);

app.put(
  "/api/pharmacy/settings",
  authenticate,
  allowRoles("pharmacy"),
  async (req, res) => {
    try {
      const {
  pharmacyName,
  ownerName,
  phone,
  address,
  city,
  state,
  pincode,
  location,
  openingTime,
  closingTime,
  newOrders,
  lowStock,
  expiryAlerts,
} = req.body;

      if (
        !pharmacyName?.trim() ||
        !ownerName?.trim() ||
        !phone?.trim() ||
        !address?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please complete all pharmacy profile fields.",
        });
      }

      const account = await Account.findByIdAndUpdate(
        req.user._id,
        {
          $set: {
            "pharmacy.pharmacyName": pharmacyName.trim(),
            "pharmacy.ownerName": ownerName.trim(),
            "mobile": phone.trim(),
            "pharmacy.address": address.trim(),
            "pharmacy.settings.openingTime": openingTime || "09:00",
            "pharmacy.settings.closingTime": closingTime || "21:00",
            "pharmacy.settings.notifications.newOrders": newOrders !== false,
            "pharmacy.settings.notifications.lowStock": lowStock !== false,
            "pharmacy.settings.notifications.expiryAlerts": expiryAlerts !== false,
          },
        },
        { new: true, runValidators: true }
      );

      res.json({
        success: true,
        message: "Pharmacy settings saved successfully!",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to save pharmacy settings.",
      });
    }
  }
);


app.get(
  "/api/pharmacy/settings",
  authenticate,
  allowRoles("pharmacy"),
  async (req, res) => {
    try {
      const account = await Account.findById(req.user.id);

      if (!account) {
        return res.status(404).json({
          success: false,
          message: "Pharmacy account not found."
        });
      }

      const pharmacy = account.pharmacy || {};
      const settings = pharmacy.settings || {};
      const notifications = settings.notifications || {};

      res.json({
        success: true,
        settings: {
          pharmacyName: pharmacy.pharmacyName || "",
          ownerName: pharmacy.ownerName || "",
          email: account.email || "",
          phone: account.mobile || "",
          address: pharmacy.address || "",
          city: pharmacy.city || "",
          state: pharmacy.state || "",
          pincode: pharmacy.pincode || "",

          location: {
            latitude: pharmacy.location?.latitude ?? null,
            longitude: pharmacy.location?.longitude ?? null
          },

          openingTime: settings.openingTime || "09:00",
          closingTime: settings.closingTime || "21:00",

          newOrders: notifications.newOrders !== false,
          lowStock: notifications.lowStock !== false,
          expiryAlerts: notifications.expiryAlerts !== false
        }
      });

    } catch (error) {
      console.error("Pharmacy settings fetch error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch pharmacy settings."
      });
    }
  }
);

app.put(
  "/api/pharmacy/settings",
  authenticate,
  allowRoles("pharmacy"),
  async (req, res) => {
    try {
      const {
        pharmacyName,
        ownerName,
        phone,
        address,
        openingTime,
        closingTime,
        newOrders,
        lowStock,
        expiryAlerts,
      } = req.body;

      if (
        !pharmacyName?.trim() ||
        !ownerName?.trim() ||
        !phone?.trim() ||
        !address?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please complete all pharmacy profile fields.",
        });
      }

      await Account.findByIdAndUpdate(
        req.user._id,
        {
          $set: {
            "pharmacy.pharmacyName": pharmacyName.trim(),
            "pharmacy.ownerName": ownerName.trim(),
            mobile: phone.trim(),
            "pharmacy.address": address.trim(),
            "pharmacy.city": city.trim(),
            "pharmacy.state": state.trim(),
            "pharmacy.pincode": pincode.trim(),

            "pharmacy.location.latitude": location?.latitude ?? null,
            "pharmacy.location.longitude": location?.longitude ?? null,
            "pharmacy.settings.openingTime": openingTime || "09:00",
            "pharmacy.settings.closingTime": closingTime || "21:00",
            "pharmacy.settings.notifications.newOrders": newOrders !== false,
            "pharmacy.settings.notifications.lowStock": lowStock !== false,
            "pharmacy.settings.notifications.expiryAlerts": expiryAlerts !== false,
          },
        },
        { new: true, runValidators: true }
      );

      res.json({
        success: true,
        message: "Pharmacy settings saved successfully!",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to save pharmacy settings.",
      });
    }
  }
);



// Batch-level stock and purchase records for each pharmacy account.
const pharmacyProductSchema = new mongoose.Schema({
  pharmacyId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },
  name: { type: String, required: true, trim: true },
  normalizedName: { type: String, required: true, trim: true, lowercase: true },
  category: { type: String, default: "Other" },
  batch: { type: String, default: "" },
  manufacturer: { type: String, default: "" },
  mfgDate: { type: String, default: "" },
  expiryDate: { type: String, default: "" },
  purchasePrice: { type: Number, default: 0, min: 0 },
  sellingPrice: { type: Number, default: 0, min: 0 },
  quantity: { type: Number, default: 0, min: 0 },
  minStock: { type: Number, default: 10, min: 0 },
}, { timestamps: true });
pharmacyProductSchema.index({ pharmacyId: 1, normalizedName: 1, batch: 1, expiryDate: 1 }, { unique: true });
const PharmacyProduct = mongoose.model("PharmacyProduct", pharmacyProductSchema);

// Assign inventory categories consistently from the product name.
function inferProductCategory(name = "") {
  const value = String(name).toLowerCase();
  if (/thermometer|bp monitor|blood pressure monitor|glucometer|nebulizer|oximeter|weighing scale/.test(value)) return "Medical Equipment";
  if (/baby|infant|diaper|nappy|baby lotion|baby powder|baby shampoo/.test(value)) return "Baby Care";
  if (/sanitizer|handwash|hand wash|soap|shampoo|toothpaste|toothbrush|skin cream|moistur/.test(value)) return "Personal Care";
  if (/face mask|mask|disinfect|surface cleaner|sanitary|cotton roll|gauze|bandage|adhesive tape|first aid/.test(value)) return "Hygiene Products";
  if (/vitamin|multivitamin|calcium|protein supplement|health supplement| ors |ors powder|electrolyte/.test(` ${value} `)) return "Health Supplements";
  if (/cotton|bandage|gauze|dressing|plaster|antiseptic/.test(value)) return "First Aid";
  if (/tablet|tab\b|capsule|cap\b|syrup|suspension|injection|ointment|cream|drops|medicine|paracetamol|amoxicillin|cetirizine|omeprazole|azithromycin|metformin|amlodipine|ondansetron|dolo/.test(value)) return "Medicines";
  return "Other";
}


const purchaseBillSchema = new mongoose.Schema({
  pharmacyId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },
  supplier: { type: String, required: true, trim: true },
  invoice: { type: String, required: true, trim: true },
  billDate: { type: String, default: "" },
  amount: { type: Number, required: true, min: 0 },
  items: { type: Number, required: true, min: 1 },
}, { timestamps: true });
purchaseBillSchema.index({ pharmacyId: 1, invoice: 1 }, { unique: true });
const PurchaseBill = mongoose.model("PurchaseBill", purchaseBillSchema);



// Pharmacy stock list.
app.get("/api/pharmacy/inventory", authenticate, allowRoles("pharmacy"), async (req, res) => {
  try {
    const existingProducts = await PharmacyProduct.find({ pharmacyId: req.user._id });
    // Repair old records that were previously saved with the generic "Other" category.
    for (const product of existingProducts) {
      if (!product.category || product.category === "Other") {
        const inferredCategory = inferProductCategory(product.name);
        if (inferredCategory !== "Other") {
          product.category = inferredCategory;
          await product.save();
        }
      }
    }
    const products = await PharmacyProduct.find({ pharmacyId: req.user._id }).sort({ name: 1, batch: 1 }).lean();
    res.json({ success: true, products: products.map(p => ({ ...p, id: String(p._id) })) });
  } catch (error) {
    console.error("Inventory fetch error:", error);
    res.status(500).json({ success: false, message: "Unable to fetch pharmacy inventory." });
  }
});

// Saved supplier invoices.
app.get("/api/pharmacy/purchases", authenticate, allowRoles("pharmacy"), async (req, res) => {
  try {
    const bills = await PurchaseBill.find({ pharmacyId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, bills: bills.map(b => ({
      id: String(b._id), supplier: b.supplier, invoice: b.invoice,
      date: b.billDate || b.createdAt.toISOString().slice(0, 10),
      amount: b.amount, status: "Verified", items: b.items
    })) });
  } catch (error) {
    console.error("Purchase history error:", error);
    res.status(500).json({ success: false, message: "Unable to fetch purchase history." });
  }
});

// Confirm one invoice and increment stock only in its matching batch.
app.post("/api/pharmacy/purchases", authenticate, allowRoles("pharmacy"), async (req, res) => {
  let bill;
  try {
    const supplier = String(req.body.supplier || "").trim();
    const invoice = String(req.body.invoice || "").trim();
    const billDate = String(req.body.billDate || "").trim();
    if (!supplier || !invoice || !Array.isArray(req.body.items) || !req.body.items.length) {
      return res.status(400).json({ success: false, message: "Supplier, invoice number and products are required." });
    }
    const items = req.body.items.map(item => ({
      name: String(item.name || "").trim(),
      normalizedName: String(item.name || "").trim().toLowerCase(),
      category: (String(item.category || "Other").trim() === "Other" ? inferProductCategory(item.name) : String(item.category).trim()),
      batch: String(item.batch || "").trim().toUpperCase(),
      manufacturer: String(item.manufacturer || "").trim(),
      mfgDate: String(item.mfgDate || ""),
      expiryDate: String(item.expiryDate || ""),
      quantity: Number(item.quantity),
      purchasePrice: Number(item.purchasePrice),
      sellingPrice: Number(item.sellingPrice),
      minStock: Number(item.minStock ?? 10)
    }));
    if (items.some(i => !i.name || !Number.isInteger(i.quantity) || i.quantity <= 0 ||
      !Number.isFinite(i.purchasePrice) || i.purchasePrice < 0 ||
      !Number.isFinite(i.sellingPrice) || i.sellingPrice < 0 ||
      !Number.isFinite(i.minStock) || i.minStock < 0)) {
      return res.status(400).json({ success: false, message: "One or more product details are invalid." });
    }

    const amount = items.reduce((sum, i) => sum + i.quantity * i.purchasePrice, 0);
    bill = await PurchaseBill.create({ pharmacyId: req.user._id, supplier, invoice, billDate, amount, items: items.length });

    for (const item of items) {
      await PharmacyProduct.findOneAndUpdate(
        { pharmacyId: req.user._id, normalizedName: item.normalizedName, batch: item.batch, expiryDate: item.expiryDate },
        {
          $setOnInsert: {
            pharmacyId: req.user._id, name: item.name, normalizedName: item.normalizedName,
            batch: item.batch, expiryDate: item.expiryDate, mfgDate: item.mfgDate
          },
          $set: {
            manufacturer: item.manufacturer, category: item.category,
            purchasePrice: item.purchasePrice, sellingPrice: item.sellingPrice, minStock: item.minStock
          },
          $inc: { quantity: item.quantity }
        },
        { upsert: true, new: true, runValidators: true }
      );
    }
    const products = await PharmacyProduct.find({ pharmacyId: req.user._id }).sort({ name: 1, batch: 1 }).lean();
    res.status(201).json({
      success: true,
      bill: { id: String(bill._id), supplier, invoice, date: billDate, amount, status: "Verified", items: items.length },
      products: products.map(p => ({ ...p, id: String(p._id) }))
    });
  } catch (error) {
    if (bill) await PurchaseBill.deleteOne({ _id: bill._id }).catch(() => {});
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This invoice number has already been confirmed for this pharmacy." });
    console.error("Purchase save error:", error);
    res.status(500).json({ success: false, message: "Unable to save purchase and update stock." });
  }
});


// Start server after MongoDB connects
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully");

    app.listen(process.env.PORT || 5000, () => {
      console.log(
        `MediNow server running on port ${process.env.PORT || 5000}`
      );
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
