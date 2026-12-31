// Feature: Opening hours
// Matric: 2410687
// Author: Aizam

import { useEffect, useState } from "react";
import {
  DEFAULT_HOURS,
  isShopOpenNow,
  subscribeOpeningHours,
  updateOpeningHours,
} from "./openingService.js";
import "./opening.css";

function OpeningHours({ vendorId, isVendor = false }) {
  const [hours, setHours] = useState(DEFAULT_HOURS);
  const [now, setNow] = useState(() => new Date());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!vendorId) return;
    const unsubscribe = subscribeOpeningHours(vendorId, (data) => {
      setHours((prev) => ({ ...prev, ...data }));
    });
    return () => unsubscribe();
  }, [vendorId]);

  // Re-check the clock every 30 seconds so Open/Closed stays accurate
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const openNow = isShopOpenNow(hours, now);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!vendorId) return;
    setSaving(true);
    try {
      await updateOpeningHours(vendorId, hours);
    } finally {
      setSaving(false);
    }
  };

  async function handleToggle(nextIsOpen) {
    if (!vendorId) return;
    const previous = hours;
    const updated = { ...hours, isOpen: nextIsOpen };
    setHours(updated);
    try {
      await updateOpeningHours(vendorId, updated);
    } catch (err) {
      console.error("Failed to update shop status:", err);
      setHours(previous);
    }
  }

  return (
    <div className="opening-card">
      <div className="opening-header">
        <h3>Opening Hours</h3>
        <span className={`status-badge ${openNow ? "open" : "closed"}`}>
          {openNow ? "Open" : "Closed"} ({hours.openTime} - {hours.closeTime})
        </span>
      </div>

      {isVendor ? (
        <form className="opening-form" onSubmit={handleSave}>
          <div className="opening-toggle-buttons" style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <button
              type="button"
              className="btn"
              disabled={hours.isOpen}
              onClick={() => handleToggle(true)}
            >
              Open Shop
            </button>
            <button
              type="button"
              className="btn"
              disabled={!hours.isOpen}
              onClick={() => handleToggle(false)}
            >
              Close Shop
            </button>
          </div>

          <div className="time-row">
            <label>
              Open
              <input
                type="time"
                value={hours.openTime}
                onChange={(e) => setHours({ ...hours, openTime: e.target.value })}
              />
            </label>
            <label>
              Close
              <input
                type="time"
                value={hours.closeTime}
                onChange={(e) => setHours({ ...hours, closeTime: e.target.value })}
              />
            </label>
          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Hours"}
          </button>
        </form>
      ) : (
        <p className="opening-text">
          Daily: {hours.openTime} - {hours.closeTime}
        </p>
      )}
    </div>
  );
}

export default OpeningHours;