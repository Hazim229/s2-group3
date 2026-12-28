// Feature: order-chat
// Owner: 2410509

import {
  collection,
  doc,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
  addDoc,
  onSnapshot,
} from 'firebase/firestore'

import { db } from '../../firebase.js'

// Get messages belonging to a specific order in real time.
export function subscribeToOrderMessages(orderId, callback) {
  if (!orderId) {
    throw new Error('Order ID is required.')
  }

  const messagesRef = collection(
    db,
    'orders',
    orderId,
    'messages',
  )

  const messagesQuery = query(
    messagesRef,
    orderBy('createdAt', 'asc'),
  )

  return onSnapshot(messagesQuery, (snapshot) => {
    const messages = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    }))

    callback(messages)
  })
}

// Send a message to a specific order conversation.
export async function sendOrderMessage(orderId, senderId, text) {
  const message = text.trim()

  if (!orderId) {
    throw new Error('Order ID is required.')
  }

  if (!senderId) {
    throw new Error('Sender information is missing.')
  }

  if (!message) {
    throw new Error('Message cannot be empty.')
  }

  if (message.length > 2000) {
    throw new Error('Message cannot exceed 2000 characters.')
  }

  const orderRef = doc(db, 'orders', orderId)
  const orderSnap = await getDoc(orderRef)

  if (!orderSnap.exists()) {
    throw new Error('Order not found.')
  }

  const messagesRef = collection(orderRef, 'messages')

  await addDoc(messagesRef, {
    senderId,
    text: message,
    createdAt: serverTimestamp(),
  })
}
