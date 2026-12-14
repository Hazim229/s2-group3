import { CartContext } from "./cart-context.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";

// Promotions · 2417219
import { calculateCheckout } from "../features/promotions/promoLogic.js";

// Identify an item using both its shop ID and menu item ID.
function isSameItem(item, itemId, vendorId) {
  return item.id === itemId && (item.vendorId ?? null) === (vendorId ?? null);
}

// CartProvider owns the cart and the orders, and shares them with every component below it.
// No more passing cart props through Header, pages and lists (prop drilling).
export function CartProvider({ children }) {
  const [cart, setCart] = useLocalStorage("campuseats-cart", []);
  const [orders, setOrders] = useLocalStorage("campuseats-orders", []);

  function addToCart(item) {
    setCart((prev) => {
      const existing = prev.find((line) =>
        isSameItem(line.item, item.id, item.vendorId),
      );

      if (existing) {
        return prev.map((line) =>
          isSameItem(line.item, item.id, item.vendorId)
            ? { ...line, qty: line.qty + 1 }
            : line,
        );
      }

      return [...prev, { item, qty: 1 }];
    });
  }

  function changeQty(itemId, delta, vendorId) {
    setCart((prev) =>
      prev
        .map((line) =>
          isSameItem(line.item, itemId, vendorId)
            ? { ...line, qty: line.qty + delta }
            : line,
        )
        .filter((line) => line.qty > 0),
    );
  }

  function removeFromCart(itemId, vendorId) {
    setCart((prev) =>
      prev.filter((line) => !isSameItem(line.item, itemId, vendorId)),
    );
  }

  // Promotions · 2417219
  // Calculate the order again instead of trusting a previously calculated total.
  function placeOrder(details, promo = null) {
    if (cart.length === 0) {
      throw new Error("Your cart is empty.");
    }

    const totals = calculateCheckout(cart, promo);

    if (!totals.ok) {
      throw new Error("Your cart contains invalid item data.");
    }

    if (promo !== null && !totals.applies) {
      throw new Error("This promotion cannot be applied to your cart.");
    }

    // Preserve the promotion information used at checkout.
    const promotion = totals.applies
      ? {
          shopId: promo.shopId,
          code: promo.code,
          discountPercent: promo.discountPercent,
        }
      : null;

    const order = {
      ...details,
      id: `ord-${Date.now()}`,
      createdAt: new Date().toISOString(),
      lines: cart,
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      promotion,
    };

    setOrders((prev) => [order, ...prev]);
    setCart([]);

    return order;
  }

  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const total = calculateCheckout(cart, null).total;

  const value = {
    cart,
    orders,
    count,
    total,
    addToCart,
    changeQty,
    removeFromCart,
    placeOrder,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
