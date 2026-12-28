
// Feature: order-chat
// Owner: 2410509

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'
import { sendMessage } from './chatService.js'

function ChatPage() {
  const { chatId } = useParams()
  const { user } = useAuth()

  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user || !chatId) return

    setLoading(true)
    setError('')
    setMessages([])

    const messagesQuery = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
    )

    const unsubscribe = onSnapshot(
      messagesQuery,
      (snapshot) => {
        setMessages(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })),
        )
        setLoading(false)
      },
      (err) => {
        setError('Unable to load this conversation. You may not have permission to access it.')
        setLoading(false)
      },
    )

    return unsubscribe
  }, [chatId, user])

  async function handleSend(event) {
    event.preventDefault()

    if (!message.trim() || !user || sending || error) return

    try {
      setSending(true)

      await sendMessage(chatId, user.uid, message)
      setMessage('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section>
      <p><Link to="/">← Back to vendors</Link></p>

      <h2 className="section-title">Chat</h2>

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          minHeight: '350px',
          marginBottom: '16px',
        }}
      >
        {loading && <p>Loading messages...</p>}

        {error && <p role="alert">{error}</p>}

        {!loading && !error && messages.length === 0 && (
          <p className="muted">No messages yet. Start the conversation!</p>
        )}

        {!error && messages.map((item) => {
          const ownMessage = item.senderId === user?.uid

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: ownMessage ? 'flex-end' : 'flex-start',
                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  background: ownMessage ? '#d1fae5' : '#f1f1f1',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  maxWidth: '75%',
                  overflowWrap: 'anywhere',
                }}
              >
                <p style={{ margin: 0 }}>{item.text}</p>
                <small>{ownMessage ? 'You' : 'Other participant'}</small>
              </div>
            </div>
          )
        })}
      </div>

      <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Type your message..."
          maxLength={2000}
          disabled={loading || !!error}
          style={{ flex: 1, padding: '10px' }}
        />

        <button
          type="submit"
          disabled={sending || loading || !!error || !message.trim()}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}

export default ChatPage
