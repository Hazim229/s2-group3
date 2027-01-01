// Feature: Favourites · 2419247
// Owner: 2419247
// Looks up each favourite's shop name and current menu description.
// Read live from vendors/ and vendors/{id}/menu/, so nothing extra is copied into
// users/{uid}/favourites and older saved favourites show the details too.
import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useVendors } from '../../hooks/useVendors.js'
import { useNow } from '../../hooks/useNow.js'
import { useOnline } from '../../hooks/useOnline.js'
import { DEFAULT_HOURS, isShopOpenNow } from '../opening/openingService.js' // Opening hours · 2410687

export function useFavouriteDetails(favourites) {
  const { vendors } = useVendors()
  const now = useNow()
  const online = useOnline()
  const [items, setItems] = useState({}) // favourite id -> menu item data, or null if removed

  // Only re-read when the set of saved items changes or the internet is back, not on every snapshot.
  const key = favourites.map((f) => f.id).join(',')

  useEffect(() => {
    let cancelled = false
    Promise.all(
      favourites.map(async (fav) => {
        try {
          const snap = await getDoc(doc(db, 'vendors', fav.vendorId, 'menu', fav.itemId))
          return [fav.id, snap.exists() ? snap.data() : null]
        } catch (err) {
          // Refused by the menu rule: the shop was deleted, so the item is gone.
          // Anything else (offline and not saved on this device) is unknown, not gone.
          return [fav.id, err.code === 'permission-denied' ? null : undefined]
        }
      }),
    ).then((pairs) => {
      if (!cancelled) setItems(Object.fromEntries(pairs))
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, online])

  const shopNames = Object.fromEntries(vendors.map((v) => [v.id, v.name]))
  const shopsOpen = Object.fromEntries(
    vendors.map((v) => [v.id, isShopOpenNow(v.openingHours || DEFAULT_HOURS, now)]),
  )

  return {
    shopName: (fav) => shopNames[fav.vendorId],
    // undefined = still loading
    shopOpen: (fav) => shopsOpen[fav.vendorId],
    // undefined = still loading, null = no longer on the menu
    menuItem: (fav) => items[fav.id],
  }
}
