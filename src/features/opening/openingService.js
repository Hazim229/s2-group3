// Feature: Opening hours and sold out (Firestore service)
// Matric: 2410687
// Author: Aizam

import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

export const DEFAULT_HOURS = {
  isOpen: true,
  openTime: "08:00",
  closeTime: "22:00",
};

// Shared helper so OpeningHours, Home card, and Checkout all use the exact same logic
export function isShopOpenNow(hours, now = new Date()) {
  if (!hours || hours.isOpen === false) return false;
  if (!hours.openTime || !hours.closeTime) return Boolean(hours.isOpen);

  const [openH, openM] = hours.openTime.split(":").map(Number);
  const [closeH, closeM] = hours.closeTime.split(":").map(Number);

  const currentMins = now.getHours() * 60 + now.getMinutes();
  const openMins = openH * 60 + openM;
  const closeMins = closeH * 60 + closeM;

  // Normal daytime schedule (e.g., 08:00 - 22:00)
  if (openMins <= closeMins) {
    return currentMins >= openMins && currentMins < closeMins;
  }
  // Overnight schedule (e.g., 18:00 - 02:00)
  return currentMins >= openMins || currentMins < closeMins;
}

export function subscribeOpeningHours(vendorId, callback) {
  const vendorRef = doc(db, "vendors", vendorId);
  return onSnapshot(vendorRef, (snap) => {
    if (snap.exists() && snap.data().openingHours) {
      callback(snap.data().openingHours);
    }
  });
}

export function updateOpeningHours(vendorId, hours) {
  return updateDoc(doc(db, "vendors", vendorId), {
    openingHours: hours,
  });
}

export function subscribeMenuAvailability(vendorId, callback) {
  const menuRef = collection(db, "vendors", vendorId, "menu");
  return onSnapshot(menuRef, (snapshot) => {
    callback(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

// Updates `available` so menu and checkout stay in sync
export function toggleItemAvailable(vendorId, itemId, currentlyAvailable) {
  return updateDoc(doc(db, "vendors", vendorId, "menu", itemId), {
    available: !currentlyAvailable,
  });
}