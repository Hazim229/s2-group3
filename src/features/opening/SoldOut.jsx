// Feature: Sold out status
// Matric: 2410687
// Author: Aizam

import React, { useState, useEffect } from "react";
import { subscribeMenuAvailability, toggleItemSoldOut } from "./openingService.js";
import "./opening.css";

function SoldOut({ vendorId, isVendor = false }) {
  const [items, setItems] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!vendorId) return;
    const unsubMenu = subscribeMenuAvailability(vendorId, setItems);
    return () => unsubMenu();
  }, [vendorId]);

  const toggleSoldOut = async (item) => {
    setStatusMsg("");
    try {
      await toggleItemSoldOut(vendorId, item.id, item.soldOut);
    } catch (err) {
      setStatusMsg("Error updating item status: " + err.message);
    }
  };

  return (
    <div className="opening-card">
      <h3>Menu Availability</h3>
      {items.length === 0 ? (
        <p>No menu items listed yet.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} style={{ marginBottom: "6px" }}>
              <span className={item.soldOut ? "sold-out-text" : undefined}>
                {item.name}
              </span>{" "}
              {item.soldOut && <strong className="sold-out-badge">[SOLD OUT]</strong>}
              {isVendor && (
                <button
                  type="button"
                  onClick={() => toggleSoldOut(item)}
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
export default SoldOut;