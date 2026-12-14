// Feature: Promotions
// Owner: 2417219

// Run with: node --test src/features/promotions/promoLogic.test.js
// Uses only Node's built-in test runner, so no extra packages are needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeCode,
  isValidCode,
  isValidPercent,
  promoDocId,
  cartShopIds,
  calculateCheckout,
} from './promoLogic.js'

// Small helpers to build test data in the same shape CartProvider uses.
function line(id, price, qty, vendorId) {
  return { item: { id, name: id, price, vendorId }, qty }
}
function promo(shopId, code, discountPercent, active = true) {
  return { shopId, code, discountPercent, active }
}

const SHOP_A = '2417219-pokpan'
const SHOP_B = '2419247-my-restaurant'

// The example from the task: A RM10 x 2, B RM7 x 1, 10% off shop A.
const exampleCart = [line('a1', 10, 2, SHOP_A), line('b1', 7, 1, SHOP_B)]

test('normalizeCode trims spaces and makes the code upper case', () => {
  assert.equal(normalizeCode(' raya10 '), 'RAYA10')
  assert.equal(normalizeCode('Raya10'), 'RAYA10')
  assert.equal(normalizeCode('RAYA10'), 'RAYA10')
  assert.equal(normalizeCode('   '), '')
})

test('normalizeCode turns non-strings into an empty string', () => {
  assert.equal(normalizeCode(null), '')
  assert.equal(normalizeCode(undefined), '')
  assert.equal(normalizeCode(123), '')
})

test('isValidCode accepts 3 to 12 upper-case letters and digits only', () => {
  assert.equal(isValidCode('ABC'), true) // shortest allowed
  assert.equal(isValidCode('ABCDEFGHIJ12'), true) // 12, longest allowed
  assert.equal(isValidCode('RAYA10'), true)
  assert.equal(isValidCode('AB'), false) // too short
  assert.equal(isValidCode('ABCDEFGHIJ123'), false) // 13, too long
  assert.equal(isValidCode(''), false)
  assert.equal(isValidCode('raya10'), false) // not normalized
  assert.equal(isValidCode('RAYA-10'), false) // symbol
  assert.equal(isValidCode('RAYA 10'), false) // space
  assert.equal(isValidCode('RAYA_10'), false) // underscore would break the document ID
  assert.equal(isValidCode(null), false)
})

test('isValidPercent accepts whole numbers from 1 to 100 only', () => {
  assert.equal(isValidPercent(1), true)
  assert.equal(isValidPercent(50), true)
  assert.equal(isValidPercent(100), true)
  assert.equal(isValidPercent(0), false)
  assert.equal(isValidPercent(101), false)
  assert.equal(isValidPercent(-5), false)
  assert.equal(isValidPercent(10.5), false)
  assert.equal(isValidPercent('10'), false)
  assert.equal(isValidPercent(NaN), false)
  assert.equal(isValidPercent(Infinity), false)
  assert.equal(isValidPercent(null), false)
})

test('promoDocId joins shop and normalized code, so each shop gets its own document', () => {
  assert.equal(promoDocId(SHOP_A, 'RAYA10'), '2417219-pokpan_RAYA10')
  assert.equal(promoDocId(SHOP_A, ' raya10 '), '2417219-pokpan_RAYA10')
  assert.notEqual(promoDocId(SHOP_A, 'WELCOME'), promoDocId(SHOP_B, 'WELCOME'))
})

test('cartShopIds lists each shop once, in cart order, skipping missing vendorId', () => {
  const cart = [
    line('a1', 10, 1, SHOP_A),
    line('b1', 7, 1, SHOP_B),
    line('a2', 5, 1, SHOP_A),
    line('x1', 3, 1, undefined),
    line('x2', 3, 1, ''),
  ]
  assert.deepEqual(cartShopIds(cart), [SHOP_A, SHOP_B])
  assert.deepEqual(cartShopIds([]), [])
  assert.deepEqual(cartShopIds(null), [])
})

test('empty cart gives zero totals and no discount', () => {
  const result = calculateCheckout([], promo(SHOP_A, 'RAYA10', 10))
  assert.equal(result.ok, true)
  assert.equal(result.applies, false)
  assert.equal(result.subtotal, 0)
  assert.equal(result.discount, 0)
  assert.equal(result.total, 0)
})

