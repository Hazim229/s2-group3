// Feature: Favourites · 2419247
// Owner: 2419247
// Looks up each favourite's shop name and current menu description.
// Read live from vendors/ and vendors/{id}/menu/, so nothing extra is copied into
// users/{uid}/favourites and older saved favourites show the details too.
import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useVendors } from '../../hooks/useVendors.js'

export function useFavouriteDetails(favourites) {
  const { vendors } = useVendors()
  const [items, setItems] = useState({}) // favourite id -> menu item data, or null if removed

  // Only re-read when the set of saved items changes, not on every snapshot.
  const key = favourites.map((f) => f.id).join(',')

  useEffect(() => {
    let cancelled = false
    Promise.all(
      favourites.map(async (fav) => {
        try {
          const snap = await getDoc(doc(db, 'vendors', fav.vendorId, 'menu', fav.itemId))
          return [fav.id, snap.exists() ? snap.data() : null]
        } catch {
          return [fav.id, null] // shop deleted: the menu rule refuses the read
        }
      }),
    ).then((pairs) => {
      if (!cancelled) setItems(Object.fromEntries(pairs))
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const shopNames = Object.fromEntries(vendors.map((v) => [v.id, v.name]))

  return {
    shopName: (fav) => shopNames[fav.vendorId],
    // undefined = still loading, null = no longer on the menu
    menuItem: (fav) => items[fav.id],
  }
}
