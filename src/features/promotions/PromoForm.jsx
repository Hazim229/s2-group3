// Feature: Promotions
// Owner: 2417219

import { useState } from "react";
import { createPromo } from "./promoService.js";
import { normalizeCode, isValidCode, isValidPercent } from "./promoLogic.js";

export default function PromoForm({ shopId, disabled = false }) {
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || disabled) return;

    setError("");
    setSuccess("");

    const normalizedCode = normalizeCode(code);
    const discountPercent = Number(percent);

    if (!isValidCode(normalizedCode)) {
      setError("Use 3 to 12 letters or numbers for the promotion code.");
      return;
    }

    if (!isValidPercent(discountPercent)) {
      setError("Discount must be a whole number between 1 and 100.");
      return;
    }

    if (!navigator.onLine) {
      setError("Creating a promotion requires an internet connection.");
      return;
    }

    setBusy(true);

    try {
      await createPromo({
        shopId,
        code: normalizedCode,
        discountPercent,
      });

      setSuccess(`Promotion ${normalizedCode} created successfully.`);
      setCode("");
      setPercent("");
    } catch (err) {
      setError(err.message || "Could not create the promotion.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Create a promotion</h3>

      <label htmlFor="promo-code">Promotion code</label>

      <input
        id="promo-code"
        type="text"
        placeholder="e.g. RAYA10"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        disabled={busy || disabled}
        required
      />

      <p className="muted">
        Use 3–12 letters or numbers. Codes are not case-sensitive.
      </p>

      <label htmlFor="promo-percent">Discount percentage (%)</label>

      <input
        id="promo-percent"
        type="number"
        min="1"
        max="100"
        step="1"
        placeholder="e.g. 10"
        value={percent}
        onChange={(event) => setPercent(event.target.value)}
        disabled={busy || disabled}
        required
      />

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {success && <p role="status">{success}</p>}

      <button type="submit" className="btn" disabled={busy || disabled}>
        {busy ? "Creating..." : "Create promotion"}
      </button>
    </form>
  );
}