test('checkout without a promotion: total equals subtotal', () => {
  const result = calculateCheckout(exampleCart, null)
  assert.equal(result.ok, true)
  assert.equal(result.applies, false)
  assert.equal(result.subtotal, 27)
  assert.equal(result.eligibleSubtotal, 0)
  assert.equal(result.discount, 0)
  assert.equal(result.total, 27)
})

test('required example: 10% off shop A in a cart with shops A and B', () => {
  const result = calculateCheckout(exampleCart, promo(SHOP_A, 'RAYA10', 10))
  assert.equal(result.ok, true)
  assert.equal(result.applies, true)
  assert.equal(result.subtotal.toFixed(2), '27.00')
  assert.equal(result.eligibleSubtotal.toFixed(2), '20.00')
  assert.equal(result.discount.toFixed(2), '2.00')
  assert.equal(result.total.toFixed(2), '25.00')
  // The same values in sen
  assert.equal(result.subtotalSen, 2700)
  assert.equal(result.eligibleSen, 2000)
  assert.equal(result.discountSen, 200)
  assert.equal(result.totalSen, 2500)
})

test('multiple shops: only the promotion shop items are discounted', () => {
  const cart = [
    line('a1', 10, 1, SHOP_A),
    line('b1', 8, 2, SHOP_B),
    line('c1', 4, 1, '2410509-my-restaurant'),
  ]
  const result = calculateCheckout(cart, promo(SHOP_B, 'HALF', 50))
  assert.equal(result.subtotal, 30)
  assert.equal(result.eligibleSubtotal, 16)
  assert.equal(result.discount, 8)
  assert.equal(result.total, 22)
})

test('identical codes in different shops give each shop its own discount', () => {
  const welcomeA = promo(SHOP_A, 'WELCOME', 10)
  const welcomeB = promo(SHOP_B, 'WELCOME', 50)
  const resultA = calculateCheckout(exampleCart, welcomeA)
  const resultB = calculateCheckout(exampleCart, welcomeB)
  assert.equal(resultA.discount, 2) // 10% of RM20
  assert.equal(resultB.discount, 3.5) // 50% of RM7
  assert.equal(resultA.total, 25)
  assert.equal(resultB.total, 23.5)
})

test('inactive promotion never gives a discount', () => {
  const result = calculateCheckout(exampleCart, promo(SHOP_A, 'RAYA10', 10, false))
  assert.equal(result.applies, false)
  assert.equal(result.discount, 0)
  assert.equal(result.total, 27)
})

test('promotion with an invalid percentage gives no discount', () => {
  for (const bad of [0, 101, 10.5, '10', NaN, -10]) {
    const result = calculateCheckout(exampleCart, promo(SHOP_A, 'RAYA10', bad))
    assert.equal(result.applies, false, `percent ${bad}`)
    assert.equal(result.discount, 0, `percent ${bad}`)
    assert.equal(result.total, 27, `percent ${bad}`)
  }
})

test('promotion with a missing or empty shopId gives no discount', () => {
  for (const shopId of [undefined, null, '', '   ']) {
    const result = calculateCheckout(exampleCart, promo(shopId, 'RAYA10', 10))
    assert.equal(result.applies, false)
    assert.equal(result.discount, 0)
  }
})

test('missing or malformed promotion objects give no discount', () => {
  for (const bad of [undefined, null, 'RAYA10', 10, {}, { shopId: SHOP_A }]) {
    const result = calculateCheckout(exampleCart, bad)
    assert.equal(result.applies, false)
    assert.equal(result.discount, 0)
    assert.equal(result.total, 27)
  }
  // An invalid code inside the promotion is also rejected
  const result = calculateCheckout(exampleCart, promo(SHOP_A, 'raya10', 10))
  assert.equal(result.applies, false)
})

test('rounding: half a sen rounds up, less than half rounds down', () => {
  // 15% of RM3.50 = 52.5 sen -> 53 sen
  let result = calculateCheckout([line('a1', 3.5, 1, SHOP_A)], promo(SHOP_A, 'ABC', 15))
  assert.equal(result.discountSen, 53)
  assert.equal(result.total, 2.97)
  // 5% of RM1.10 = 5.5 sen -> 6 sen
  result = calculateCheckout([line('a1', 1.1, 1, SHOP_A)], promo(SHOP_A, 'ABC', 5))
  assert.equal(result.discountSen, 6)
  assert.equal(result.total, 1.04)
  // 10% of RM2.33 = 23.3 sen -> 23 sen
  result = calculateCheckout([line('a1', 2.33, 1, SHOP_A)], promo(SHOP_A, 'ABC', 10))
  assert.equal(result.discountSen, 23)
  assert.equal(result.total, 2.1)
})

