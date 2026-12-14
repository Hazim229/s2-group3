// Feature: Base · My orders from Firestore
// Owner: 2419247
import { useState } from 'react'
import { Link } from 'react-router'
import { useMyOrders } from '../hooks/useMyOrders.js'
import { useVendors } from '../hooks/useVendors.js'
import { setOrderStatus } from '../services/orders.js'
import { Loading } from '../components/Status.jsx'

const STATUS_LABELS = {
  placed: 'Placed',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  collected: 'Collected',
  cancelled: 'Cancelled',
}

function OrdersPage() {
  const { orders, loading, error } = useMyOrders()
  const { vendors } = useVendors()
  const [cancelError, setCancelError] = useState(null)
  const shopNames = Object.fromEntries(vendors.map((v) => [v.id, v.name]))

  async function handleCancel(order) {
    setCancelError(null)
    try {
      await setOrderStatus(order.id, 'cancelled')
    } catch (err) {
      setCancelError(err.message || 'Could not cancel the order.')
    }
  }

  if (loading) return <Loading />

  return (
    <section>
      <h2 className="section-title">My orders</h2>
      {error && <p className="card error" role="alert">Could not load your orders: {error}</p>}
      {cancelError && <p className="card error" role="alert">{cancelError}</p>}

      {orders.length === 0 ? (
        <p className="muted">No orders yet. <Link to="/">Browse vendors</Link></p>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id} className="card">
              <p className="cart-name">
                <Link to={`/vendor/${order.vendorId}`}>{shopNames[order.vendorId] || order.vendorId}</Link>
                {' '}
                <span className={`status order-${order.status}`}>{STATUS_LABELS[order.status] || order.status}</span>
              </p>
              <p className="muted">
                Pickup {order.pickupTime} · Mahallah {order.mahallah}
                {order.createdAt?.toDate && ` · ordered ${order.createdAt.toDate().toLocaleString()}`}
              </p>
              <p className="muted">
                {order.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}
              </p>
              <p className="price">RM {Number(order.total).toFixed(2)}</p>
              {order.status === 'placed' && (
                <button type="button" className="btn btn-outline order-cancel" onClick={() => handleCancel(order)}>
                  Cancel order
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default OrdersPage
