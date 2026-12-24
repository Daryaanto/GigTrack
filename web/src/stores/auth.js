import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref } from 'vue'
import {
  createUserWithEmailAndPassword, getIdToken, getIdTokenResult, onIdTokenChanged,
  signInWithEmailAndPassword, signOut
} from 'firebase/auth'
import { browserAuth } from '../firebase-auth.js'

const publicErrors = new Set([
  'auth/invalid-email', 'auth/weak-password', 'auth/password-does-not-meet-requirements',
  'auth/network-request-failed', 'auth/too-many-requests'
])

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const admin = ref(false)
  const ready = ref(false)
  const rolePending = ref(false)
  const generation = ref(0)
  const pending = ref(false)
  const error = ref(null)
  const signedIn = computed(() => user.value !== null)
  let auth
  let unsubscribe
  let sequence = 0
  let disposed = false
  const waiters = new Set()
  let started = false

  function settle() {
    rolePending.value = false
    ready.value = true
    for (const resolve of waiters) resolve()
    waiters.clear()
  }

  async function observe(account) {
    if (disposed || auth.currentUser !== account) return
    const revision = ++sequence
    admin.value = false
    rolePending.value = !!account
    if (user.value?.uid !== account?.uid) generation.value++
    user.value = account ? { uid: account.uid, email: account.email } : null
    if (!account) return settle()

    try {
      const { claims } = await getIdTokenResult(account)
      if (revision !== sequence || auth.currentUser !== account) return
      admin.value = claims.admin === true
    } catch {
      if (revision !== sequence || auth.currentUser !== account) return
      error.value = 'role-unavailable'
    }
    if (revision === sequence) settle()
  }

  function initialize() {
    if (!disposed && !started) {
      started = true
      ready.value = false
      try {
        auth = browserAuth()
        unsubscribe = onIdTokenChanged(auth, observe)
      } catch {
        auth = undefined
        error.value = 'auth-unavailable'
        settle()
      }
    }
    if (ready.value && !rolePending.value) return Promise.resolve()
    return new Promise(resolve => waiters.add(resolve))
  }

  function clearError() {
    error.value = null
  }

  async function run(operation) {
    if (disposed || pending.value) return false
    pending.value = true
    clearError()
    try {
      if (!auth || operation !== signOut) await initialize()
      if (!auth || disposed) {
        error.value = 'auth-unavailable'
        return false
      }
      const result = await operation(auth)
      const account = result?.user ?? null
      if (disposed || auth.currentUser !== account) return false
      // SDK completion and listener delivery can occur in either order.
      if (user.value?.uid !== account?.uid) void observe(account)
      await initialize()
      return !disposed && auth.currentUser === account
    } catch (failure) {
      if (!disposed) error.value = publicErrors.has(failure?.code) ? failure.code : 'auth-failed'
      return false
    } finally {
      pending.value = false
    }
  }

  function login(email, password) {
    return run(client => signInWithEmailAndPassword(client, email, password))
  }

  function register(email, password) {
    return run(client => createUserWithEmailAndPassword(client, email, password))
  }

  function logout() {
    return run(signOut)
  }

  async function token(forceRefresh = false) {
    const account = auth?.currentUser
    const session = generation.value
    if (disposed || !account || account.uid !== user.value?.uid) return null
    try {
      const value = await getIdToken(account, forceRefresh)
      if (!disposed && auth.currentUser === account && generation.value === session) return value
    } catch {
      if (!disposed && auth.currentUser === account && generation.value === session) {
        error.value = 'token-unavailable'
      }
    }
    return null
  }

  onScopeDispose(() => {
    disposed = true
    sequence++
    unsubscribe?.()
    pending.value = false
    generation.value++
    user.value = null
    admin.value = false
    settle()
  })

  return {
    user, signedIn, admin, ready, rolePending, generation, pending, error,
    initialize, login, register, logout, token, clearError
  }
})
