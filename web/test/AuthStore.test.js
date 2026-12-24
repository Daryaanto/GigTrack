import { createPinia } from 'pinia'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useAuthStore } from '../src/stores/auth.js'

const sdk = vi.hoisted(() => ({
  browserAuth: vi.fn(), onIdTokenChanged: vi.fn(), getIdTokenResult: vi.fn(),
  getIdToken: vi.fn(), signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(), signOut: vi.fn()
}))
vi.mock('firebase/auth', () => sdk)
vi.mock('../src/firebase-auth.js', () => ({ browserAuth: sdk.browserAuth }))

const alice = { uid: 'a', email: 'a@example.test', refreshToken: 'private' }
const bob = { uid: 'b', email: 'b@example.test' }
const unsubscribe = vi.fn()
let store, auth, notify

beforeEach(() => {
  vi.resetAllMocks()
  auth = { currentUser: null }
  sdk.browserAuth.mockReturnValue(auth)
  sdk.onIdTokenChanged.mockImplementation((client, callback) => {
    expect(client).toBe(auth)
    notify = callback
    return unsubscribe
  })
  sdk.getIdTokenResult.mockResolvedValue({ claims: {} })
  store = useAuthStore(createPinia())
})
afterEach(() => store.$dispose())

function emit(account) {
  auth.currentUser = account
  return notify(account)
}

async function start(account = null) {
  const ready = store.initialize()
  await emit(account)
  await ready
}

test('one observer waits for restored claims and stores only display identity', async () => {
  const claims = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  const initialized = Promise.all([store.initialize(), store.initialize()])
  const update = emit(alice)
  expect(store.ready).toBe(false)
  expect(store.rolePending).toBe(true)
  expect(store.admin).toBe(false)
  claims.resolve({ claims: { admin: true } })
  await Promise.all([update, initialized])
  expect(store.ready).toBe(true)
  expect(store.admin).toBe(true)
  expect(store.user).toEqual({ uid: 'a', email: alice.email })
  expect(sdk.onIdTokenChanged).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(store.$state)).not.toContain('private')
})

test('newer same-user claims win and failed refresh removes access', async () => {
  await start(alice)
  const generation = store.generation
  const stale = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(stale.promise)
  const first = emit(alice)
  sdk.getIdTokenResult.mockResolvedValueOnce({ claims: { admin: 'true' } })
  await emit(alice)
  stale.resolve({ claims: { admin: true } })
  await first
  expect(store.admin).toBe(false)
  sdk.getIdTokenResult.mockResolvedValueOnce({ claims: { admin: true } })
  await emit(alice)
  expect(store.admin).toBe(true)
  sdk.getIdTokenResult.mockRejectedValueOnce(new Error('private'))
  const refresh = emit(alice)
  expect(store.admin).toBe(false)
  await refresh
  expect(store.error).toBe('role-unavailable')
  expect(store.generation).toBe(generation)
  expect(store.rolePending).toBe(false)
})

test('identity switch invalidates delayed claims and token retrieval', async () => {
  await start(alice)
  const generation = store.generation
  const claims = Promise.withResolvers()
  const token = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  sdk.getIdToken.mockReturnValueOnce(token.promise)
  const update = emit(alice)
  const request = store.token(true)
  expect(sdk.getIdToken).toHaveBeenCalledWith(alice, true)
  await emit(bob)
  claims.resolve({ claims: { admin: true } })
  token.resolve('private')
  await update
  expect(await request).toBeNull()
  expect(store.user.uid).toBe('b')
  expect(store.admin).toBe(false)
  expect(store.generation).toBe(generation + 1)
})

test.each([['login', 'signInWithEmailAndPassword'], ['register', 'createUserWithEmailAndPassword']])(
  '%s guards duplicates and handles SDK completion before observer delivery', async (action, method) => {
    await start()
    sdk[method].mockImplementation(async () => {
      auth.currentUser = alice
      return { user: alice }
    })
    const operation = store[action](alice.email, 'private')
    expect(store.pending).toBe(true)
    expect(await store[action](alice.email, 'private')).toBe(false)
    expect(await operation).toBe(true)
    expect(sdk[method]).toHaveBeenCalledExactlyOnceWith(auth, alice.email, 'private')
    expect(store.pending).toBe(false)
    expect(store.signedIn).toBe(true)
    sdk.getIdToken.mockResolvedValueOnce('private')
    expect(await store.token()).toBe('private')
    expect(JSON.stringify(store.$state)).not.toContain('private')
  })

test('logout completes despite pending claims and invalidates outstanding tokens', async () => {
  await start(alice)
  const generation = store.generation
  const claims = Promise.withResolvers()
  const token = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  sdk.getIdToken.mockReturnValueOnce(token.promise)
  const request = store.token()
  const update = emit(alice)
  sdk.signOut.mockImplementation(async () => { await emit(null) })
  expect(await store.logout()).toBe(true)
  expect(store.generation).toBe(generation + 1)
  token.resolve('private')
  claims.resolve({ claims: { admin: true } })
  await update
  expect(await request).toBeNull()
  expect(store.signedIn).toBe(false)
  expect(store.admin).toBe(false)
  expect(await store.token()).toBeNull()
})

test('controlled errors hide account existence and token diagnostics', async () => {
  await start()
  for (const code of ['auth/email-already-in-use', 'auth/user-not-found', 'auth/weak-password']) {
    sdk.createUserWithEmailAndPassword.mockRejectedValueOnce({ code, message: 'private' })
    expect(await store.register(alice.email, 'private')).toBe(false)
    expect(store.error).toBe(code === 'auth/weak-password' ? code : 'auth-failed')
    expect(store.pending).toBe(false)
  }
  await emit(alice)
  sdk.getIdToken.mockRejectedValueOnce(new Error('private'))
  expect(await store.token()).toBeNull()
  expect(store.error).toBe('token-unavailable')
  store.clearError()
  expect(store.error).toBeNull()
})

test('configuration failure settles signed out without leaking details', async () => {
  sdk.browserAuth.mockImplementation(() => { throw new Error('private') })
  await store.initialize()
  expect(store.ready).toBe(true)
  expect(store.signedIn).toBe(false)
  expect(store.error).toBe('auth-unavailable')
  expect(await store.login('a', 'b')).toBe(false)
  expect(sdk.signInWithEmailAndPassword).not.toHaveBeenCalled()
})

test('disposal releases initial waiters and prevents delayed privilege restoration', async () => {
  const claims = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  const ready = store.initialize()
  const update = emit(alice)
  store.$dispose()
  await ready
  claims.resolve({ claims: { admin: true } })
  await update
  expect(unsubscribe).toHaveBeenCalledOnce()
  expect(store.admin).toBe(false)
  expect(store.user).toBeNull()
})
