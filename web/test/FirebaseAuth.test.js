import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { beforeEach, expect, test, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  initializeApp: vi.fn(),
  initializeAuth: vi.fn(),
  connectAuthEmulator: vi.fn(),
  browserSessionPersistence: {}
}))
vi.mock('firebase/app', () => ({ initializeApp: sdk.initializeApp }))
vi.mock('firebase/auth', () => sdk)

const emulator = {
  VITE_FIREBASE_MODE: 'emulator', VITE_FIREBASE_PROJECT_ID: 'demo-gigtrack',
  VITE_FIREBASE_API_KEY: 'demo-key', VITE_FIREBASE_AUTH_EMULATOR_URL: 'http://127.0.0.1:9099'
}
const cloud = {
  VITE_FIREBASE_MODE: 'cloud', VITE_FIREBASE_PROJECT_ID: 'offline-target',
  VITE_FIREBASE_API_KEY: 'public-key', VITE_FIREBASE_APP_ID: '1:123:web:abcd',
  VITE_FIREBASE_AUTH_DOMAIN: 'offline-target.firebaseapp.com'
}
const loopback = { protocol: 'http', host: '127.0.0.1', port: 9099 }
let browserAuth
let auth

beforeEach(async () => {
  vi.resetModules()
  vi.resetAllMocks()
  auth = { emulatorConfig: null }
  sdk.initializeApp.mockReturnValue({ name: 'gigtrack-web' })
  sdk.initializeAuth.mockReturnValue(auth)
  sdk.connectAuthEmulator.mockImplementation(instance => { instance.emulatorConfig = loopback })
  browserAuth = (await import('../src/firebase-auth.js')).browserAuth
})

test('example is complete and Auth connects synchronously once with session persistence', () => {
  expect(parseEnv(readFileSync('.env.example', 'utf8'))).toEqual(emulator)
  expect(sdk.initializeApp).not.toHaveBeenCalled()
  expect(browserAuth(emulator)).toBe(auth)
  expect(auth.emulatorConfig).toEqual(loopback)
  expect(browserAuth({ ...emulator })).toBe(auth)
  expect(sdk.initializeApp).toHaveBeenCalledExactlyOnceWith(
    { projectId: 'demo-gigtrack', apiKey: 'demo-key' }, 'gigtrack-web')
  expect(sdk.initializeAuth).toHaveBeenCalledExactlyOnceWith(
    { name: 'gigtrack-web' }, { persistence: sdk.browserSessionPersistence })
  expect(sdk.connectAuthEmulator).toHaveBeenCalledExactlyOnceWith(auth, emulator.VITE_FIREBASE_AUTH_EMULATOR_URL)
  expect(sdk.initializeAuth).toHaveBeenCalledBefore(sdk.connectAuthEmulator)
  expect(() => browserAuth(cloud)).toThrow('Invalid Firebase web configuration')
})

test('incomplete or mixed targets fail before any SDK call', () => {
  for (const env of [cloud, emulator]) {
    for (const field of Object.keys(env)) {
      const partial = { ...env }
      delete partial[field]
      expect(() => browserAuth(partial)).toThrow()
      expect(() => browserAuth({ ...env, [field]: '' })).toThrow()
    }
  }
  for (const invalid of [
    { ...emulator, VITE_FIREBASE_API_KEY: 'public-key' },
    { ...emulator, VITE_FIREBASE_PROJECT_ID: 'offline-target' },
    { ...emulator, VITE_FIREBASE_AUTH_EMULATOR_URL: 'http://localhost:9099' },
    { ...emulator, VITE_FIREBASE_APP_ID: cloud.VITE_FIREBASE_APP_ID },
    { ...cloud, VITE_FIREBASE_AUTH_EMULATOR_URL: '' },
    { ...cloud, VITE_FIREBASE_AUTH_EMULATOR_URL: emulator.VITE_FIREBASE_AUTH_EMULATOR_URL },
    { ...cloud, VITE_FIREBASE_AUTH_DOMAIN: 'other.firebaseapp.com' },
    { ...cloud, VITE_FIREBASE_API_KEY: 'demo-key' },
    { ...cloud, VITE_FIREBASE_APP_ID: 'invalid' },
    { ...cloud, VITE_FIREBASE_PROJECT_ID: 'demo-other', VITE_FIREBASE_AUTH_DOMAIN: 'demo-other.firebaseapp.com' }
  ]) expect(() => browserAuth(invalid)).toThrow('Invalid Firebase web configuration')
  expect(sdk.initializeApp).not.toHaveBeenCalled()
})

test('cloud uses only the configured public fields and refuses a later target change', () => {
  expect(browserAuth(cloud)).toBe(auth)
  expect(sdk.initializeApp).toHaveBeenCalledWith({
    projectId: 'offline-target', apiKey: 'public-key', appId: '1:123:web:abcd',
    authDomain: 'offline-target.firebaseapp.com'
  }, 'gigtrack-web')
  expect(() => browserAuth({ ...cloud, VITE_FIREBASE_API_KEY: 'changed' })).toThrow()
  expect(sdk.connectAuthEmulator).not.toHaveBeenCalled()
})

test('existing SDK instance must match the requested emulator target', () => {
  auth.emulatorConfig = { ...loopback, port: 8080 }
  expect(() => browserAuth(emulator)).toThrow()
  expect(() => browserAuth(cloud)).toThrow()
  auth.emulatorConfig = loopback
  expect(browserAuth(emulator)).toBe(auth)
  expect(sdk.connectAuthEmulator).not.toHaveBeenCalled()
})
