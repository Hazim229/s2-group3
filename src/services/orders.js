// Feature: Base · orders saved in Firestore
// Owner: 2419247
// Promotions integration: 2417219 (subtotal, discount, promotion)
//
// orders/{orderId}: one document per shop per checkout.
// {
//   userId, customerName, mahallah, pickupTime,
//   vendorId, vendorOwnerUid,          // which shop, and who owns it (so the vendor can read it)
//   lines: [{ itemId, name, price, qty }],
//   subtotal, discount, total,         // RM; discount is 0 without a promotion
//   promotion,                         // { shopId, code, discountPercent } or null
//   status, createdAt
// }
// status: 'placed' → 'preparing' → 'ready' → 'collected', or 'cancelled'.
import { collection, doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase.js'
import { calculateCheckout } from '../features/promotions/promoLogic.js'
import { DEFAULT_HOURS, isShopOpenNow } from '../features/opening/openingService.js' // Opening hours · 2410687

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

// An item can stay in the cart after its shop closes, so check the shop again before ordering.
// The pickup time must also be inside the shop's hours.
function checkOpen(shop, pickupTime) {
  const hours = shop.openingHours || DEFAULT_HOURS
  if (!isShopOpenNow(hours)) {
    throw new Error(`Order not placed. ${shop.name} is closed right now. Remove its items or try again when it opens.`)
  }
  const pickup = new Date()
  const [hour, minute] = pickupTime.split(':').map(Number)
  pickup.setHours(hour, minute, 0, 0)
  if (!isShopOpenNow(hours, pickup)) {
    throw new Error(
      `Order not placed. ${shop.name} is open ${hours.openTime} - ${hours.closeTime}. Choose a pickup time in those hours.`,
    )
  }
}

// The cart can be older than the menu, so read each item again before ordering.
// Stops the checkout if an item was sold out or taken off the menu since it was added.
async function checkAvailable(vendorId, lines) {
  const items = await Promise.all(
    lines.map((line) => getDoc(doc(db, 'vendors', vendorId, 'menu', line.item.id))),
  )
  const missing = lines.filter((line, i) => !items[i].exists() || !items[i].data().available)
  if (missing.length > 0) {
    const names = missing.map((line) => line.item.name).join(', ')
    throw new Error(`Order not placed. No longer available: ${names}. Remove it from your cart and try again.`)
  }
}

// Save one order per shop in a single batch, so either all are saved or none.
// promo (2417219): a promotion the page has just checked on the server, or null.
// It discounts only the order of its own shop. Returns the new order ids.
export async function placeOrders({ cart, details, uid, promo = null }) {
  if (!uid) throw new Error('Log in to place an order.')
  if (cart.length === 0) throw new Error('Your cart is empty.')

  // Promotions · 2417219: check the whole cart before building any order.
  const checked = calculateCheckout(cart, promo)
  if (!checked.ok) throw new Error('Your cart contains invalid item data.')
  if (promo && !checked.applies) throw new Error('This promotion cannot be applied to your cart.')

  const groups = groupByShop(cart)
  const batch = writeBatch(db)
  const ids = []

  for (const [vendorId, lines] of Object.entries(groups)) {
    const shop = await getDoc(doc(db, 'vendors', vendorId))
    if (!shop.exists()) throw new Error('One of the shops in your cart no longer exists.')

    checkOpen(shop.data(), details.pickupTime)
    await checkAvailable(vendorId, lines)

    const orderRef = doc(collection(db, 'orders'))
    const orderLines = lines.map((line) => ({
      itemId: line.item.id,
      name: line.item.name,
      price: Number(line.item.price),
      qty: line.qty,
    }))

    // Promotions · 2417219: totals in whole sen, from the same function as the cart page.
    const shopPromo = promo && promo.shopId === vendorId ? promo : null
    const totals = calculateCheckout(lines, shopPromo)

    batch.set(orderRef, {
      userId: uid,
      customerName: details.name.trim(),
      mahallah: details.mahallah,
      pickupTime: details.pickupTime,
      vendorId,
      vendorOwnerUid: shop.data().ownerUid,
      lines: orderLines,
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      promotion: totals.applies
        ? { shopId: shopPromo.shopId, code: shopPromo.code, discountPercent: shopPromo.discountPercent }
        : null,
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
