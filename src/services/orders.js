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

// firestore.rules checks every item against the real menu, and may read at most 10 documents for
// one order and 20 for one checkout (each item, each shop and a promotion count as one).
const MAX_ITEMS_PER_SHOP = 8
const MAX_READS_PER_CHECKOUT = 20

function checkSize(groups, promo) {
  const shops = Object.values(groups)
  if (shops.some((lines) => lines.length > MAX_ITEMS_PER_SHOP)) {
    throw new Error(`Order not placed. Choose at most ${MAX_ITEMS_PER_SHOP} different items from one shop.`)
  }
  const reads = shops.reduce((sum, lines) => sum + lines.length + 1, promo ? 1 : 0)
  if (reads > MAX_READS_PER_CHECKOUT) {
    throw new Error('Order not placed. Too many different items at once. Order from fewer shops at a time.')
  }
}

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
// Stops the checkout if an item was sold out, taken off the menu or got a new price since it
// was added. The rules check the same, but cannot say which item it was.
async function checkAvailable(vendorId, lines) {
  const items = await Promise.all(
    lines.map((line) => getDoc(doc(db, 'vendors', vendorId, 'menu', line.item.id))),
  )
  const missing = lines.filter((line, i) => !items[i].exists() || !items[i].data().available)
  if (missing.length > 0) {
    const names = missing.map((line) => line.item.name).join(', ')
    throw new Error(`Order not placed. No longer available: ${names}. Remove it from your cart and try again.`)
  }
  const repriced = lines.filter((line, i) => Number(line.item.price) !== items[i].data().price)
  if (repriced.length > 0) {
    const names = repriced.map((line) => line.item.name).join(', ')
    throw new Error(`Order not placed. The price has changed: ${names}. Remove it from your cart and add it again.`)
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
  checkSize(groups, promo)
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
