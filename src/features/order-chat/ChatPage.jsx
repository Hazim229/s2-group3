// Feature: order-chat
// Owner: 2410509

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'
import { sendMessage } from './chatService.js'

function formatDate(timestamp) {
  if (!timestamp?.toDate) return ''

  const date = timestamp.toDate()
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const isSameDay = (first, second) =>
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()

  if (isSameDay(date, today)) return 'Today'
  if (isSameDay(date, yesterday)) return 'Yesterday'

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatTime(timestamp) {
  if (!timestamp?.toDate) return ''

  return timestamp.toDate().toLocaleTimeString('en-MY', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function ChatPage() {
  const { chatId } = useParams()
  const { user } = useAuth()

  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [chatExists, setChatExists] = useState(false)

  useEffect(() => {
    if (!user || !chatId) {
      setLoading(false)
      return
    }

    let unsubscribeMessages = null
    let active = true

    setLoading(true)
    setError('')
    setMessages([])
    setChatExists(false)

    const chatRef = doc(db, 'chats', chatId)

    const unsubscribeChat = onSnapshot(
      chatRef,
      { includeMetadataChanges: true },
      (chatSnapshot) => {
        if (!active) return

        if (!chatSnapshot.exists()) {
          setChatExists(false)
          setMessages([])
          setLoading(false)

          if (unsubscribeMessages) {
            unsubscribeMessages()
            unsubscribeMessages = null
          }

          return
        }

        setChatExists(true)

        // Wait until the parent chat document is confirmed by Firestore.
        if (
          !unsubscribeMessages &&
          !chatSnapshot.metadata.hasPendingWrites
        ) {
          const messagesQuery = query(
            collection(db, 'chats', chatId, 'messages'),
            orderBy('createdAt', 'asc'),
          )

          unsubscribeMessages = onSnapshot(
            messagesQuery,
            (snapshot) => {
              if (!active) return

              setMessages(
                snapshot.docs.map((item) => ({
                  id: item.id,
                  ...item.data(),
                })),
              )

              setLoading(false)
            },
            () => {
              if (active) {
                setError('Unable to load messages.')
                setLoading(false)
              }
            },
          )
        }
      },
      () => {
        if (active) {
          setError('Unable to access this conversation.')
          setLoading(false)
        }
      },
    )

    return () => {
      active = false
      unsubscribeChat()

      if (unsubscribeMessages) {
        unsubscribeMessages()
      }
    }
  }, [chatId, user])

  async function handleSend(event) {
    event.preventDefault()

    if (!message.trim() || !user || sending || error) return

    try {
      setSending(true)

      await sendMessage(
        chatId,
        user.uid,
        message,
        user.displayName || 'Student',
      )

      setMessage('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section>
      <p>
        <Link to="/">← Back to vendors</Link>
      </p>

      <h2 className="section-title">Chat</h2>

      {error && <p role="alert">{error}</p>}

      {loading ? (
        <p>Loading conversation...</p>
      ) : (
        <>
          {!chatExists && (
            <p className="muted">
              No messages yet. Send a message to start this conversation!
            </p>
          )}

          {chatExists && messages.length === 0 && (
            <p className="muted">No messages yet.</p>
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              margin: '20px 0',
            }}
          >
            {messages.map((item, index) => {
              const isMine = item.senderId === user?.uid
              const currentDate = formatDate(item.createdAt)
              const previousDate = index > 0
                ? formatDate(messages[index - 1].createdAt)
                : ''

              const showDate = currentDate && currentDate !== previousDate

              return (
                <div key={item.id}>
                  {showDate && (
                    <div style={{ textAlign: 'center', margin: '12px 0' }}>
                      <span
                        style={{
                          background: '#e5e7eb',
                          padding: '5px 12px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#555',
                        }}
                      >
                        {currentDate}
                      </span>
                    </div>
                  )}

                  <div
                    style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '75%',
                      width: 'fit-content',
                      marginLeft: isMine ? 'auto' : '0',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: isMine ? '#d1fae5' : '#f3f4f6',
                    }}
                  >
                    <p style={{ margin: 0 }}>{item.text}</p>

                    <p
                      style={{
                        margin: '5px 0 0',
                        fontSize: '11px',
                        color: '#6b7280',
                        textAlign: 'right',
                      }}
                    >
                      {formatTime(item.createdAt)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <form onSubmit={handleSend}>
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Type your message..."
          maxLength={2000}
          disabled={sending || !!error}
          style={{
            width: '100%',
            padding: '12px',
            marginBottom: '10px',
          }}
        />

        <button
          type="submit"
          disabled={!message.trim() || sending || !!error}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}

export default ChatPage