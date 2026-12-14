// Feature: Promotions
// Owner: 2417219

function PromotionCheckout({
  shops,
  shopId,
  code,
  appliedPromo,
  applying,
  disabled,
  error,
  onShopChange,
  onCodeChange,
  onApply,
  onRemove,
}) {
  function handleSubmit(event) {
    event.preventDefault();

    if (disabled || applying || !shopId || !code.trim()) {
      return;
    }

    onApply();
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Apply promotion</h3>

      <p className="muted">
        Apply one promotion to items from a selected shop.
      </p>

      <label htmlFor="promo-shop">Select shop</label>
      <select
        id="promo-shop"
        value={shopId}
        onChange={(event) => onShopChange(event.target.value)}
        disabled={disabled || applying}
      >
        <option value="">Choose a shop</option>

        {shops.map((shop) => (
          <option key={shop.id} value={shop.id}>
            {shop.name}
          </option>
        ))}
      </select>

      <label htmlFor="checkout-promo-code">Promotion code</label>

      <input
        id="checkout-promo-code"
        type="text"
        value={code}
        onChange={(event) => onCodeChange(event.target.value)}
        placeholder="e.g. RAYA10"
        autoComplete="off"
        disabled={disabled || applying}
      />

      <p className="muted">Promotion codes are not case-sensitive.</p>

      <button
        type="submit"
        className="btn"
        disabled={disabled || applying || !shopId || !code.trim()}
      >
        {applying ? "Checking promotion..." : "Apply promotion"}
      </button>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {appliedPromo && (
        <div role="status">
          <p className="cart-name">{appliedPromo.code} applied</p>

          <p className="muted">
            {appliedPromo.discountPercent}% discount on selected shop items.
          </p>

          <button
            type="button"
            className="link danger"
            onClick={onRemove}
            disabled={disabled || applying}
          >
            Remove promotion
          </button>
        </div>
      )}
    </form>
  );
}

export default PromotionCheckout;
