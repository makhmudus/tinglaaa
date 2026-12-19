import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore'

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

// ---- PDF files live in Firestore as binary chunks: books/{id}/pdf/{n} (no paid Storage needed). ----
const PDF_CHUNK = 900 * 1024

export async function saveBookFile(bookId, data, kind = 'pdf', onProgress = () => {}) {
  const app = firebaseApp()
  if (!app) return 0
  const db = getFirestore(app)
  const bytes = new Uint8Array(data)
  const count = Math.ceil(bytes.length / PDF_CHUNK)
  for (let n = 0; n < count; n += 1) {
    const part = bytes.slice(n * PDF_CHUNK, (n + 1) * PDF_CHUNK)
    await setDoc(doc(db, 'books', bookId, kind, String(n).padStart(4, '0')), {
      n,
      data: Bytes.fromUint8Array(part),
    })
    onProgress(n + 1, count)
  }
  return count
}

export async function loadBookFile(bookId, kind = 'pdf') {
  const app = firebaseApp()
  if (!app) return null
  const db = getFirestore(app)
  const snap = await getDocs(query(collection(db, 'books', bookId, kind), orderBy('n')))
  if (snap.empty) return null
  const parts = snap.docs.map((item) => item.data().data.toUint8Array())
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const all = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    all.set(part, offset)
    offset += part.length
  }
  return all.buffer
}

export async function deleteAdminBook(bookId) {
  const app = firebaseApp()
  if (!app) return false
  const db = getFirestore(app)
  for (const kind of ['pdf', 'audio']) {
    const chunks = await getDocs(collection(db, 'books', bookId, kind)).catch(() => null)
    if (chunks) await Promise.all(chunks.docs.map((item) => deleteDoc(item.ref)))
  }
  await deleteDoc(doc(db, 'books', bookId))
  return true
}
