// One row in the cart. It shows data and reports button clicks upward; it owns no state.
function CartItem({ line, onChangeQty, onRemove, disabled = false }) {
  const { item, qty } = line;

  return (
    <li className="cart-line">
      <div>
        <p className="cart-name">{item.name}</p>
        <p className="muted">RM {item.price.toFixed(2)} each</p>
      </div>

      <div className="qty">
        <button
          type="button"
          aria-label={`Remove one ${item.name}`}
          onClick={() => onChangeQty(item.id, -1, item.vendorId)}
          disabled={disabled}
        >
          −
        </button>

        <span>{qty}</span>

        <button
          type="button"
          aria-label={`Add one ${item.name}`}
          onClick={() => onChangeQty(item.id, 1, item.vendorId)}
          disabled={disabled}
        >
          +
        </button>
      </div>

      <p className="line-total">RM {(item.price * qty).toFixed(2)}</p>

      <button
        type="button"
        className="link danger"
        onClick={() => onRemove(item.id, item.vendorId)}
        disabled={disabled}
      >
        Remove
      </button>
    </li>
  );
}

export default CartItem;
