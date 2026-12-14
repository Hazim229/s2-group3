// Feature: Base · the signed-in user's orders from Firestore
// Owner: 2419247
import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { useAuth } from './useAuth.js'

// Live list of orders placed by the signed-in user, newest first.
// Sorted here instead of with orderBy, so Firestore needs no composite index.
export function useMyOrders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) {
      setOrders([])
      setLoading(false)
      return undefined
    }
    setLoading(true)
    setError(null)
    const myOrders = query(collection(db, 'orders'), where('userId', '==', user.uid))
    return onSnapshot(
      myOrders,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
        setOrders(list)
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
  }, [user])

  return { orders, loading, error }
}
