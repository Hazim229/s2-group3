
import { useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase.js'
import { AuthContext } from './auth-context.js'

// Google sign-in has no register step, so create the missing users/{uid} document here.
// Without it the account has no role and cannot use Order Chat (2419247).
// An existing document is never touched, so vendors and the admin keep their role.
async function ensureGoogleUserDoc(user) {
  if (!user.providerData?.some((p) => p.providerId === 'google.com')) return
  try {
    const ref = doc(db, 'users', user.uid)
    const snapshot = await getDoc(ref)
    if (snapshot.exists()) return
    await setDoc(ref, { name: user.displayName || user.email || 'Student', role: 'student' })
  } catch (error) {
    console.error('Unable to create the user document:', error)
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setLoading(false)
      if (firebaseUser) ensureGoogleUserDoc(firebaseUser)
    })
    return unsubscribe
  }, [])

  async function register(name, email, password) {
    const credential = await createUserWithEmailAndPassword(auth, email, password)

    await updateProfile(credential.user, { displayName: name })

    await setDoc(doc(db, 'users', credential.user.uid), {
      name,
      role: 'student',
    })

    setUser({ ...credential.user, displayName: name })
  }

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password)
  }

  function loginWithGoogle() {
    const provider = new GoogleAuthProvider()
    // Always show Google's account chooser, so a different account can be picked (2419247)
    provider.setCustomParameters({ prompt: 'select_account' })
    return signInWithPopup(auth, provider)
  }

  function logout() {
    return signOut(auth)
  }

  const value = { user, loading, register, login, loginWithGoogle, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
