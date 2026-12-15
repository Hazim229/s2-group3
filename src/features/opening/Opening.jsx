// Feature: Opening hours and sold out
// Matric: 2410687
// Author: Aizam

import React, { useState, useEffect } from "react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../firebase"; // Adjust path if your firebase config is in another folder

export default function Opening({ vendorId, isVendor = false }) {
  const [hours, setHours] = useState({ open: "08:00", close: "22:00", isClosed: false });
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Listen live to vendor opening hours and menu items
  useEffect(() => {
    if (!vendorId) return;
    const vendorRef = doc(db, "vendors", vendorId);
    const unsubscribe = onSnapshot(vendorRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.openingHours) setHours(data.openingHours);
        if (Array.isArray(data.items)) setItems(data.items);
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

  const toggleSoldOut = async (index) => {
    const updatedItems = items.map((item, idx) =>
      idx === index ? { ...item, soldOut: !item.soldOut } : item
    );
    setItems(updatedItems);
    try {
      await updateDoc(doc(db, "vendors", vendorId), {
        items: updatedItems,
      });
    } catch (err) {
      setStatusMsg("Error updating item status: " + err.message);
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

      {/* Live Menu Availability / Sold Out List */}
      <h4>Menu Items</h4>
      {items.length === 0 ? (
        <p>No menu items listed yet.</p>
      ) : (
        <ul>
          {items.map((item, idx) => (
            <li key={item.id || idx} style={{ marginBottom: "6px" }}>
              <span style={{ textDecoration: item.soldOut ? "line-through" : "none" }}>
                {item.name}
              </span>{" "}
              {item.soldOut && <strong style={{ color: "red" }}>[SOLD OUT]</strong>}
              {isVendor && (
                <button
                  type="button"
                  onClick={() => toggleSoldOut(idx)}
                  style={{ marginLeft: "10px" }}
                >
                  {item.soldOut ? "Mark Available" : "Mark Sold Out"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {statusMsg && <p>{statusMsg}</p>}
    </div>
  );
}