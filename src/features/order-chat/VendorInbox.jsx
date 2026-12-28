// Feature: order-chat
// Owner: 2410509

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  doc,
  getDoc,
  getDocs,
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'

function VendorInbox() {
  const { user } = useAuth()
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    let active = true
    let unsubscribe = () => {}

    async function loadVendorChats() {
      try {
        // Check that the signed-in account has the vendor role.
        const userSnap = await getDoc(doc(db, 'users', user.uid))

        if (!userSnap.exists() || userSnap.data().role !== 'vendor') {
          throw new Error('Only vendor accounts can access this inbox.')
        }

        // Find shops owned by this vendor.
        const vendorQuery = query(
          collection(db, 'vendors'),
          where('ownerUid', '==', user.uid),
        )

        const vendorSnapshot = await getDocs(vendorQuery)
        const shopIds = vendorSnapshot.docs.map((item) => item.id)

        if (shopIds.length === 0) {
          if (active) setLoading(false)
          return
        }

        // Listen for conversations belonging to these shops.
        const chatsQuery = query(
        collection(db, 'chats'),
         where('vendorUid', '==', user.uid),
          orderBy('updatedAt', 'desc'),
         )

        unsubscribe = onSnapshot(
          chatsQuery,
          (snapshot) => {
            if (active) {
              const chatList = snapshot.docs.map((item) => ({
                id: item.id,
                ...item.data(),
              }))

              setChats(chatList)
              setLoading(false)
              setError('')
            }
          },
          (err) => {
            if (active) {
              setError(err.message)
              setLoading(false)
            }
          },
        )
      } catch (err) {
        if (active) {
          setError(err.message)
          setLoading(false)
        }
      }
    }

    loadVendorChats()

    return () => {
      active = false
      unsubscribe()
    }
  }, [user])

  if (loading) return <p>Loading vendor inbox...</p>

  return (
    <section>
      <h2 className="section-title">Customer Messages</h2>

      {error && <p role="alert">{error}</p>}

      {!error && chats.length === 0 && (
        <p className="muted">No customer conversations yet.</p>
      )}

      {chats.map((chat) => (
        <Link
          key={chat.id}
          to={`/chat/${chat.id}`}
          style={{
            display: 'block',
            padding: '16px',
            marginBottom: '12px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            textDecoration: 'none',
          }}
        >
          <strong>{chat.customerName || 'Customer'}</strong>
          <p>{chat.lastMessage || 'No messages yet'}</p>
        </Link>
      ))}
    </section>
  )
}

export default VendorInbox
