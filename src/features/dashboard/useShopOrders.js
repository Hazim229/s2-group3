// Features : Vendor Dashboard · live orders of one shop
// Owner : 2416443 @ Dinie
// function : this hook allows to get data of order from firestore for a specific shop, and listen to changes in real time.
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../firebase.js";

// The query filters on vendorOwnerUid (your own uid) so the security rules can see
// that you are only asking for orders you are allowed to read.
// Sorted here instead of with orderBy, so Firestore needs no composite index.
export function useShopOrders(shopId, uid) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const q = query(
      collection(db, "orders"),
      where("vendorOwnerUid", "==", uid),
      where("vendorId", "==", shopId),
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data({ serverTimestamps: "estimate" }),
        }));
        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
        );
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
  }, [shopId, uid]);

  return { orders, loading, error };
}
