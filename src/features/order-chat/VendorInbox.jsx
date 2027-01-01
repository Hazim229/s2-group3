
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
  limit,
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'

function VendorInbox() {
  const { user } = useAuth()

  const [chats, setChats] = useState([])
  const [orderChats, setOrderChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let active = true
    let unsubscribeGeneralChats = () => {}
    let unsubscribeOrders = () => {}
    let messageUnsubscribers = []

    async function loadVendorChats() {
      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid))

        if (!userSnap.exists() || userSnap.data().role !== 'vendor') {
          throw new Error('Only vendor accounts can access this inbox.')
        }

        // General Chat · 2410509
        const chatsQuery = query(
          collection(db, 'chats'),
          where('vendorUid', '==', user.uid),
          orderBy('updatedAt', 'desc'),
        )

        unsubscribeGeneralChats = onSnapshot(
          chatsQuery,
          (snapshot) => {
            if (!active) return

            setChats(
              snapshot.docs.map((item) => ({
                id: item.id,
                ...item.data(),
              })),
            )
          },
          (err) => {
            if (active) setError(err.message)
          },
        )

        // Order Chat · 2410509
        // Only listen to orders belonging to this vendor.
        const ordersQuery = query(
          collection(db, 'orders'),
          where('vendorOwnerUid', '==', user.uid),
        )

        unsubscribeOrders = onSnapshot(
          ordersQuery,
          (snapshot) => {
            if (!active) return

            // Clean up previous message listeners before refreshing.
            messageUnsubscribers.forEach((unsubscribe) => unsubscribe())
            messageUnsubscribers = []

            setOrderChats([])

            snapshot.docs.forEach((orderItem) => {
              const order = {
                id: orderItem.id,
                ...orderItem.data(),
              }

              // Listen for the latest message in this order.
              const latestMessageQuery = query(
                collection(db, 'orders', order.id, 'messages'),
                orderBy('createdAt', 'desc'),
                limit(1),
              )

              const unsubscribeMessage = onSnapshot(
                latestMessageQuery,
                (messageSnapshot) => {
                  if (!active) return

                  if (messageSnapshot.empty) {
                    setOrderChats((previous) =>
                      previous.filter((item) => item.id !== order.id),
                    )
                    return
                  }

                  const latestMessage = {
                    id: messageSnapshot.docs[0].id,
                    ...messageSnapshot.docs[0].data(),
                  }

                  setOrderChats((previous) => {
                    const updatedOrderChat = {
                      id: order.id,
                      customerName: order.customerName || 'Customer',
                      latestMessage,
                    }

                    const remaining = previous.filter(
                      (item) => item.id !== order.id,
                    )

                    return [...remaining, updatedOrderChat].sort(
                      (a, b) => {
                        const timeA =
                          a.latestMessage.createdAt?.toMillis?.() || 0
                        const timeB =
                          b.latestMessage.createdAt?.toMillis?.() || 0

                        return timeB - timeA
                      },
                    )
                  })
                },
                (err) => {
                  if (active) setError(err.message)
                },
              )

              messageUnsubscribers.push(unsubscribeMessage)
            })

            setLoading(false)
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
      unsubscribeGeneralChats()
      unsubscribeOrders()
      messageUnsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }, [user])

  if (loading) return <p>Loading vendor inbox...</p>

  return (
    <section>
      <h2 className="section-title">Customer Messages</h2>

      {error && <p role="alert">{error}</p>}

      {/* General Chat · 2410509 */}
      <h3>General Chat</h3>

      {!error && chats.length === 0 && (
        <p className="muted">No general conversations yet.</p>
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
            color: 'inherit',
          }}
        >
          <strong>{chat.customerName || 'Customer'}</strong>
          <p style={{ margin: '6px 0 0' }}>
            {chat.lastMessage || 'No messages yet'}
          </p>
        </Link>
      ))}

      {/* Order Chat · 2410509 */}
      <h3 style={{ marginTop: '28px' }}>Order Chat</h3>

      {!error && orderChats.length === 0 && (
        <p className="muted">No order conversations yet.</p>
      )}

      {orderChats.map((chat) => (
        <Link
          key={chat.id}
          to={`/orders/${chat.id}/chat`}
          style={{
            display: 'block',
            padding: '16px',
            marginBottom: '12px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <strong>{chat.customerName}</strong>
          <p style={{ margin: '4px 0', fontSize: '13px', color: '#08796F' }}>
            Order #{chat.id}
          </p>
          <p style={{ margin: '6px 0 0' }}>
            {chat.latestMessage.text}
          </p>
          <small style={{ color: '#777' }}>
            {chat.latestMessage.createdAt?.toDate
              ? chat.latestMessage.createdAt.toDate().toLocaleString()
              : ''}
          </small>
        </Link>
      ))}
    </section>
  )
}

export default VendorInbox
