const envId = import.meta.env.VITE_CLOUDBASE_ENV_ID
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

export function authConfig() {
  return {
    cloudReady: Boolean(envId),
    googleReady: Boolean(googleClientId),
  }
}

async function loadGoogleScript() {
  if (window.google?.accounts?.id) return
  await new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = resolve
    script.onerror = reject
    document.head.appendChild(script)
  })
}

function decodeJwt(token) {
  const payload = token.split('.')[1]
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
  return JSON.parse(json)
}

async function cloudApp() {
  if (!envId) return null
  const cloudbase = (await import('@cloudbase/js-sdk')).default
  const app = cloudbase.init({ env: envId })
  const auth = app.auth({ persistence: 'local' })
  const state = await auth.getLoginState()
  if (!state) await auth.anonymousAuthProvider().signIn()
  return { app, auth }
}

export async function signInWithGoogle(provider) {
  if (!googleClientId) {
    const error = new Error('missing-google-key')
    error.code = 'missing-google-key'
    throw error
  }

  await loadGoogleScript()
  const credential = await new Promise((resolve, reject) => {
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => {
        if (response?.credential) resolve(response.credential)
        else reject(new Error('no-credential'))
      },
    })
    window.google.accounts.id.prompt((notice) => {
      if (notice.isNotDisplayed() || notice.isSkippedMoment()) {
        reject(new Error('prompt-skipped'))
      }
    })
  })

  const profile = decodeJwt(credential)
  const user = {
    name: profile.name || profile.email,
    email: profile.email,
    picture: profile.picture || '',
    provider,
    cloud: false,
  }

  try {
    const cloud = await cloudApp()
    if (cloud) {
      await cloud.app.database().collection('users').add({
        email: user.email,
        name: user.name,
        provider,
        createdAt: new Date().toISOString(),
      })
      user.cloud = true
    }
  } catch {
    user.cloud = false
  }

  return user
}

export async function signOutUser() {
  try {
    if (window.google?.accounts?.id) window.google.accounts.id.disableAutoSelect()
  } catch {
    /* ignore */
  }
  try {
    const cloud = await cloudApp()
    if (cloud) await cloud.auth.signOut()
  } catch {
    /* ignore */
  }
}
