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
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'

function ChatInbox() {
  const { user } = useAuth()
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let active = true

    setLoading(true)
    setError('')

    const chatsQuery = query(
      collection(db, 'chats'),
      where('customerId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
    )

    const unsubscribe = onSnapshot(
      chatsQuery,
      async (snapshot) => {
        try {
          const chatList = await Promise.all(
            snapshot.docs.map(async (item) => {
              const chat = { id: item.id, ...item.data() }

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

          if (active) {
            setChats(chatList)
            setLoading(false)
            setError('')
          }
        } catch (err) {
          if (active) {
            setError(err.message)
            setLoading(false)
          }
        }
      },
      (err) => {
        if (active) {
          setError(err.message)
          setLoading(false)
        }
      },
    )

    return () => {
      active = false
      unsubscribe()
    }
  }, [user])

  if (loading) return <p>Loading your chats...</p>

  return (
    <section>
      <h2 className="section-title">My Chats</h2>

      {error && <p role="alert">{error}</p>}

      {!error && chats.length === 0 && (
        <p className="muted">
          You have no conversations yet. Visit a vendor to start chatting!
        </p>
      )}

      {!error && chats.map((chat) => (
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
    </section>
  )
}

export default ChatInbox
