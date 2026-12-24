

// Features : Vendor Dashboard · move the shop's orders along
// Owner : 2416443 @ Dinie
// component : this allow vendors to view and manage their shop's orders, including updating order statuses and viewing order details.
// Order Chat integration: 2410509 · Vendor access to individual order conversations

import { useState } from "react";
import { Link } from "react-router";
import { Loading } from "../../components/Status.jsx";
import { setOrderStatus } from "../../services/orders.js";
import { useShopOrders } from "./useShopOrders.js";

const STATUS_LABELS = {
  placed: "Placed",
  preparing: "Preparing",
  ready: "Ready for pickup",
  collected: "Collected",
  cancelled: "Cancelled",
};

// The one button for each stage: placed → preparing → ready → collected.
const NEXT_STEP = {
  placed: { status: "preparing", label: "Start preparing" },
  preparing: { status: "ready", label: "Mark ready" },
  ready: { status: "collected", label: "Mark collected" },
};

const ACTIVE = ["placed", "preparing", "ready"];

function OrderManager({ shop, uid }) {
  const { orders, loading, error } = useShopOrders(shop.id, uid);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  async function changeStatus(order, status) {
    if (busyId) return;
    setActionError("");
    setBusyId(order.id);
    try {
      await setOrderStatus(order.id, status);
    } catch (err) {
      setActionError(err.message || "Could not update the order.");
    } finally {
      setBusyId(null);
    }
  }

  function handleCancel(order) {
    if (!window.confirm(`Cancel the order from ${order.customerName}?`)) return;
    changeStatus(order, "cancelled");
  }

  function renderOrder(order) {
    const next = NEXT_STEP[order.status];

    return (
      <li key={order.id} className="card">
        <p className="cart-name">
          {order.customerName}{" "}
          <span className={`status order-${order.status}`}>
            {STATUS_LABELS[order.status] || order.status}
          </span>
        </p>

        <p className="muted">
          Pickup {order.pickupTime} · Mahallah {order.mahallah}
          {order.createdAt?.toDate &&
            ` · ordered ${order.createdAt.toDate().toLocaleString()}`}
        </p>

        <p className="muted">
          {order.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}
        </p>

        <p className="price">RM {Number(order.total).toFixed(2)}</p>

        {/* Order Chat · 2410509: compact button for this order's conversation. */}
        <Link
          to={`/orders/${order.id}/chat`}
          className="btn btn-outline"
          style={{
            display: "inline-block",
            padding: "6px 12px",
            fontSize: "13px",
            marginTop: "8px",
          }}
        >
          Chat about this order
        </Link>

        {next && (
          <div className="dash-actions">
            <button
              type="button"
              className="btn"
              disabled={busyId === order.id}
              onClick={() => changeStatus(order, next.status)}
            >
              {next.label}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={busyId === order.id}
              onClick={() => handleCancel(order)}
            >
              Cancel order
            </button>
          </div>
        )}
      </li>
    );
  }

  if (loading) return <Loading />;

  if (error)
    return (
      <p className="card error" role="alert">
        Could not load orders: {error}
      </p>
    );

  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const past = orders.filter((o) => !ACTIVE.includes(o.status));

  return (
    <div>
      {actionError && (
        <p className="card error" role="alert">
          {actionError}
        </p>
      )}

      <h3 className="section-title">Active orders ({active.length})</h3>

      {active.length === 0 ? (
        <p className="muted">
          No active orders. New orders appear here by themselves.
        </p>
      ) : (
        <ul className="order-list">{active.map(renderOrder)}</ul>
      )}

      <h3 className="section-title">Past orders ({past.length})</h3>

      {past.length === 0 ? (
        <p className="muted">Collected and cancelled orders will show here.</p>
      ) : (
        <ul className="order-list">{past.map(renderOrder)}</ul>
      )}
    </div>
  );
}

export default OrderManager;
