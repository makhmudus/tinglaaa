import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { collection, doc, getDocs, getFirestore, setDoc } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const adminEmails = String(import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean)

export function firebaseReady() {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)
}

export function authConfig() {
  return {
    cloudReady: firebaseReady(),
    googleReady: firebaseReady(),
  }
}

export function isAdminEmail(email) {
  if (!firebaseReady()) return true
  if (!adminEmails.length) return false
  return adminEmails.includes(String(email || '').toLowerCase())
}

function firebaseApp() {
  if (!firebaseReady()) return null
  return getApps().length ? getApp() : initializeApp(config)
}

export async function signInWithGoogle(provider) {
  const app = firebaseApp()
  if (!app) {
    const error = new Error('missing-firebase-key')
    error.code = 'missing-google-key'
    throw error
  }
  const auth = getAuth(app)
  const result = await signInWithPopup(auth, new GoogleAuthProvider())
  const profile = result.user
  const user = {
    name: profile.displayName || profile.email || 'Reader',
    email: profile.email || '',
    picture: profile.photoURL || '',
    provider,
    cloud: true,
    admin: isAdminEmail(profile.email),
  }
  try {
    const db = getFirestore(app)
    await setDoc(
      doc(db, 'users', profile.uid),
      {
        email: user.email,
        name: user.name,
        provider,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    )
  } catch {
    user.cloud = false
  }
  return user
}

export async function signOutUser() {
  const app = firebaseApp()
  if (!app) return
  await signOut(getAuth(app))
}

export async function saveAdminBook(book) {
  const app = firebaseApp()
  if (!app) return false
  const db = getFirestore(app)
  await setDoc(doc(db, 'books', book.id), book, { merge: true })
  return true
}

export async function loadCloudBooks() {
  const app = firebaseApp()
  if (!app) return []
  const snapshot = await getDocs(collection(getFirestore(app), 'books'))
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data(), custom: true }))
}
