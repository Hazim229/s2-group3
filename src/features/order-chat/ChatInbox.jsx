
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

function ChatInbox() {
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

    async function loadChats() {
      try {
        // General Chat · 2410509
        const chatsQuery = query(
          collection(db, 'chats'),
          where('customerId', '==', user.uid),
          orderBy('updatedAt', 'desc'),
        )

        unsubscribeGeneralChats = onSnapshot(
          chatsQuery,
          async (snapshot) => {
            try {
              const chatList = await Promise.all(
                snapshot.docs.map(async (item) => {
                  const chat = {
                    id: item.id,
                    ...item.data(),
                  }

                  const vendorSnap = await getDoc(
                    doc(db, 'vendors', chat.vendorId),
                  )

                  return {
                    ...chat,
                    vendorName: vendorSnap.exists()
                      ? vendorSnap.data().name
                      : chat.vendorId,
                  }
                }),
              )

              if (active) setChats(chatList)
            } catch (err) {
              if (active) setError(err.message)
            }
          },
          (err) => {
            if (active) setError(err.message)
          },
        )

        // Order Chat · 2410509
        // Find orders belonging to the signed-in student.
        const ordersQuery = query(
          collection(db, 'orders'),
          where('userId', '==', user.uid),
        )

        unsubscribeOrders = onSnapshot(
          ordersQuery,
          async (snapshot) => {
            if (!active) return

            try {
              // Remove old message listeners before refreshing orders.
              messageUnsubscribers.forEach((unsubscribe) => unsubscribe())
              messageUnsubscribers = []

              setOrderChats([])

              // Get actual vendor names for the student's orders.
              const orders = await Promise.all(
                snapshot.docs.map(async (orderItem) => {
                  const order = {
                    id: orderItem.id,
                    ...orderItem.data(),
                  }

                  const vendorSnap = await getDoc(
                    doc(db, 'vendors', order.vendorId),
                  )

                  return {
                    ...order,
                    vendorName: vendorSnap.exists()
                      ? vendorSnap.data().name
                      : order.vendorId,
                  }
                }),
              )

              if (!active) return

              orders.forEach((order) => {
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
                        vendorName: order.vendorName,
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
            } catch (err) {
              if (active) setError(err.message)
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
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadChats()

    return () => {
      active = false
      unsubscribeGeneralChats()
      unsubscribeOrders()
      messageUnsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }, [user])

  if (loading) return <p>Loading your chats...</p>

  return (
    <section>
      <h2 className="section-title">My Chats</h2>

      {error && <p role="alert">{error}</p>}

      {/* General Chat · 2410509 */}
      <h3>General Chat</h3>

      {!error && chats.length === 0 && (
        <p className="muted">
          No general conversations yet. Visit a vendor to start chatting!
        </p>
      )}

      {chats.map((chat) => (
        <Link
          key={chat.id}
          to={`/chat/${chat.id}`}
          style={{
            display: 'block',
            padding: '16px',
            marginBottom: '10px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <strong>{chat.vendorName}</strong>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            {chat.lastMessage || 'No messages yet'}
          </p>
        </Link>
      ))}

      {/* Order Chat · 2410509 */}
      <h3 style={{ marginTop: '28px' }}>Order Chat</h3>

      {!error && orderChats.length === 0 && (
        <p className="muted">
          No order conversations yet.
        </p>
      )}

      {orderChats.map((chat) => (
        <Link
          key={chat.id}
          to={`/orders/${chat.id}/chat`}
          style={{
            display: 'block',
            padding: '16px',
            marginBottom: '10px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <strong>{chat.vendorName}</strong>

          <p
            style={{
              margin: '4px 0',
              fontSize: '13px',
              color: '#08796F',
            }}
          >
            Order #{chat.id}
          </p>

          <p className="muted" style={{ margin: '6px 0 0' }}>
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

export default ChatInbox