test('sen arithmetic avoids floating-point errors', () => {
  // In plain JavaScript, 0.1 + 0.2 is 0.30000000000000004
  const result = calculateCheckout([line('x', 0.1, 1, SHOP_A), line('y', 0.2, 1, SHOP_A)], null)
  assert.equal(result.subtotal, 0.3)
  // 1.2 * 3 is 3.5999999999999996 in plain JavaScript
  assert.equal(calculateCheckout([line('r', 1.2, 3, SHOP_A)], null).subtotal, 3.6)
})

test('a line with no vendorId counts in the subtotal but is never discounted', () => {
  const cart = [line('a1', 10, 1, SHOP_A), line('old', 5, 2, undefined)]
  const result = calculateCheckout(cart, promo(SHOP_A, 'RAYA10', 10))
  assert.equal(result.ok, true)
  assert.equal(result.subtotal, 20)
  assert.equal(result.eligibleSubtotal, 10)
  assert.equal(result.discount, 1)
  assert.equal(result.total, 19)
})

test('changing a quantity changes the discount, because it is recalculated', () => {
  const tenOff = promo(SHOP_A, 'RAYA10', 10)
  const before = calculateCheckout([line('a1', 10, 2, SHOP_A)], tenOff)
  const after = calculateCheckout([line('a1', 10, 3, SHOP_A)], tenOff)
  assert.equal(before.discount, 2)
  assert.equal(after.discount, 3)
  assert.equal(after.total, 27)
})

test('removing every item from the promotion shop stops the discount', () => {
  const result = calculateCheckout([line('b1', 7, 1, SHOP_B)], promo(SHOP_A, 'RAYA10', 10))
  assert.equal(result.ok, true)
  assert.equal(result.applies, false)
  assert.equal(result.eligibleSubtotal, 0)
  assert.equal(result.discount, 0)
  assert.equal(result.total, 7)
})

test('100% discount makes the shop items free but other shops are still charged', () => {
  const result = calculateCheckout(exampleCart, promo(SHOP_A, 'FREE', 100))
  assert.equal(result.discount, 20)
  assert.equal(result.total, 7)
  const onlyShopA = calculateCheckout([line('a1', 10, 2, SHOP_A)], promo(SHOP_A, 'FREE', 100))
  assert.equal(onlyShopA.total, 0) // never negative
})

test('invalid prices are reported and left out, never treated as free items', () => {
  for (const badPrice of [-1, NaN, Infinity, '10', null, undefined]) {
    const cart = [line('a1', 10, 1, SHOP_A), line('bad', badPrice, 1, SHOP_A)]
    const result = calculateCheckout(cart, promo(SHOP_A, 'RAYA10', 10))
    assert.equal(result.ok, false, `price ${badPrice}`)
    assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'bad', reason: 'price' }])
    assert.equal(result.subtotal, 10) // only the valid line is counted
  }
})

test('invalid quantities are reported and left out', () => {
  for (const badQty of [0, -1, 1.5, '2', NaN, undefined]) {
    const cart = [line('a1', 10, 1, SHOP_A), line('bad', 5, badQty, SHOP_A)]
    const result = calculateCheckout(cart, null)
    assert.equal(result.ok, false, `qty ${badQty}`)
    assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'bad', reason: 'qty' }])
    assert.equal(result.subtotal, 10)
  }
})

test('lines with no item and a cart that is not an array are reported', () => {
  const result = calculateCheckout([null, { qty: 1 }], null)
  assert.equal(result.ok, false)
  assert.deepEqual(result.invalidLines, [
    { index: 0, itemId: null, reason: 'item' },
    { index: 1, itemId: null, reason: 'item' },
  ])
  const notArray = calculateCheckout(undefined, null)
  assert.equal(notArray.ok, false)
  assert.deepEqual(notArray.invalidLines, [{ index: -1, itemId: null, reason: 'cart' }])
  assert.equal(notArray.total, 0)
})

