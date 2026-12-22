// Feature: Opening hours and sold out (Firestore service)
// Matric: 2410687
// Author: Aizam

import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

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

export function toggleItemSoldOut(vendorId, itemId, currentSoldOut) {
  return updateDoc(doc(db, "vendors", vendorId, "menu", itemId), {
    soldOut: !currentSoldOut,
  });
}