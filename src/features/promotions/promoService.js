// Feature: Promotions
// Owner: 2417219

import {
  doc,
  getDoc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../../firebase.js";
import {
  normalizeCode,
  isValidCode,
  isValidPercent,
  promoDocId,
} from "./promoLogic.js";

// Check that an ID can be used as a Firestore document ID.
function isValidId(id) {
  return (
    typeof id === "string" &&
    id.trim() !== "" &&
    !id.includes("/") &&
    id !== "." &&
    id !== ".."
  );
}

// Validate the shop and normalize the promotion code.
function validatePromoInput(shopId, inputCode) {
  if (!isValidId(shopId)) {
    throw new Error("Please select a valid shop.");
  }

  const code = normalizeCode(inputCode);

  if (!isValidCode(code)) {
    throw new Error("Use 3 to 12 letters or numbers for the code.");
  }

  return code;
}

// CREATE: Save a new promotion without overwriting an existing code.
export async function createPromo({ shopId, code, discountPercent }) {
  const normalizedCode = validatePromoInput(shopId, code);

  if (!isValidPercent(discountPercent)) {
    throw new Error("Discount must be a whole number between 1 and 100.");
  }

  const id = promoDocId(shopId, normalizedCode);
  const promoRef = doc(db, "promos", id);

  // A transaction prevents two requests from creating
  // the same promotion code at the same time.
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(promoRef);

    if (snapshot.exists()) {
      throw new Error("This promotion code already exists for this shop.");
    }

    transaction.set(promoRef, {
      shopId,
      code: normalizedCode,
      discountPercent,
      active: true,
      createdAt: serverTimestamp(),
    });
  });

  return id;
}

// READ: Find a promotion belonging to a specific shop.
export async function findPromo(
  shopId,
  inputCode,
  { fromServer = false } = {},
) {
  const code = validatePromoInput(shopId, inputCode);
  const id = promoDocId(shopId, code);
  const promoRef = doc(db, "promos", id);

  const snapshot = fromServer
    ? await getDocFromServer(promoRef)
    : await getDoc(promoRef);

  const result = {
    promo: null,
    fromCache: snapshot.metadata.fromCache,
    hasPendingWrites: snapshot.metadata.hasPendingWrites,
  };

  if (!snapshot.exists()) {
    return result;
  }

  const data = snapshot.data();

  // Check that the returned document matches the requested promotion.
  if (
    data.shopId !== shopId ||
    data.code !== code ||
    !isValidPercent(data.discountPercent) ||
    typeof data.active !== "boolean"
  ) {
    throw new Error("This promotion contains invalid data.");
  }

  return {
    ...result,
    promo: {
      ...data,
      id: snapshot.id,
    },
  };
}

// UPDATE: Activate or deactivate an existing promotion.
export async function setPromoActive(promoId, active) {
  if (!isValidId(promoId) || typeof active !== "boolean") {
    throw new Error("Invalid promotion update.");
  }

  await updateDoc(doc(db, "promos", promoId), {
    active,
  });
}

// DELETE: Remove an existing promotion.
export async function deletePromo(promoId) {
  if (!isValidId(promoId)) {
    throw new Error("Invalid promotion ID.");
  }

  await deleteDoc(doc(db, "promos", promoId));
}
