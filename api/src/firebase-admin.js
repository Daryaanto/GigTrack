import { applicationDefault, deleteApp, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { requireEmulator } from './firestore.js'

function invalid() {
  throw new Error('Invalid Firebase configuration')
}

export function firebaseSettings(env) {
  const { FIREBASE_MODE: mode, FIREBASE_PROJECT_ID: projectId } = env
  for (const key of ['GCLOUD_PROJECT', 'GOOGLE_CLOUD_PROJECT', 'GCP_PROJECT']) {
    if (key in env && env[key] !== projectId) invalid()
  }
  if ('FIREBASE_CONFIG' in env) {
    // emulators:exec supplies an inline project configuration.
    let config
    try {
      config = JSON.parse(env.FIREBASE_CONFIG)
    } catch {
      invalid()
    }
    if (config?.projectId !== projectId || 'credential' in config) invalid()
  }
  if (mode === 'emulator') {
    if (projectId !== 'demo-gigtrack' ||
        env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' ||
        'GOOGLE_APPLICATION_CREDENTIALS' in env ||
        'GOOGLE_CLOUD_CREDENTIALS' in env ||
        'FIREBASE_SERVICE_ACCOUNT' in env) invalid()
    requireEmulator(env)
  } else if (mode === 'cloud') {
    if (typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
        projectId.startsWith('demo-') ||
        Object.keys(env).some(key => /(^|_)EMULATOR(S)?(_|$)/i.test(key))) invalid()
  } else {
    invalid()
  }
  return { mode, projectId }
}

let server
let closing

function serverApp() {
  const { mode, projectId } = firebaseSettings(process.env)
  if (closing) throw new Error('Firebase is closing')
  if (server && (server.mode !== mode || server.projectId !== projectId)) invalid()
  if (!server) {
    const options = { projectId }
    if (mode === 'cloud') options.credential = applicationDefault()
    server = { mode, projectId, app: initializeApp(options, 'gigtrack-server') }
  }
  return server.app
}

export function serverAuth() {
  return getAuth(serverApp())
}

export function serverFirestore() {
  return getFirestore(serverApp())
}

export function closeServerFirebase() {
  if (closing) return closing
  if (!server) return Promise.resolve()
  closing = deleteApp(server.app).finally(() => {
    server = undefined
    closing = undefined
  })
  return closing
}
