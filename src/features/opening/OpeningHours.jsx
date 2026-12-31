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

export default function OpeningHours({ vendorId, isVendor = false }) {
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
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={Boolean(hours.isOpen)}
              onChange={(e) => setHours({ ...hours, isOpen: e.target.checked })}
            />
            <span>Store is open (uncheck to force close)</span>
          </label>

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