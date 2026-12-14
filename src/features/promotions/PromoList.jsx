// Feature: Promotions
// Owner: 2417219

export default function PromoList({ promos, onToggle, onDelete, busyId }) {
  if (promos.length === 0) {
    return (
      <p className="muted">
        No promotions yet. Create your first promotion above.
      </p>
    );
  }

  return (
    <ul className="order-list">
      {promos.map((promo) => (
        <li key={promo.id} className="card">
          <div>
            <p className="cart-name">{promo.code}</p>

            <p className="muted">{promo.discountPercent}% discount</p>

            <span className={`status ${promo.active ? "open" : "closed"}`}>
              {promo.active ? "Active" : "Inactive"}
            </span>

            {promo.pending && (
              <p className="muted">Waiting for synchronization...</p>
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              marginTop: "12px",
            }}
          >
            <button
              type="button"
              className="btn btn-outline"
              disabled={Boolean(busyId) || promo.pending}
              onClick={() => onToggle(promo)}
            >
              {busyId === promo.id
                ? "Saving..."
                : promo.active
                  ? "Deactivate"
                  : "Activate"}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={Boolean(busyId) || promo.pending}
              onClick={() => onDelete(promo)}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
