// Features : Ratings
// Owner : 2416443 @ Dinie
//Function : Handles Firestore operations for ratings and reviews, including submitting and retrieving reviews.
// reviews/{orderId}: the document ID is the order ID, so one order can only ever have one review.
// { orderId, userId, vendorId, rating, comment, createdAt }

import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "../../firebase.js";

export const MAX_COMMENT_LENGTH = 300;

// Newest first. Sorted here instead of with orderBy, so Firestore needs no composite index.
function toSortedList(snapshot) {
  const list = snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data({ serverTimestamps: "estimate" }),
  }));
  list.sort(
    (a, b) =>
      (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
  );
  return list;
}

// Save a review for one collected order.
// The order id is used as the document id. The security rules only allow "create",
// so a second review for the same order is rejected by Firestore itself.
export async function submitReview({ order, user, rating, comment }) {
  if (!user) throw new Error("Log in to write a review.");
  if (!order || order.status !== "collected") {
    throw new Error(
      "You can only review an order after you have collected it.",
    );
  }
  if (order.userId !== user.uid)
    throw new Error("You can only review your own orders.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }

  const text = comment.trim();
  if (!text) throw new Error("Write a short review.");
  if (text.length > MAX_COMMENT_LENGTH) {
    throw new Error(`Keep your review under ${MAX_COMMENT_LENGTH} characters.`);
  }

  try {
    await setDoc(doc(db, "reviews", order.id), {
      orderId: order.id,
      userId: user.uid,
      vendorId: order.vendorId,
      rating,
      comment: text,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (err.code === "permission-denied") {
      throw new Error(
        "This review could not be saved. The order may already have a review.",
      );
    }
    throw err;
  }
}

// Live list of the reviews for one vendor. Returns the function that stops listening.
export function subscribeToVendorReviews(vendorId, onData, onError) {
  const q = query(collection(db, "reviews"), where("vendorId", "==", vendorId));
  return onSnapshot(q, (snapshot) => onData(toSortedList(snapshot)), onError);
}

// Live list of the reviews written by one student. Used to know which orders are already reviewed.
export function subscribeToMyReviews(userId, onData, onError) {
  const q = query(collection(db, "reviews"), where("userId", "==", userId));
  return onSnapshot(q, (snapshot) => onData(toSortedList(snapshot)), onError);
}
