// Feature: Opening hours 
// Matric: 2410687
// Author: Aizam

import React, { useState, useEffect } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

function OpeningHours({ vendorId, isVendor = false }) {
  const [hours, setHours] = useState({ open: "08:00", close: "22:00", isClosed: false });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Listen live to vendor opening hours
  useEffect(() => {
    if (!vendorId) return;

    // 1. Existing listener for opening hours
    const vendorRef = doc(db, "vendors", vendorId);
    const unsubscribe = onSnapshot(vendorRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.openingHours) setHours(data.openingHours);
      }
    });
    return () => unsubscribe();
  }, [vendorId]);

  const handleSaveHours = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    try {
      await updateDoc(doc(db, "vendors", vendorId), {
        openingHours: hours,
      });
      setStatusMsg("Opening hours updated live.");
    } catch (err) {
      setStatusMsg("Error updating hours: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: "1rem", border: "1px solid #ddd", borderRadius: "8px" }}>
      <h3>Opening Hours &amp; Availability</h3>

      {/* Live Status Banner for Students & Vendors */}
      <p>
        <strong>Status:</strong>{" "}
        {hours.isClosed ? (
          <span style={{ color: "red" }}>Closed Now</span>
        ) : (
          <span style={{ color: "green" }}>
            Open ({hours.open} - {hours.close})
          </span>
        )}
      </p>

      {/* Vendor Controls to Edit Opening Hours */}
      {isVendor && (
        <form onSubmit={handleSaveHours} style={{ marginBottom: "1rem" }}>
          <label style={{ marginRight: "8px" }}>
            Open:{" "}
            <input
              type="time"
              value={hours.open}
              onChange={(e) => setHours({ ...hours, open: e.target.value })}
            />
          </label>
          <label style={{ marginRight: "8px" }}>
            Close:{" "}
            <input
              type="time"
              value={hours.close}
              onChange={(e) => setHours({ ...hours, close: e.target.value })}
            />
          </label>
          <label style={{ marginRight: "8px" }}>
            <input
              type="checkbox"
              checked={hours.isClosed}
              onChange={(e) => setHours({ ...hours, isClosed: e.target.checked })}
            />{" "}
            Temporarily Closed
          </label>
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Hours"}
          </button>
        </form>
      )}

      {statusMsg && <p>{statusMsg}</p>}
    </div>
  );
}
export default OpeningHours;