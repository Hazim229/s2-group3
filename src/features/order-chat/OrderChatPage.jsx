
// Feature: order-chat
// Owner: 2410509

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../hooks/useAuth.js'
import {
  sendOrderMessage,
  subscribeToOrderMessages,
} from './orderChatService.js'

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

function OrderChatPage() {
  const { orderId } = useParams()
  const { user } = useAuth()

  const [order, setOrder] = useState(null)
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user || !orderId) return

    setLoading(true)
    setError('')

    const orderRef = doc(db, 'orders', orderId)

    const unsubscribeOrder = onSnapshot(
      orderRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setError('Order not found.')
          setOrder(null)
          setLoading(false)
          return
        }

        setOrder({ id: snapshot.id, ...snapshot.data() })
        setLoading(false)
      },
      () => {
        setError('Unable to load this order. You may not have permission.')
        setLoading(false)
      },
    )

    return unsubscribeOrder
  }, [orderId, user])

  useEffect(() => {
    if (!user || !orderId || !order) return

    setMessages([])

    const unsubscribe = subscribeToOrderMessages(
      orderId,
      (newMessages) => {
        setMessages(newMessages)
      },
    )

    return unsubscribe
  }, [orderId, user, order])

  async function handleSend(event) {
    event.preventDefault()

    if (!message.trim() || !user || sending || error) return

    try {
      setSending(true)

      await sendOrderMessage(orderId, user.uid, message)
      setMessage('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return <p>Loading order conversation...</p>
  }

  if (error || !order) {
    return (
      <section>
        <p role="alert">{error || 'Order not found.'}</p>
        <Link to="/">← Back</Link>
      </section>
    )
  }

  return (
    <section>
      <p><Link to="/orders">← Back to orders</Link></p>

      <h2 className="section-title">Order Chat</h2>

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '16px',
        }}
      >
        <h3>Order #{order.id}</h3>
        <p>Status: {order.status || 'Unknown'}</p>
        <p>Total: RM {Number(order.total || 0).toFixed(2)}</p>
      </div>

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '16px',
          minHeight: '350px',
          marginBottom: '16px',
        }}
      >
        {messages.length === 0 && (
          <p className="muted">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((item, index) => {
          const ownMessage = item.senderId === user?.uid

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

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '12px',
                      marginTop: '5px',
                      alignItems: 'center',
                    }}
                  >
                    <small style={{ color: '#6b7280' }}>
                      {ownMessage ? 'You' : 'Other participant'}
                    </small>

                    <small style={{ color: '#6b7280' }}>
                      {formatTime(item.createdAt)}
                    </small>
                  </div>
                </div>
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
          placeholder="Type your order message..."
          maxLength={2000}
          disabled={sending}
          style={{ flex: 1, padding: '10px' }}
        />

        <button
          type="submit"
          disabled={sending || !message.trim()}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}

export default OrderChatPage