// Every money value in a result must be a safe whole number of sen (never Infinity or NaN).
function assertSafeMoney(result) {
  for (const key of ['subtotalSen', 'eligibleSen', 'discountSen', 'totalSen']) {
    assert.equal(Number.isSafeInteger(result[key]), true, `${key} is ${result[key]}`)
  }
  for (const key of ['subtotal', 'eligibleSubtotal', 'discount', 'total']) {
    assert.equal(Number.isFinite(result[key]), true, `${key} is ${result[key]}`)
  }
}

test('cartShopIds skips vendorIds that are only spaces', () => {
  const cart = [
    line('a1', 10, 1, SHOP_A),
    line('w1', 3, 1, '   '),
    line('w2', 3, 1, '\t'),
    line('b1', 7, 1, SHOP_B),
  ]
  assert.deepEqual(cartShopIds(cart), [SHOP_A, SHOP_B])
})

test('extremely large finite prices are reported, never Infinity or NaN', () => {
  // RM 1e14 is 1e16 sen, which is larger than the biggest safe integer (about 9e15)
  for (const hugePrice of [1e14, 1e300, Number.MAX_VALUE]) {
    const cart = [line('a1', 10, 1, SHOP_A), line('huge', hugePrice, 1, SHOP_A)]
    const result = calculateCheckout(cart, promo(SHOP_A, 'RAYA10', 10))
    assert.equal(result.ok, false, `price ${hugePrice}`)
    assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'huge', reason: 'price' }])
    assert.equal(result.subtotal, 10)
    assert.equal(result.total, 9)
    assertSafeMoney(result)
  }
})

test('a large price that still fits in a safe integer is accepted', () => {
  // RM 9e13 is 9e15 sen, just under the safe limit
  const result = calculateCheckout([line('big', 9e13, 1, SHOP_A)], null)
  assert.equal(result.ok, true)
  assert.equal(result.subtotalSen, 9e15)
  assertSafeMoney(result)
})

test('unsafe integer quantities are reported as qty problems', () => {
  for (const hugeQty of [Number.MAX_SAFE_INTEGER + 1, 2 ** 60, 1e20]) {
    const cart = [line('a1', 10, 1, SHOP_A), line('many', 1, hugeQty, SHOP_A)]
    const result = calculateCheckout(cart, null)
    assert.equal(result.ok, false, `qty ${hugeQty}`)
    assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'many', reason: 'qty' }])
    assert.equal(result.subtotal, 10)
    assertSafeMoney(result)
  }
})

test('a line total that overflows is reported as a total problem', () => {
  // Price and quantity are each safe, but 100 sen x MAX_SAFE_INTEGER is not
  const cart = [line('a1', 10, 1, SHOP_A), line('many', 1, Number.MAX_SAFE_INTEGER, SHOP_A)]
  const result = calculateCheckout(cart, null)
  assert.equal(result.ok, false)
  assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'many', reason: 'total' }])
  assert.equal(result.subtotal, 10)
  assertSafeMoney(result)
})

test('a running subtotal that would overflow is reported as a total problem', () => {
  // Each line is 5e15 sen (safe), but two of them add up to 1e16 sen (not safe)
  const cart = [line('big1', 5e13, 1, SHOP_A), line('big2', 5e13, 1, SHOP_B)]
  const result = calculateCheckout(cart, null)
  assert.equal(result.ok, false)
  assert.deepEqual(result.invalidLines, [{ index: 1, itemId: 'big2', reason: 'total' }])
  assert.equal(result.subtotalSen, 5e15)
  assertSafeMoney(result)
})

test('a discount calculation that would overflow is reported and gives no discount', () => {
  // 1e14 sen is safe, but 1e14 x 100 percent = 1e16 is not
  const result = calculateCheckout([line('big', 1e12, 1, SHOP_A)], promo(SHOP_A, 'FREE', 100))
  assert.equal(result.ok, false)
  assert.equal(result.applies, false)
  assert.deepEqual(result.invalidLines, [{ index: -1, itemId: null, reason: 'total' }])
  assert.equal(result.discountSen, 0)
  assert.equal(result.totalSen, 1e14)
  assertSafeMoney(result)
})
