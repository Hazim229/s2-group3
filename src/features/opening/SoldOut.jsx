// Feature: Sold out status
// Matric: 2410687
// Author: Aizam

import React, { useState, useEffect } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../firebase"; // Adjust path if needed

function SoldOut({ vendorId, isVendor = false }) {
  const [items, setItems] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!vendorId) return;
    const menuRef = collection(db, "vendors", vendorId, "menu");
    const unsubMenu = onSnapshot(menuRef, (snapshot) => {
      setItems(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsubMenu();
  }, [vendorId]);

  const toggleSoldOut = async (item) => {
    setStatusMsg("");
    try {
      await updateDoc(doc(db, "vendors", vendorId, "menu", item.id), {
        soldOut: !item.soldOut,
      });
    } catch (err) {
      setStatusMsg("Error updating item status: " + err.message);
    }
  };

  return (
    <div style={{ padding: "1rem", border: "1px solid #ddd", borderRadius: "8px" }}>
      <h4>Menu Availability</h4>
      {items.length === 0 ? (
        <p>No menu items listed yet.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} style={{ marginBottom: "6px" }}>
              <span style={{ textDecoration: item.soldOut ? "line-through" : "none" }}>
                {item.name}
              </span>{" "}
              {item.soldOut && <strong style={{ color: "red" }}>[SOLD OUT]</strong>}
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