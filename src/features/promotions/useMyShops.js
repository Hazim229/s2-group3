// Feature: Promotions
// Owner: 2417219

import { useEffect, useState } from "react";
import { collection, doc, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase.js";

// Initial state for a user's role and owned shops.
function initialState(uid) {
  return {
    uid,
    role: null,
    shops: [],
    roleReady: false,
    shopsReady: false,
    error: null,
  };
}

// Find the signed-in user's role and the shops they own.
export function useMyShops(uid) {
  const [state, setState] = useState(() => initialState(null));

  useEffect(() => {
    setState(initialState(uid));

    if (!uid) return;

    let listening = true;

    function onError(error) {
      if (!listening) return;

      setState((previous) => ({
        ...previous,
        error: error.message,
      }));
    }

    // Listener 1: Read the current user's role.
    const stopRole = onSnapshot(
      doc(db, "users", uid),
      (snapshot) => {
        if (!listening) return;

        setState((previous) => ({
          ...previous,
          role: snapshot.exists() ? (snapshot.data().role ?? null) : null,
          roleReady: true,
        }));
      },
      onError,
    );

    // Listener 2: Read only shops owned by this user.
    const shopsQuery = query(
      collection(db, "vendors"),
      where("ownerUid", "==", uid),
    );

    const stopShops = onSnapshot(
      shopsQuery,
      (snapshot) => {
        if (!listening) return;

        const shops = snapshot.docs.map((shop) => ({
          ...shop.data(),
          id: shop.id,
        }));

        setState((previous) => ({
          ...previous,
          shops,
          shopsReady: true,
        }));
      },
      onError,
    );

    // Stop both listeners when the account changes
    // or the component is removed.
    return () => {
      listening = false;
      stopRole();
      stopShops();
    };
  }, [uid]);

  // No authenticated user.
  if (!uid) {
    return {
      role: null,
      shops: [],
      loading: false,
      error: null,
    };
  }

  // Avoid showing the previous user's data during an account change.
  if (state.uid !== uid) {
    return {
      role: null,
      shops: [],
      loading: true,
      error: null,
    };
  }

  return {
    role: state.role,
    shops: state.role === "vendor" && !state.error ? state.shops : [],
    loading: !state.error && (!state.roleReady || !state.shopsReady),
    error: state.error,
  };
}
