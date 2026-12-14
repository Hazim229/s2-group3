import { useEffect } from 'react'
import { CartContext } from './cart-context.js'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useAuth } from '../hooks/useAuth.js'
import { placeOrders } from '../services/orders.js'

// CartProvider owns the cart and shares it with every component below it.
// The cart stays in localStorage (it is per browser); orders are saved in Firestore (2419247).
// No more passing cart props through Header, pages and lists (prop drilling).
export function CartProvider({ children }) {
  const [cart, setCart] = useLocalStorage('campuseats-cart', [])
  const { user } = useAuth()

  // Orders used to live in localStorage. Clear the old copy once; they are in Firestore now.
  useEffect(() => {
    try {
      localStorage.removeItem('campuseats-orders')
    } catch {
      // storage blocked: nothing to clear
    }
  }, [])

  function addToCart(item) {
    setCart((prev) => {
      const existing = prev.find((line) => line.item.id === item.id)
      if (existing) {
        return prev.map((line) => (line.item.id === item.id ? { ...line, qty: line.qty + 1 } : line))
      }
      return [...prev, { item, qty: 1 }]
    })
  }

  function changeQty(itemId, delta) {
    setCart((prev) =>
      prev
        .map((line) => (line.item.id === itemId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0),
    )
  }

  function removeFromCart(itemId) {
    setCart((prev) => prev.filter((line) => line.item.id !== itemId))
  }

  // Saves one Firestore order per shop, then empties the cart. Throws if saving fails,
  // so the cart is kept and the page can show the error.
  async function placeOrder(details) {
    const ids = await placeOrders({ cart, details, uid: user?.uid })
    setCart([])
    return ids
  }

  const count = cart.reduce((sum, line) => sum + line.qty, 0)
  const total = cart.reduce((sum, line) => sum + line.item.price * line.qty, 0)

  const value = { cart, count, total, addToCart, changeQty, removeFromCart, placeOrder }
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
