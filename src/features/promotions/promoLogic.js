// Feature: Promotions
// Owner: 2417219

// Pure functions for promotion codes and checkout totals.
// "Pure" means: no Firebase, no React, no global state. The same input always gives
// the same output, so these functions are easy to test with `node --test`.
//
// Money is counted in whole sen (1 RM = 100 sen) so that adding prices never gives
// floating-point results like 0.30000000000000004. We only convert back to RM at the end.

// A code is 3 to 12 characters, using only A–Z and 0–9.
const CODE_PATTERN = /^[A-Z0-9]{3,12}$/

// Turn whatever the user typed into the form we store: trimmed and upper case.
// " raya10 " -> "RAYA10". Anything that is not a string becomes "" (which is never valid).
export function normalizeCode(input) {
  if (typeof input !== 'string') return ''
  return input.trim().toUpperCase()
}

// True only for an already-normalized code. "raya10" is false: normalize it first.
export function isValidCode(code) {
  return typeof code === 'string' && CODE_PATTERN.test(code)
}

// True only for a whole number from 1 to 100. Rejects 10.5, "10", NaN and 0.
export function isValidPercent(percent) {
  return Number.isInteger(percent) && percent >= 1 && percent <= 100
}

// The Firestore document ID for a promotion: "<shopId>_<CODE>".
// The same code in two shops gives two different documents, so shops never clash.
export function promoDocId(shopId, code) {
  return `${shopId}_${normalizeCode(code)}`
}

// The shops that appear in the cart, each listed once, in the order they were added.
// Lines without a vendorId (missing, empty or only spaces) are skipped because a
// promotion can never apply to them.
export function cartShopIds(cart) {
  if (!Array.isArray(cart)) return []
  const ids = []
  for (const line of cart) {
    const vendorId = line?.item?.vendorId
    if (typeof vendorId === 'string' && vendorId.trim() !== '' && !ids.includes(vendorId)) {
      ids.push(vendorId)
    }
  }
  return ids
}

// A promotion may give a discount only if every part of it is valid and it is active.
function isUsablePromo(promo) {
  return (
    promo !== null &&
    typeof promo === 'object' &&
    promo.active === true &&
    typeof promo.shopId === 'string' &&
    promo.shopId.trim() !== '' &&
    isValidCode(promo.code) &&
    isValidPercent(promo.discountPercent)
  )
}

// Why a cart line cannot be priced, or null if the line is fine.
// A "safe integer" is a whole number JavaScript can store exactly (up to about 9 x 10^15).
// Prices are checked in sen, so NaN, Infinity and huge prices like 1e300 are all rejected.
function lineProblem(line) {
  if (!line || typeof line !== 'object' || !line.item || typeof line.item !== 'object') return 'item'
  const price = line.item.price
  if (typeof price !== 'number' || price < 0 || !Number.isSafeInteger(Math.round(price * 100))) {
    return 'price'
  }
  if (!Number.isSafeInteger(line.qty) || line.qty < 1) return 'qty'
  return null
}

// Work out the checkout totals from the cart, every time, from scratch.
// Never pass in a discount that was calculated earlier: only the cart and the promotion.
//
// cart:  [{ item: { id, price, vendorId, ... }, qty }, ...]   (the shape CartProvider uses)
// promo: { shopId, code, discountPercent, active } or null
//
// Invalid cart data is left out of every total and listed in `invalidLines` as
// { index, itemId, reason }. The reasons are:
//   'cart'  - the cart is not an array (index -1)
//   'item'  - the line has no item
//   'price' - the price is not a number, is negative, or is too large to store exactly
//   'qty'   - the quantity is not a whole number of at least 1 (or is too large)
//   'total' - the line total, the running subtotal or the discount would be too large
//             to store exactly (index -1 when it is the discount)
// `ok` is then false. The checkout must refuse to place the order when `ok` is false,
// and must also refuse an empty cart. Bad data never quietly becomes a free item.
export function calculateCheckout(cart, promo) {
  const invalidLines = []
  let subtotalSen = 0
  let eligibleSen = 0

  if (!Array.isArray(cart)) {
    invalidLines.push({ index: -1, itemId: null, reason: 'cart' })
  }
  const lines = Array.isArray(cart) ? cart : []
  const usable = isUsablePromo(promo)

  lines.forEach((line, index) => {
    const reason = lineProblem(line)
    if (reason) {
      invalidLines.push({ index, itemId: line?.item?.id ?? null, reason })
      return
    }
    // Round each price to whole sen once (RM 1.20 -> 120 sen), then multiply by quantity.
    const lineSen = Math.round(line.item.price * 100) * line.qty
    const newSubtotalSen = subtotalSen + lineSen
    // Refuse a line whose total, or the subtotal after adding it, is too large to store exactly.
    if (!Number.isSafeInteger(lineSen) || !Number.isSafeInteger(newSubtotalSen)) {
      invalidLines.push({ index, itemId: line.item.id ?? null, reason: 'total' })
      return
    }
    subtotalSen = newSubtotalSen
    // Only lines from the promotion's shop count. A missing vendorId never matches.
    // eligibleSen is part of subtotalSen, so it is always a safe integer too.
    if (usable && line.item.vendorId === promo.shopId) {
      eligibleSen += lineSen
    }
  })

  let applies = false
  let discountSen = 0
  if (usable && eligibleSen > 0) {
    const scaledSen = eligibleSen * promo.discountPercent
    if (Number.isSafeInteger(scaledSen)) {
      // Round to the nearest sen; exactly half a sen rounds up (52.5 sen -> 53 sen).
      discountSen = Math.round(scaledSen / 100)
      applies = true
    } else {
      invalidLines.push({ index: -1, itemId: null, reason: 'total' })
    }
  }
  const totalSen = Math.max(0, subtotalSen - discountSen)

  return {
    ok: invalidLines.length === 0,
    invalidLines,
    applies,
    subtotalSen,
    eligibleSen,
    discountSen,
    totalSen,
    // The same values in RM, ready for display with .toFixed(2) and for the saved order.
    subtotal: subtotalSen / 100,
    eligibleSubtotal: eligibleSen / 100,
    discount: discountSen / 100,
    total: totalSen / 100,
  }
}
