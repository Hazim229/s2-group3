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

        {messages.map((item) => {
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
