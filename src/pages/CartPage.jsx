import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCart } from '../hooks/useCart.js'
import CartItem from '../components/CartItem.jsx'
import CheckoutForm from '../components/CheckoutForm.jsx'

function CartPage() {
  const { cart, total, changeQty, removeFromCart, placeOrder } = useCart()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // placeOrder now saves to Firestore, so wait for it and show any error (2419247).
  async function handlePlaceOrder(details) {
    setSaving(true)
    setSaveError(null)
    try {
      await placeOrder(details)
      navigate('/orders') // move to another page from code, not from a click on a link
    } catch (err) {
      setSaveError(err.message || 'Could not place your order. Try again.')
      setSaving(false)
    }
  }

  if (cart.length === 0) {
    return (
      <section>
        <h2 className="section-title">Your cart</h2>
        <p className="muted">Your cart is empty. Pick something from a menu first.</p>
      </section>
    )
  }

  return (
    <section>
      <h2 className="section-title">Your cart</h2>
      <div className="cart-layout">
        <div className="card">
          <ul className="cart-list">
            {cart.map((line) => (
              <CartItem key={line.item.id} line={line} onChangeQty={changeQty} onRemove={removeFromCart} />
            ))}
          </ul>
          <p className="cart-total">Total: RM {total.toFixed(2)}</p>
        </div>
        <div>
          {saveError && <p className="card error" role="alert">{saveError}</p>}
          <CheckoutForm onPlaceOrder={handlePlaceOrder} busy={saving} />
        </div>
      </div>
    </section>
  )
}

export default CartPage
