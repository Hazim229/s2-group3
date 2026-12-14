// Feature: Base · orders saved in Firestore
// Owner: 2419247
//
// orders/{orderId}: one document per shop per checkout.
// {
//   userId, customerName, mahallah, pickupTime,
//   vendorId, vendorOwnerUid,          // which shop, and who owns it (so the vendor can read it)
//   lines: [{ itemId, name, price, qty }],
//   total, status, createdAt
// }
// status: 'placed' → 'preparing' → 'ready' → 'collected', or 'cancelled'.
import { collection, doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase.js'

export const ORDER_STATUSES = ['placed', 'preparing', 'ready', 'collected', 'cancelled']

// Group cart lines by shop: { [vendorId]: [line, ...] }.
function groupByShop(cart) {
  const groups = {}
  for (const line of cart) {
    const vendorId = line.item?.vendorId
    if (!vendorId) {
      throw new Error(`"${line.item?.name || 'An item'}" has no shop. Remove it and add it again from the menu.`)
    }
    if (!groups[vendorId]) groups[vendorId] = []
    groups[vendorId].push(line)
  }
  return groups
}

// Save one order per shop in a single batch, so either all are saved or none.
// Returns the new order ids.
export async function placeOrders({ cart, details, uid }) {
  if (!uid) throw new Error('Log in to place an order.')
  if (cart.length === 0) throw new Error('Your cart is empty.')

  const groups = groupByShop(cart)
  const batch = writeBatch(db)
  const ids = []

  for (const [vendorId, lines] of Object.entries(groups)) {
    const shop = await getDoc(doc(db, 'vendors', vendorId))
    if (!shop.exists()) throw new Error('One of the shops in your cart no longer exists.')

    const orderRef = doc(collection(db, 'orders'))
    const orderLines = lines.map((line) => ({
      itemId: line.item.id,
      name: line.item.name,
      price: Number(line.item.price),
      qty: line.qty,
    }))
    const total = orderLines.reduce((sum, l) => sum + l.price * l.qty, 0)

    batch.set(orderRef, {
      userId: uid,
      customerName: details.name.trim(),
      mahallah: details.mahallah,
      pickupTime: details.pickupTime,
      vendorId,
      vendorOwnerUid: shop.data().ownerUid,
      lines: orderLines,
      total: Math.round(total * 100) / 100,
      status: 'placed',
      createdAt: serverTimestamp(),
    })
    ids.push(orderRef.id)
  }

  await batch.commit()
  return ids
}

// Students may cancel while the order is still 'placed'; the shop owner moves it along.
export function setOrderStatus(orderId, status) {
  if (!ORDER_STATUSES.includes(status)) throw new Error('Unknown order status.')
  return updateDoc(doc(db, 'orders', orderId), { status })
}
