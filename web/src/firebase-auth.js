import { initializeApp } from 'firebase/app'
import { browserSessionPersistence, connectAuthEmulator, initializeAuth } from 'firebase/auth'

const localUrl = 'http://127.0.0.1:9099'
let current

function invalid() {
  throw new Error('Invalid Firebase web configuration')
}

function settings(env) {
  const {
    VITE_FIREBASE_MODE: mode,
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_API_KEY: apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: authDomain,
    VITE_FIREBASE_APP_ID: appId,
    VITE_FIREBASE_AUTH_EMULATOR_URL: emulatorUrl
  } = env

  if (mode === 'emulator') {
    if (projectId !== 'demo-gigtrack' || apiKey !== 'demo-key' || emulatorUrl !== localUrl ||
        authDomain !== undefined || appId !== undefined) invalid()
    return { options: { projectId, apiKey }, emulatorUrl }
  }

  if (mode !== 'cloud' || emulatorUrl !== undefined ||
      typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      projectId.startsWith('demo-') || authDomain !== projectId + '.firebaseapp.com' ||
      typeof apiKey !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(apiKey) || apiKey === 'demo-key' ||
      typeof appId !== 'string' || !/^1:\d+:web:[a-zA-Z0-9]+$/.test(appId)) invalid()
  return { options: { projectId, apiKey, authDomain, appId } }
}

export function browserAuth(env = import.meta.env) {
  const { options, emulatorUrl } = settings(env)
  const key = JSON.stringify(options)
  if (current && current.key !== key) invalid()

  // The SDK reuses the named app and matching Auth options across module reloads.
  const auth = current?.auth ?? initializeAuth(initializeApp(options, 'gigtrack-web'), {
    persistence: browserSessionPersistence
  })
  const connected = auth.emulatorConfig
  if (connected) {
    if (!emulatorUrl || connected.protocol !== 'http' ||
        connected.host !== '127.0.0.1' || connected.port !== 9099) invalid()
  } else if (emulatorUrl) {
    connectAuthEmulator(auth, emulatorUrl)
  }
  current = { key, auth }
  return auth
}
