
// Feature: order-chat
// Owner: 2410509

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase.js'

function createChatId(customerId, vendorId) {
  return `${customerId}_${vendorId}`
}

// Send a message and create the conversation only when necessary.
export async function sendMessage(
  chatId,
  senderId,
  text,
  customerName = 'Student',
) {
  const message = text.trim()

  if (!senderId) {
    throw new Error('Sender information is missing.')
  }

  if (!message) {
    throw new Error('Message cannot be empty.')
  }

  if (message.length > 2000) {
    throw new Error('Message cannot exceed 2000 characters.')
  }

  const chatRef = doc(db, 'chats', chatId)
  const chatSnap = await getDoc(chatRef)

  const messageRef = doc(collection(chatRef, 'messages'))
  const batch = writeBatch(db)

  if (chatSnap.exists()) {
    // Existing conversation: add message and update its summary.
    batch.set(messageRef, {
      senderId,
      text: message,
      createdAt: serverTimestamp(),
    })

    batch.update(chatRef, {
      lastMessage: message,
      updatedAt: serverTimestamp(),
    })
  } else {
    // New conversation: only the customer can start it.
    const customerPrefix = `${senderId}_`

    if (!chatId.startsWith(customerPrefix)) {
      throw new Error(
        'A conversation must be started by the customer.',
      )
    }

    const vendorId = chatId.slice(customerPrefix.length)

    if (!vendorId) {
      throw new Error('Vendor information is missing.')
    }

    const vendorRef = doc(db, 'vendors', vendorId)
    const vendorSnap = await getDoc(vendorRef)

    if (!vendorSnap.exists()) {
      throw new Error('Vendor not found.')
    }

    const vendor = vendorSnap.data()

    if (!vendor.ownerUid || vendor.ownerUid === senderId) {
      throw new Error('Invalid vendor account information.')
    }

    // Create the conversation and first message in one batch.
    batch.set(chatRef, {
      customerId: senderId,
      customerName: customerName || 'Student',
      vendorId,
      vendorUid: vendor.ownerUid,
      lastMessage: message,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    batch.set(messageRef, {
      senderId,
      text: message,
      createdAt: serverTimestamp(),
    })
  }

  await batch.commit()
}

export async function getCustomerChats(customerId) {
  const chatsQuery = query(
    collection(db, 'chats'),
    where('customerId', '==', customerId),
    orderBy('updatedAt', 'desc'),
  )

  const snapshot = await getDocs(chatsQuery)

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }))
}

export async function getChatMessages(chatId) {
  const messagesQuery = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
  )

  const snapshot = await getDocs(messagesQuery)

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }))
}
