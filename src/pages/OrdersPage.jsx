
// Feature: Base · My orders from Firestore
// Owner: 2419247
// Promotions integration: 2417219 (promotion, subtotal and discount lines)
// Feature: Ratings and Reviews · Review button on collected orders
//co Owner : 2416443 @ Dinie
// Order Chat integration: 2410509 · Chat about individual orders

import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../hooks/useAuth.js";
import { useMyOrders } from "../hooks/useMyOrders.js";
import { useVendors } from "../hooks/useVendors.js";
import { setOrderStatus } from "../services/orders.js";
import { subscribeToMyReviews } from "../features/ratings_reviews/reviewsService.js";
import RatingForm from "../features/ratings_reviews/RatingForm.jsx";
import { Loading } from "../components/Status.jsx";

const STATUS_LABELS = {
  placed: "Placed",
  preparing: "Preparing",
  ready: "Ready for pickup",
  collected: "Collected",
  cancelled: "Cancelled",
};

function OrdersPage() {
  const { user } = useAuth();
  const { orders, loading, error } = useMyOrders();
  const { vendors } = useVendors();
  const [cancelError, setCancelError] = useState(null);
  const [reviewedIds, setReviewedIds] = useState(() => new Set());
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewMessage, setReviewMessage] = useState(null);
  const shopNames = Object.fromEntries(vendors.map((v) => [v.id, v.name]));

  // Which of my orders already have a review (live, so the button disappears right after submitting).
  useEffect(() => {
    if (!user) {
      setReviewedIds(new Set());
      return undefined;
    }
    setReviewsError(null);
    return subscribeToMyReviews(
      user.uid,
      (list) => setReviewedIds(new Set(list.map((r) => r.orderId))),
      (err) => setReviewsError(err.message),
    );
  }, [user]);

  async function handleCancel(order) {
    setCancelError(null);
    try {
      await setOrderStatus(order.id, "cancelled");
    } catch (err) {
      setCancelError(err.message || "Could not cancel the order.");
    }
  }

  function handleReviewSubmitted() {
    setReviewingId(null);
    setReviewMessage("Thanks! Your review was submitted.");
  }

  if (loading) return <Loading />;

  return (
    <section>
      <h2 className="section-title">My orders</h2>
      {error && (
        <p className="card error" role="alert">
          Could not load your orders: {error}
        </p>
      )}
      {cancelError && (
        <p className="card error" role="alert">
          {cancelError}
        </p>
      )}
      {reviewsError && (
        <p className="card error" role="alert">
          Could not load your reviews: {reviewsError}
        </p>
      )}
      {reviewMessage && (
        <p className="card" role="status">
          {reviewMessage}
        </p>
      )}

      {orders.length === 0 ? (
        <p className="muted">
          No orders yet. <Link to="/">Browse vendors</Link>
        </p>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id} className="card">
              <p className="cart-name">
                <Link to={`/vendor/${order.vendorId}`}>
                  {shopNames[order.vendorId] || order.vendorId}
                </Link>{" "}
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

              {/* Promotions · 2417219: older orders have no promotion fields and skip this. */}
              {order.promotion && (
                <>
                  <p className="muted">
                    Promotion: {order.promotion.code} (
                    {order.promotion.discountPercent}% off)
                  </p>
                  {Number.isFinite(order.subtotal) && (
                    <p className="muted">
                      Subtotal: RM {order.subtotal.toFixed(2)}
                    </p>
                  )}
                  {Number.isFinite(order.discount) && (
                    <p className="muted">
                      Discount: − RM {order.discount.toFixed(2)}
                    </p>
                  )}
                </>
              )}

              <p className="price">RM {Number(order.total).toFixed(2)}</p>

              {/* Order Chat · 2410509: compact green button for this order's conversation. */}
              <Link
                to={`/orders/${order.id}/chat`}
                className="btn btn-outline"
                style={{
                  display: "inline-flex",
                  width: "fit-content",
                  padding: "6px 12px",
                  fontSize: "13px",
                  marginTop: "8px",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                Chat about this order
              </Link>

              {order.status === "placed" && (
                <button
                  type="button"
                  className="btn btn-outline order-cancel"
                  onClick={() => handleCancel(order)}
                >
                  Cancel order
                </button>
              )}

              {order.status === "collected" && reviewedIds.has(order.id) && (
                <p className="muted">You reviewed this order.</p>
              )}
              {order.status === "collected" &&
                !reviewedIds.has(order.id) &&
                reviewingId !== order.id && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setReviewMessage(null);
                      setReviewingId(order.id);
                    }}
                  >
                    Write a review
                  </button>
                )}
              {order.status === "collected" &&
                !reviewedIds.has(order.id) &&
                reviewingId === order.id && (
                  <RatingForm
                    order={order}
                    onSubmitted={handleReviewSubmitted}
                    onCancel={() => setReviewingId(null)}
                  />
                )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default OrdersPage;
