// Feature: Favourites · 2419247
// Owner: 2419247
// Data: users/{uid}/favourites/{vendorId}_{itemId}
import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'

// One doc per saved menu item. The id joins shop and item so the same
// item can't be saved twice, and so isFavourite() is a quick lookup.
export function favouriteId(item) {
  return `${item.vendorId}_${item.id}`
}

// Live list of the signed-in user's favourites, plus toggle().
// Guests get an empty list and canSave = false.
export function useFavourites() {
  const { user } = useAuth()
  const [favourites, setFavourites] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) {
      setFavourites([])
      setLoading(false)
      return undefined
    }
    setLoading(true)
    const favQuery = query(
      collection(db, 'users', user.uid, 'favourites'),
      orderBy('addedAt', 'desc'),
    )
    const stop = onSnapshot(
      favQuery,
      (snapshot) => {
        setFavourites(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return stop
  }, [user])

  const savedIds = new Set(favourites.map((f) => f.id))

  function isFavourite(item) {
    return savedIds.has(favouriteId(item))
  }

  // Add if not saved yet, remove if it is.
  function toggle(item) {
    if (!user) return
    const ref = doc(db, 'users', user.uid, 'favourites', favouriteId(item))
    const saving = isFavourite(item)
      ? deleteDoc(ref)
      : setDoc(ref, {
          vendorId: item.vendorId,
          itemId: item.id,
          name: item.name,
          price: item.price,
          category: item.category || '',
          addedAt: serverTimestamp(),
        })

    // Firestore shows the change at once and sends it when there is internet. Offline, the
    // promise only finishes later, so don't wait for it or the heart would stay disabled.
    saving.catch((err) => console.error('Could not save the favourite:', err))
  }

  return { favourites, loading, error, canSave: Boolean(user), isFavourite, toggle }
}
