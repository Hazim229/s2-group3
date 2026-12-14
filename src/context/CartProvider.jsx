import { useEffect } from "react";
import { CartContext } from "./cart-context.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { useAuth } from "../hooks/useAuth.js";
import { placeOrders } from "../services/orders.js";

// Promotions · 2417219
import { calculateCheckout } from "../features/promotions/promoLogic.js";

// Identify an item using both its shop ID and menu item ID.
function isSameItem(item, itemId, vendorId) {
  return item.id === itemId && (item.vendorId ?? null) === (vendorId ?? null);
}

// CartProvider owns the cart and shares it with every component below it.
// The cart stays in localStorage; orders are saved in Firestore (2419247).
// No more passing cart props through Header, pages and lists (prop drilling).
export function CartProvider({ children }) {
  const [cart, setCart] = useLocalStorage("campuseats-cart", []);
  const { user } = useAuth();

  // Orders used to live in localStorage.
  // Clear the old copy because orders are now stored in Firestore.
  useEffect(() => {
    try {
      localStorage.removeItem("campuseats-orders");
    } catch {
      // storage blocked: nothing to clear
    }
  }, []);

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
  // Validate checkout totals before passing the order to Firestore.
  async function placeOrder(details, promo = null) {
    if (!user?.uid) {
      throw new Error("Log in to place an order.");
    }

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

    // Save one order per shop using Hazim's Firestore service.
    const ids = await placeOrders({
      cart,
      details,
      uid: user.uid,
      promo,
    });

    // Only clear the cart after Firestore saving succeeds.
    setCart([]);

    return ids;
  }

  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const total = calculateCheckout(cart, null).total;

  const value = {
    cart,
    count,
    total,
    addToCart,
    changeQty,
    removeFromCart,
    placeOrder,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
