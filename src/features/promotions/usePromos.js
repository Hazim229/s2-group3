// Feature: Promotions
// Owner: 2417219

import { useEffect, useState } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase.js";

function initialState(shopId) {
  return {
    shopId,
    promos: [],
    loading: Boolean(shopId),
    error: null,
    fromCache: false,
    hasPendingWrites: false,
  };
}

// Listen to all promotions belonging to the selected shop.
export function usePromos(shopId) {
  const [state, setState] = useState(() => initialState(null));

  useEffect(() => {
    setState(initialState(shopId));

    if (!shopId) return;

    let listening = true;

    const promosQuery = query(
      collection(db, "promos"),
      where("shopId", "==", shopId),
    );

    const unsubscribe = onSnapshot(
      promosQuery,
      { includeMetadataChanges: true },

      (snapshot) => {
        if (!listening) return;

        const promos = snapshot.docs.map((promoDoc) => ({
          ...promoDoc.data({
            serverTimestamps: "estimate",
          }),
          id: promoDoc.id,
          pending: promoDoc.metadata.hasPendingWrites,
        }));

        // Display the newest promotions first.
        promos.sort((a, b) => {
          const first = a.createdAt?.toMillis?.() ?? 0;
          const second = b.createdAt?.toMillis?.() ?? 0;

          return second - first;
        });

        setState({
          shopId,
          promos,
          loading: false,
          error: null,
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },

      (error) => {
        if (!listening) return;

        setState({
          shopId,
          promos: [],
          loading: false,
          error: error.message,
          fromCache: false,
          hasPendingWrites: false,
        });
      },
    );

    // Stop listening when the selected shop changes
    // or the component is removed.
    return () => {
      listening = false;
      unsubscribe();
    };
  }, [shopId]);

  // Prevent promotions from the previous shop appearing
  // while the newly selected shop is loading.
  const current = state.shopId === shopId ? state : initialState(shopId);

  return {
    promos: current.promos,
    loading: current.loading,
    error: current.error,
    fromCache: current.fromCache,
    hasPendingWrites: current.hasPendingWrites,
  };
}
