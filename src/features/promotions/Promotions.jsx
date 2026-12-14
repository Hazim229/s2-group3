// Feature: Promotions
// Owner: 2417219

import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";
import { Loading } from "../../components/Status.jsx";
import { useMyShops } from "./useMyShops.js";
import { usePromos } from "./usePromos.js";
import { setPromoActive, deletePromo } from "./promoService.js";
import PromoForm from "./PromoForm.jsx";
import PromoList from "./PromoList.jsx";

// Manage promotions for one selected shop.
function ShopPromotions({ shop }) {
  const { promos, loading, error, fromCache, hasPendingWrites } = usePromos(
    shop.id,
  );

  const [busyId, setBusyId] = useState(null);
  const [savingMessage, setSavingMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleToggle(promo) {
    if (busyId) return;

    setActionError("");
    setSuccess("");
    setBusyId(promo.id);
    setSavingMessage(`Updating ${promo.code}...`);

    try {
      const nextActive = !promo.active;

      await setPromoActive(promo.id, nextActive);

      setSuccess(
        `${promo.code} ${nextActive ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      setActionError(err.message || "Could not update the promotion.");
    } finally {
      setBusyId(null);
      setSavingMessage("");
    }
  }

  async function handleDelete(promo) {
    if (busyId) return;

    const confirmed = window.confirm(`Delete promotion ${promo.code}?`);

    if (!confirmed) return;

    setActionError("");
    setSuccess("");
    setBusyId(promo.id);
    setSavingMessage(`Deleting ${promo.code}...`);

    try {
      await deletePromo(promo.id);
      setSuccess(`${promo.code} deleted successfully.`);
    } catch (err) {
      setActionError(err.message || "Could not delete the promotion.");
    } finally {
      setBusyId(null);
      setSavingMessage("");
    }
  }

  return (
    <>
      <h3>{shop.name || shop.id}</h3>

      <p className="muted">Manage promotion codes for this shop.</p>

      {fromCache && <p className="muted">Showing cached promotion data.</p>}

      {hasPendingWrites && (
        <p className="muted" role="status">
          Some changes are waiting for synchronization.
        </p>
      )}

      <PromoForm shopId={shop.id} disabled={loading || Boolean(error)} />

      <h3 className="section-title">Your promotions ({promos.length})</h3>

      {savingMessage && (
        <p className="muted" role="status">
          {savingMessage}
        </p>
      )}

      {actionError && (
        <p className="card error" role="alert">
          {actionError}
        </p>
      )}

      {success && <p role="status">{success}</p>}

      {loading ? (
        <Loading />
      ) : error ? (
        <p className="card error" role="alert">
          Could not load promotions: {error}
        </p>
      ) : (
        <PromoList
          promos={promos}
          onToggle={handleToggle}
          onDelete={handleDelete}
          busyId={busyId}
        />
      )}
    </>
  );
}

// Main Promotions page.
export default function Promotions() {
  const { user, loading: authLoading } = useAuth();

  const { role, shops, loading, error } = useMyShops(user?.uid);

  const [selectedShopId, setSelectedShopId] = useState("");

  if (authLoading || loading) {
    return <Loading />;
  }

  if (error) {
    return (
      <p className="card error" role="alert">
        Could not load vendor information: {error}
      </p>
    );
  }

  if (!user || role !== "vendor") {
    return (
      <section>
        <h2 className="section-title">Manage Promotions</h2>

        <p className="card error">This page is available to vendors only.</p>

        <Link to="/">Browse vendors</Link>
      </section>
    );
  }

  if (shops.length === 0) {
    return (
      <section>
        <h2 className="section-title">Manage Promotions</h2>

        <p className="card muted">
          No shop is linked to your vendor account. Please contact the group
          administrator.
        </p>

        <Link to="/">Browse vendors</Link>
      </section>
    );
  }

  // Select an owned shop only.
  // If no shop has been selected, use the first owned shop.
  const selectedShop =
    shops.find((shop) => shop.id === selectedShopId) || shops[0];

  return (
    <section>
      <h2 className="section-title">Manage Promotions</h2>

      {shops.length > 1 && (
        <div className="card form">
          <label htmlFor="promotion-shop">Select your shop</label>

          <select
            id="promotion-shop"
            value={selectedShop.id}
            onChange={(event) => setSelectedShopId(event.target.value)}
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name || shop.id}
              </option>
            ))}
          </select>
        </div>
      )}

      <ShopPromotions
        key={`${user.uid}_${selectedShop.id}`}
        shop={selectedShop}
      />
    </section>
  );
}
