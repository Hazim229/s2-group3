import { Link } from "react-router";
import { useCart } from "../hooks/useCart.js";

function OrdersPage() {
  const { orders } = useCart();

  if (orders.length === 0) {
    return (
      <section>
        <h2 className="section-title">My orders</h2>
        <p className="muted">
          No orders yet. <Link to="/">Browse vendors</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="section-title">My orders</h2>

      <ul className="order-list">
        {orders.map((order) => (
          <li key={order.id} className="card">
            <p className="cart-name">
              Pickup {order.pickupTime} · Mahallah {order.mahallah}
            </p>

            <p className="muted">
              {order.lines.map((l) => `${l.qty}× ${l.item.name}`).join(", ")}
            </p>

            {/* Promotions · 2417219 */}
            {order.promotion && (
              <>
                <p className="muted">
                  Promotion: {order.promotion.code} (
                  {order.promotion.discountPercent}%)
                </p>

                <p className="muted">Shop: {order.promotion.shopId}</p>

                <p className="muted">
                  Subtotal: RM {order.subtotal.toFixed(2)}
                </p>

                <p className="price">
                  Discount: − RM {order.discount.toFixed(2)}
                </p>
              </>
            )}

            <p className="price">RM {order.total.toFixed(2)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default OrdersPage;
