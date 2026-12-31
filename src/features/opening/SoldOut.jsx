// Feature: Sold out menu items
// Matric: 2410687
// Author: Aizam

import { useEffect, useState } from "react";
import { subscribeMenuAvailability, toggleItemAvailable } from "./openingService.js";
import "./opening.css";

function SoldOut({ vendorId, isVendor = false }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!vendorId) return;
    const unsubscribe = subscribeMenuAvailability(vendorId, setItems);
    return () => unsubscribe();
  }, [vendorId]);

  const handleToggle = async (item) => {
    if (!vendorId) return;
    const currentlyAvailable = item.available !== false;
    await toggleItemAvailable(vendorId, item.id, currentlyAvailable);
  };

  return (
    <div className="opening-card">
      <h3>Menu Availability</h3>
      {items.length === 0 ? (
        <p className="opening-text">No menu items found.</p>
      ) : (
        <ul className="soldout-list">
          {items.map((item) => {
            const isAvailable = item.available !== false;
            return (
              <li key={item.id} className="soldout-item">
                <span className={!isAvailable ? "item-soldout" : ""}>
                  {item.name}
                </span>
                {isVendor ? (
                  <button
                    type="button"
                    className={!isAvailable ? "btn-restore" : "btn-soldout"}
                    onClick={() => handleToggle(item)}
                  >
                    {isAvailable ? "Mark Sold Out" : "Mark Available"}
                  </button>
                ) : (
                  !isAvailable && <span className="status-badge closed">Sold Out</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
export default SoldOut;