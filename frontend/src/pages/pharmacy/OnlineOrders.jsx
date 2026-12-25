
import { useState } from "react";
import {
  Search,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Eye,
} from "lucide-react";
import "./OnlineOrders.css";

const initialOrders = [
  {
    id: "MN1001",
    customer: "Rahul Kumar",
    phone: "9876543210",
    date: "25 Dec 2026",
    type: "Home Delivery",
    address: "Chintamani, Karnataka",
    items: [
      { name: "Paracetamol 500mg", quantity: 2, price: 25 },
      { name: "Cetirizine 10mg", quantity: 1, price: 18 },
    ],
    total: 68,
    status: "Pending",
  },
  {
    id: "MN1002",
    customer: "Priya Sharma",
    phone: "9876501234",
    date: "25 Dec 2026",
    type: "Home Delivery",
    address: "Bengaluru, Karnataka",
    items: [
      { name: "Cotton Roll", quantity: 2, price: 22 },
    ],
    total: 44,
    status: "Accepted",
  },
  {
    id: "MN1003",
    customer: "Arun Kumar",
    phone: "9876512345",
    date: "25 Dec 2026",
    type: "Home Delivery",
    address: "Chintamani, Karnataka",
    items: [
      { name: "Digital Thermometer", quantity: 1, price: 145 },
    ],
    total: 145,
    status: "Delivered",
  },
];

function OnlineOrders() {
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const updateStatus = (id, status) => {
    setOrders((previous) =>
      previous.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );

    setSelectedOrder((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(search.toLowerCase()) ||
      order.customer.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || order.status === filter;

    return matchesSearch && matchesFilter;
  });

  const statusClass = (status) =>
    status.toLowerCase().replaceAll(" ", "-");

  return (
    <div className="online-orders">
      <div className="orders-heading">
        <div>
          <h2>Online Orders</h2>
          <p>Manage customer orders and delivery status.</p>
        </div>
        <div className="orders-total">
          <Package size={20} />
          {orders.length} Total Orders
        </div>
      </div>

      <div className="order-stats">
        {[
          ["Pending", "clock"],
          ["Accepted", "check"],
          ["Preparing", "package"],
          ["Delivered", "truck"],
        ].map(([status, icon]) => (
          <div className="order-stat" key={status}>
            <span>{status}</span>
            <strong>
              {orders.filter((o) => o.status === status).length}
            </strong>
          </div>
        ))}
      </div>

      <div className="orders-toolbar">
        <div className="orders-search">
          <Search size={18} />
          <input
            placeholder="Search order ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Pending", "Accepted", "Preparing",
            "Out for Delivery", "Delivered", "Rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="orders-list">
        {filteredOrders.length === 0 ? (
          <div className="no-orders">No orders found.</div>
        ) : (
          filteredOrders.map((order) => (
            <div className="order-card" key={order.id}>
              <div className="order-main">
                <div>
                  <strong>{order.id}</strong>
                  <h3>{order.customer}</h3>
                  <p>{order.phone} · {order.date}</p>
                </div>

                <span className={`order-status ${statusClass(order.status)}`}>
                  {order.status}
                </span>
              </div>

              <div className="order-info">
                <span>{order.items.length} product types</span>
                <strong>₹{order.total.toFixed(2)}</strong>
                <span>{order.type}</span>
              </div>

              <div className="order-actions">
                <button
                  className="view-order-btn"
                  onClick={() => setSelectedOrder(order)}
                >
                  <Eye size={16} /> View Details
                </button>

                {order.status === "Pending" && (
                  <>
                    <button
                      className="accept-order-btn"
                      onClick={() => updateStatus(order.id, "Accepted")}
                    >
                      <CheckCircle size={16} /> Accept
                    </button>
                    <button
                      className="reject-order-btn"
                      onClick={() => updateStatus(order.id, "Rejected")}
                    >
                      <XCircle size={16} /> Reject
                    </button>
                  </>
                )}

                {order.status === "Accepted" && (
                  <button
                    className="accept-order-btn"
                    onClick={() => updateStatus(order.id, "Preparing")}
                  >
                    Start Preparing
                  </button>
                )}

                {order.status === "Preparing" && (
                  <button
                    className="accept-order-btn"
                    onClick={() => updateStatus(order.id, "Out for Delivery")}
                  >
                    <Truck size={16} /> Dispatch
                  </button>
                )}

                {order.status === "Out for Delivery" && (
                  <button
                    className="accept-order-btn"
                    onClick={() => updateStatus(order.id, "Delivered")}
                  >
                    <CheckCircle size={16} /> Mark Delivered
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {selectedOrder && (
        <div className="order-modal-backdrop"
          onClick={() => setSelectedOrder(null)}>
          <div className="order-modal"
            onClick={(e) => e.stopPropagation()}>
            <button
              className="close-order-modal"
              onClick={() => setSelectedOrder(null)}
            >
              ×
            </button>

            <h2>Order Details</h2>
            <h3>{selectedOrder.id}</h3>
            <p><strong>Customer:</strong> {selectedOrder.customer}</p>
            <p><strong>Phone:</strong> {selectedOrder.phone}</p>
            <p><strong>Address:</strong> {selectedOrder.address}</p>
            <p><strong>Status:</strong> {selectedOrder.status}</p>

            <h3>Products</h3>
            {selectedOrder.items.map((item, index) => (
              <div className="modal-product" key={index}>
                <span>{item.name} × {item.quantity}</span>
                <strong>₹{item.price * item.quantity}</strong>
              </div>
            ))}

            <div className="modal-total">
              Total: ₹{selectedOrder.total.toFixed(2)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OnlineOrders;
