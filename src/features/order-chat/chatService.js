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
  setDoc,
  writeBatch,
} from 'firebase/firestore'

import { db } from '../../firebase.js'

function createChatId(customerId, vendorId) {
  return `${customerId}_${vendorId}`
}

export async function getOrCreateChat(
  customerId,
  vendorId,
  customerName,
  vendorUid,
) {
  if (!vendorUid) {
    throw new Error('Vendor account information is missing.')
  }

  const chatId = createChatId(customerId, vendorId)
  const chatRef = doc(db, 'chats', chatId)
  const chatSnap = await getDoc(chatRef)

  if (chatSnap.exists()) {
    return chatId
  }

  await setDoc(chatRef, {
    customerId,
    customerName: customerName || 'Student',
    vendorId,
    vendorUid,
    lastMessage: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return chatId
}

export async function sendMessage(chatId, senderId, text) {
  const message = text.trim()

  if (!message) {
    throw new Error('Message cannot be empty.')
  }

  if (message.length > 2000) {
    throw new Error('Message cannot exceed 2000 characters.')
  }

  const chatRef = doc(db, 'chats', chatId)
  const messageRef = doc(collection(chatRef, 'messages'))
  const batch = writeBatch(db)

  batch.set(messageRef, {
    senderId,
    text: message,
    createdAt: serverTimestamp(),
  })

  batch.update(chatRef, {
    lastMessage: message,
    updatedAt: serverTimestamp(),
  })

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
