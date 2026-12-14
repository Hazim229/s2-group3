import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useCart } from "../hooks/useCart.js";
import { useVendors } from "../hooks/useVendors.js";
import CartItem from "../components/CartItem.jsx";
import CheckoutForm from "../components/CheckoutForm.jsx";

// Promotions · 2417219
import PromotionCheckout from "../features/promotions/PromotionCheckout.jsx";
import {
  cartShopIds,
  calculateCheckout,
  normalizeCode,
  isValidCode,
} from "../features/promotions/promoLogic.js";
import { findPromo } from "../features/promotions/promoService.js";

function CartPage() {
  const { cart, changeQty, removeFromCart, placeOrder } = useCart();
  const { vendors } = useVendors();
  const navigate = useNavigate();

  const [shopId, setShopId] = useState("");
  const [code, setCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [applying, setApplying] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  // Prevent repeated requests before React finishes rendering.
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  const busy = applying || placingOrder;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Only shops that have items in the cart.
  const shopIds = cartShopIds(cart);

  const shops = shopIds.map((id) => ({
    id,
    name: vendors.find((vendor) => vendor.id === id)?.name ?? id,
  }));

  const activePromo =
    appliedPromo && shopIds.includes(appliedPromo.shopId) ? appliedPromo : null;

  const selectedShopRemoved = shopId !== "" && !shopIds.includes(shopId);

  const totals = calculateCheckout(cart, activePromo);

  // Remove a promotion when its shop is no longer in the cart.
  useEffect(() => {
    if (selectedShopRemoved) {
      setShopId("");
      setCode("");
      setAppliedPromo(null);
      setPromoError("");
      setCheckoutError("");
    }
  }, [selectedShopRemoved]);

  function handleShopChange(value) {
    if (busyRef.current) return;

    setShopId(value);
    setAppliedPromo(null);
    setPromoError("");
    setCheckoutError("");
  }

  function handleCodeChange(value) {
    if (busyRef.current) return;

    setCode(value);
    setAppliedPromo(null);
    setPromoError("");
    setCheckoutError("");
  }

  function handleRemovePromo() {
    if (busyRef.current) return;

    setAppliedPromo(null);
    setCode("");
    setPromoError("");
    setCheckoutError("");
  }

  async function handleApplyPromo() {
    if (busyRef.current) return;

    setPromoError("");
    setCheckoutError("");
    setAppliedPromo(null);

    if (!shopIds.includes(shopId)) {
      setPromoError("Please select a shop from your cart.");
      return;
    }

    const normalizedCode = normalizeCode(code);

    if (!isValidCode(normalizedCode)) {
      setPromoError("Use 3 to 12 letters or numbers for the code.");
      return;
    }

    if (!navigator.onLine) {
      setPromoError("Connect to the internet to apply a promotion.");
      return;
    }

    busyRef.current = true;
    setApplying(true);

    try {
      const result = await findPromo(shopId, normalizedCode, {
        fromServer: true,
      });

      if (!mountedRef.current) return;

      if (result.fromCache || result.hasPendingWrites) {
        setPromoError("Unable to verify this promotion. Please try again.");
        return;
      }

      if (!result.promo) {
        setPromoError("Promotion code not found for this shop.");
        return;
      }

      if (!result.promo.active) {
        setPromoError("This promotion is no longer active.");
        return;
      }

      const checked = calculateCheckout(cart, result.promo);

      if (!checked.ok || !checked.applies) {
        setPromoError("This promotion cannot be applied to your cart.");
        return;
      }

      setCode(normalizedCode);
      setAppliedPromo(result.promo);
    } catch (error) {
      console.error("Promotion validation failed:", error);

      if (mountedRef.current) {
        setPromoError("Unable to validate the promotion. Please try again.");
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setApplying(false);
      }
    }
  }

  function handleChangeQty(itemId, delta, vendorId) {
    if (busyRef.current) return;

    changeQty(itemId, delta, vendorId);
    setCheckoutError("");
  }

  function handleRemoveItem(itemId, vendorId) {
    if (busyRef.current) return;

    removeFromCart(itemId, vendorId);
    setCheckoutError("");
  }

  // Revalidate the promotion before saving orders to Firestore.
  // Promotions: 2417219
  // Firestore order integration: 2419247
  async function handlePlaceOrder(details) {
    if (busyRef.current) return;

    setCheckoutError("");

    if (!totals.ok || cart.length === 0) {
      setCheckoutError("Please check your cart before placing an order.");
      return;
    }

    // All orders now require a Firestore connection.
    if (!navigator.onLine) {
      setCheckoutError(
        activePromo
          ? "Connect to the internet to verify your promotion before checkout."
          : "Connect to the internet to place your order.",
      );
      return;
    }

    busyRef.current = true;
    setPlacingOrder(true);

    try {
      let verifiedPromo = null;

      if (activePromo) {
        const result = await findPromo(activePromo.shopId, activePromo.code, {
          fromServer: true,
        });

        if (!mountedRef.current) return;

        if (result.fromCache || result.hasPendingWrites) {
          setCheckoutError(
            "Unable to verify your promotion. Please try again.",
          );
          return;
        }

        if (!result.promo || !result.promo.active) {
          setAppliedPromo(null);
          setPromoError("This promotion is no longer available.");
          setCheckoutError(
            "Order not placed. Please review your updated total.",
          );
          return;
        }

        // Do not silently change a discount during checkout.
        if (result.promo.discountPercent !== activePromo.discountPercent) {
          setAppliedPromo(null);
          setPromoError("This promotion has changed. Please apply it again.");
          setCheckoutError("Order not placed. Please review your promotion.");
          return;
        }

        verifiedPromo = result.promo;
      }

      const finalTotals = calculateCheckout(cart, verifiedPromo);

      if (!finalTotals.ok) {
        setCheckoutError("Your cart contains invalid item data.");
        return;
      }

      if (verifiedPromo && !finalTotals.applies) {
        setCheckoutError("This promotion cannot be applied to your cart.");
        return;
      }

      if (!mountedRef.current) return;

      if (!navigator.onLine) {
        setCheckoutError(
          "Connection unavailable. Connect to the internet before checkout.",
        );
        return;
      }

      // Wait for all Firestore orders to be saved successfully.
      await placeOrder(details, verifiedPromo);

      if (!mountedRef.current) return;

      navigate("/orders");
    } catch (error) {
      console.error("Checkout failed:", error);

      if (mountedRef.current) {
        // Firestore refused the save (for example, the promotion was turned off
        // after it was checked). Nothing was saved and the cart is kept.
        setCheckoutError(
          error.code === "permission-denied"
            ? "Order not placed. Your promotion or cart may have changed. Please review your cart and try again."
            : error.message ||
                "Unable to complete checkout. Please check your orders and try again.",
        );
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setPlacingOrder(false);
      }
    }
  }

  if (cart.length === 0) {
    return (
      <section>
        <h2 className="section-title">Your cart</h2>
        <p className="muted">
          Your cart is empty. Pick something from a menu first.
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="section-title">Your cart</h2>

      <div className="cart-layout">
        <div>
          <div className="card">
            <ul className="cart-list">
              {cart.map((line) => (
                <CartItem
                  key={JSON.stringify([
                    line.item.vendorId ?? null,
                    line.item.id,
                  ])}
                  line={line}
                  onChangeQty={handleChangeQty}
                  onRemove={handleRemoveItem}
                  disabled={busy}
                />
              ))}
            </ul>

            <p className="muted">Subtotal: RM {totals.subtotal.toFixed(2)}</p>

            {activePromo && totals.applies && (
              <>
                <p className="muted">
                  Eligible subtotal: RM {totals.eligibleSubtotal.toFixed(2)}
                </p>

                <p className="price">
                  Discount ({activePromo.discountPercent}%): − RM{" "}
                  {totals.discount.toFixed(2)}
                </p>
              </>
            )}

            <p className="cart-total">Total: RM {totals.total.toFixed(2)}</p>

            {!totals.ok && (
              <p className="field-error" role="alert">
                Your cart contains invalid item data.
              </p>
            )}
          </div>

          <PromotionCheckout
            shops={shops}
            shopId={selectedShopRemoved ? "" : shopId}
            code={code}
            appliedPromo={activePromo}
            applying={applying}
            disabled={placingOrder || !totals.ok || shops.length === 0}
            error={promoError}
            onShopChange={handleShopChange}
            onCodeChange={handleCodeChange}
            onApply={handleApplyPromo}
            onRemove={handleRemovePromo}
          />
        </div>

        <div>
          <CheckoutForm
            onPlaceOrder={handlePlaceOrder}
            disabled={busy || !totals.ok}
            submitting={placingOrder}
          />

          {checkoutError && (
            <p className="field-error" role="alert">
              {checkoutError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default CartPage;
