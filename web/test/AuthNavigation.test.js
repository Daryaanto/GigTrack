import { createApp, nextTick } from 'vue'
import { createPinia, disposePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import AuthView from '../src/views/AuthView.vue'
import { useAuthStore } from '../src/stores/auth.js'
import { authMessage } from '../src/auth-errors.js'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'

const sdk = vi.hoisted(() => ({
  subscribeCatalog: vi.fn(),
  browserAuth: vi.fn(), onIdTokenChanged: vi.fn(), getIdTokenResult: vi.fn(),
  getIdToken: vi.fn(), signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(), signOut: vi.fn()
}))
vi.mock('../src/firebase-auth.js', () => ({ browserAuth: sdk.browserAuth }))
vi.mock('firebase/auth', () => sdk)
vi.mock('../src/firebase-catalog.js', () => ({ subscribeCatalog: sdk.subscribeCatalog }))

beforeEach(() => {
  vi.resetAllMocks()
  sdk.subscribeCatalog.mockImplementation(receive => {
    receive({ artists: 0, events: 0, tickets: 0 })
    return vi.fn()
  })
  sdk.browserAuth.mockReturnValue({ currentUser: null })
  sdk.onIdTokenChanged.mockImplementation((client, observe) => {
    queueMicrotask(() => observe(client.currentUser))
    return () => {}
  })
  sdk.getIdTokenResult.mockResolvedValue({ claims: {} })
})

async function mountForm(path) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', component: AuthView },
      { path: '/register', component: AuthView, props: { register: true } }
    ]
  })
  const pinia = createPinia()
  const auth = useAuthStore(pinia)
  await auth.initialize()
  await router.push(path)
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp(RouterView).use(pinia).use(router)
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    disposePinia(pinia)
    host.remove()
  })
  const find = selector => host.querySelector(selector)
  function fill(name, value) {
    const field = find('[name="' + name + '"]')
    field.value = value
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
  function submit() {
    find('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  }
  return { auth, find, fill, submit, router, host }
}

test('login validates required fields, protects duplicate submissions and clears safe errors', async () => {
  const { find, fill, submit, auth, host } = await mountForm('/login')
  expect(find('h1').textContent).toBe('Welcome back')
  expect(find('[name=email]').labels[0].textContent).toBe('Email')
  expect(find('[name=password]').autocomplete).toBe('current-password')
  expect(find('[name=confirmation]')).toBeNull()
  expect(find('form').checkValidity()).toBe(false)
  fill('email', 'invalid')
  fill('password', 'secret')
  submit()
  expect(auth.pending).toBe(false)
  fill('email', 'user@example.test')
  const deferred = Promise.withResolvers()
  sdk.signInWithEmailAndPassword.mockReturnValue(deferred.promise)
  submit()
  submit()
  await nextTick()
  expect(find('button[type=submit]').disabled).toBe(true)
  expect(find('[aria-controls="auth-password"]').disabled).toBe(true)
  expect(find('form').getAttribute('aria-busy')).toBe('true')
  expect(find('[role=status]').textContent).toContain('Signing in')
  expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledExactlyOnceWith(
    expect.anything(), 'user@example.test', 'secret')
  deferred.reject({ code: 'auth/user-not-found', message: 'private diagnostic' })
  await vi.waitFor(() => expect(find('[role=alert]')).toBeTruthy())
  expect(host.textContent).not.toMatch(/private|user-not-found|secret/)
  expect(find('button[type=submit]').disabled).toBe(false)
  expect(find('[aria-controls="auth-password"]').disabled).toBe(false)
  fill('email', 'new@example.test')
  await nextTick()
  expect(find('[role=alert]')).toBeNull()
})

test('password visibility controls are independent and never submit the form', async () => {
  const { find, fill } = await mountForm('/register')
  fill('email', 'user@example.test')
  fill('password', 'secret')
  fill('confirmation', 'secret')
  const password = find('[name=password]')
  const confirmation = find('[name=confirmation]')
  const reveal = find('[aria-label="Show password"]')
  const confirm = find('[aria-label="Show confirmation password"]')
  expect(reveal.type).toBe('button')
  expect(confirm.type).toBe('button')
  expect(reveal.getAttribute('aria-controls')).toBe(password.id)
  expect(confirm.getAttribute('aria-controls')).toBe(confirmation.id)
  expect(password.getAttribute('aria-describedby')).toBe(find('small').id)
  expect(password.type).toBe('password')
  reveal.click()
  await nextTick()
  expect(password.type).toBe('text')
  expect(reveal.getAttribute('aria-label')).toBe('Hide password')
  expect(confirmation.type).toBe('password')
  confirm.click()
  reveal.click()
  await nextTick()
  expect(password.type).toBe('password')
  expect(confirmation.type).toBe('text')
  expect(confirm.getAttribute('aria-label')).toBe('Hide confirmation password')
  expect(password.value).toBe('secret')
  expect(confirmation.value).toBe('secret')
  expect(sdk.createUserWithEmailAndPassword).not.toHaveBeenCalled()
})

test('registration requires matching passwords and sends only email and password', async () => {
  const { find, fill, submit, auth } = await mountForm('/register')
  expect(find('h1').textContent).toBe('Register')
  expect(find('[name=password]').autocomplete).toBe('new-password')
  expect(find('[name=password]').minLength).toBe(6)
  const confirmation = find('[name=confirmation]')
  expect(confirmation.required).toBe(true)
  expect(confirmation.labels[0].textContent).toBe('Confirm password')
  fill('email', 'user@example.test')
  fill('password', 'secret')
  fill('confirmation', 'different')
  submit()
  await nextTick()
  expect(find('[role=alert]').textContent).toContain('do not match')
  expect(document.activeElement).toBe(confirmation)
  expect(confirmation.getAttribute('aria-invalid')).toBe('true')
  expect(confirmation.getAttribute('aria-describedby')).toBe(find('[role=alert]').id)
  expect(sdk.createUserWithEmailAndPassword).not.toHaveBeenCalled()
  fill('confirmation', 'secret')
  sdk.createUserWithEmailAndPassword.mockImplementation(async client => {
    client.currentUser = { uid: 'user', email: 'user@example.test' }
    return { user: client.currentUser }
  })
  submit()
  await vi.waitFor(() => expect(find('[name=password]').value).toBe(''))
  expect(sdk.createUserWithEmailAndPassword).toHaveBeenCalledExactlyOnceWith(
    expect.anything(), 'user@example.test', 'secret')
  expect(auth.signedIn).toBe(true)
  expect(auth.admin).toBe(false)
  expect(confirmation.value).toBe('')
})

test('switching forms clears passwords and errors while preserving a return path', async () => {
  const { find, fill, router, auth } = await mountForm('/login?redirect=/tickets')
  fill('password', 'secret')
  find('[aria-label="Show password"]').click()
  await nextTick()
  expect(find('[name=password]').type).toBe('text')
  auth.error = 'auth-failed'
  const href = find('a').getAttribute('href')
  await router.push(href)
  await nextTick()
  expect(router.currentRoute.value.query.redirect).toBe('/tickets')
  expect(find('[name=confirmation]')).toBeTruthy()
  expect(find('[name=password]').value).toBe('')
  expect(find('[name=password]').type).toBe('password')
  expect(find('[name=confirmation]').type).toBe('password')
  expect(find('[role=alert]')).toBeNull()
})

test('error messages distinguish actionable failures without identifying existing accounts', () => {
  expect(authMessage('auth/email-already-in-use')).toBe(authMessage('auth/user-not-found'))
  expect(authMessage('auth/weak-password')).toMatch(/stronger password/)
  expect(authMessage('auth/network-request-failed')).toMatch(/connection/)
  expect(authMessage('auth/too-many-requests')).toMatch(/Wait/)
  expect(authMessage('private diagnostic')).not.toContain('private')
})

function navigation() {
  const pinia = createPinia()
  const auth = useAuthStore(pinia)
  const router = createAppRouter(pinia, createMemoryHistory())
  const host = document.createElement('div')
  let app
  onTestFinished(() => {
    app?.unmount()
    disposePinia(pinia)
    vi.unstubAllGlobals()
  })
  function mount() {
    app = createApp(App).use(pinia).use(router)
    app.mount(host)
  }
  function unmount() {
    app.unmount()
    app = undefined
  }
  return { router, auth, host, mount, unmount }
}

test('account disclosure restores focus and closes on identity changes', async () => {
  const client = { currentUser: { uid: 'one', email: 'one@example.test' } }
  sdk.browserAuth.mockReturnValue(client)
  const { router, mount, host, auth } = navigation()
  await router.push('/')
  document.body.append(host)
  onTestFinished(() => host.remove())
  mount()
  await auth.initialize()
  await nextTick()
  const trigger = host.querySelector('[aria-controls="account"]')
  const panel = host.querySelector('#account')
  trigger.click()
  await nextTick()
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(panel.style.display).not.toBe('none')
  const logout = panel.querySelector('.logout')
  logout.focus()
  logout.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await nextTick()
  expect(document.activeElement).toBe(trigger)
  expect(panel.style.display).toBe('none')
  trigger.click()
  await nextTick()
  client.currentUser = { uid: 'two', email: 'two@example.test' }
  await sdk.onIdTokenChanged.mock.calls[0][1](client.currentUser)
  await nextTick()
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(panel.textContent).not.toContain('one@example.test')
  expect(panel.textContent).toContain('two@example.test')
})

test('signed-in public pages use member destinations with no catalog requests', async () => {
  sdk.browserAuth.mockReturnValue({ currentUser: { uid: 'one' } })
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const { router, auth, host, mount } = navigation()
  await auth.initialize()
  await router.push('/')
  mount()
  const targets = () => [...host.querySelectorAll('main a')].map(link => link.getAttribute('href'))
  expect(targets()).toEqual(['/events', '/dashboard'])
  await router.push('/about')
  await nextTick()
  expect(targets()).toEqual(['/dashboard'])
  expect(sdk.subscribeCatalog).toHaveBeenCalledOnce()
  expect(request).not.toHaveBeenCalled()
})

test('T3 app unmount stops live updates even when Pinia survives', async () => {
  sdk.browserAuth.mockReturnValue({ currentUser: { uid: 'one' } })
  const { router, mount, unmount } = navigation()
  await router.push('/')
  mount()
  await vi.waitFor(() => expect(sdk.subscribeCatalog).toHaveBeenCalledOnce())
  const stop = sdk.subscribeCatalog.mock.results[0].value
  unmount()
  expect(stop).toHaveBeenCalledOnce()
})

test('T3 one listener per signed-in identity survives navigation and claims, then detaches', async () => {
  const { router, mount, host } = navigation()
  await router.push('/')
  mount()
  expect(sdk.subscribeCatalog).not.toHaveBeenCalled()
  const [client, observe] = sdk.onIdTokenChanged.mock.calls[0]
  async function identify(account) {
    client.currentUser = account
    await observe(account)
    await nextTick()
  }
  await identify({ uid: 'one' })
  const first = sdk.subscribeCatalog.mock.results[0].value
  await router.push('/about')
  sdk.getIdTokenResult.mockResolvedValueOnce({ claims: { admin: true } })
  await identify({ uid: 'one' })
  await identify({ uid: 'one' })
  expect(sdk.subscribeCatalog).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
  await identify({ uid: 'two' })
  expect(first).toHaveBeenCalledOnce()
  expect(sdk.subscribeCatalog).toHaveBeenCalledTimes(2)
  const second = sdk.subscribeCatalog.mock.results[1].value
  sdk.subscribeCatalog.mock.calls[0][1](new Error('stale'))
  await nextTick()
  expect(host.textContent).not.toContain('Live updates unavailable')
  sdk.subscribeCatalog.mock.calls[1][1](new Error('private'))
  await nextTick()
  expect(second).toHaveBeenCalledOnce()
  expect(host.textContent).toContain('Live updates unavailable')
  expect(host.textContent).not.toContain('private')
  host.querySelector('.feedback [role=status] button').click()
  expect(sdk.subscribeCatalog).toHaveBeenCalledTimes(3)
  await identify(null)
  expect(sdk.subscribeCatalog.mock.results[2].value).toHaveBeenCalledOnce()
  expect(host.textContent).not.toContain('Live updates unavailable')
})

test.each(['artists', 'events', 'tickets'].flatMap(resource =>
  ['/' + resource + '/actions/new', '/' + resource + '/new/edit']))(
  'protects direct form navigation to %s', async path => {
  const { router, mount, host } = navigation()
  await router.push(path)
  expect(router.currentRoute.value.name).toBe('login')
  expect(router.currentRoute.value.query.redirect).toBe(path)
  mount()
  const [client, observe] = sdk.onIdTokenChanged.mock.calls[0]
  client.currentUser = { uid: 'reader' }
  await observe(client.currentUser)
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('access-denied'))
  await router.push(path)
  expect(router.currentRoute.value.name).toBe('access-denied')
  expect(host.querySelector('main form')).toBeNull()
  expect(router.resolve('/artists/new').name).toBe('artists-detail')
})

test('admin draft survives only a same-account authorized claim refresh', async () => {
  const client = { currentUser: { uid: 'first' } }
  sdk.browserAuth.mockReturnValue(client)
  sdk.getIdTokenResult.mockResolvedValue({ claims: { admin: true } })
  const { router, mount, host } = navigation()
  await router.push('/artists/actions/new')
  mount()
  expect(host.querySelector('nav a.section').getAttribute('href')).toBe('/artists')
  expect(document.title).toBe('Add artist | GigTrack')
  const field = () => host.querySelector('input[name=name]')
  field().value = 'Draft'
  field().dispatchEvent(new Event('input'))
  const observe = sdk.onIdTokenChanged.mock.calls[0][1]
  const claims = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  const refresh = observe(client.currentUser)
  await nextTick()
  expect(field()).toBeNull()
  claims.resolve({ claims: { admin: true } })
  await refresh
  await nextTick()
  expect(field().value).toBe('Draft')
  client.currentUser = { uid: 'second' }
  await observe(client.currentUser)
  await nextTick()
  expect(field().value).toBe('')
  sdk.getIdTokenResult.mockResolvedValue({ claims: {} })
  await observe(client.currentUser)
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('access-denied'))
  expect(field()).toBeNull()
})

test('direct guest entry returns to the exact protected URL and sign-out removes content', async () => {
  const { router, host, mount } = navigation()
  vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, ok: true, json: async () => [] })))
  const path = '/tickets?view=list#top'
  await router.push(path)
  expect(router.currentRoute.value.name).toBe('login')
  expect(router.currentRoute.value.query.redirect).toBe(path)
  mount()
  expect(host.textContent).not.toContain('Artists')
  const [client, observe] = sdk.onIdTokenChanged.mock.calls[0]
  client.currentUser = { uid: 'reader', email: 'reader@example.test' }
  await observe(client.currentUser)
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe(path))
  expect(host.textContent).toContain('reader@example.test')
  expect([...host.querySelectorAll('nav a')].map(a => a.textContent))
    .toEqual(['Home', 'About', 'Dashboard', 'Artists', 'Events', 'Tickets'])
  sdk.signOut.mockImplementation(async () => {
    client.currentUser = null
    await observe(null)
  })
  host.querySelector('[aria-controls="account"]').click()
  await nextTick()
  expect(host.querySelector('.account').textContent).toContain('Regular user')
  expect(host.querySelector('.account a')).toBeNull()
  host.querySelector('.account .logout').click()
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('login'))
  expect(host.querySelector('.account')).toBeNull()
  expect(host.querySelector('main h1').textContent).toBe('Welcome back')
  expect(host.textContent).not.toContain('reader@example.test')
  await router.push('/tickets')
  expect(router.currentRoute.value.name).toBe('login')
})

test('signed-in users leave guest routes only for known internal protected destinations', async () => {
  sdk.browserAuth.mockReturnValue({ currentUser: { uid: 'reader' } })
  const { router } = navigation()
  for (const redirect of ['https://outside.test', '//outside.test', '/\\outside.test', '/login',
    '/register', '/about', '/missing', '/artists/%5Cbad', '/events/..', ['/tickets', '/artists']]) {
    await router.push({ name: 'register', query: { redirect } })
    expect(router.currentRoute.value.path).toBe('/')
  }
  await router.push({ name: 'login', query: { redirect: '/events/abc%20def' } })
  expect(router.currentRoute.value.fullPath).toBe('/events/abc%20def')
})

test('administrator verification announces the pending check and aborts on unmount', async () => {
  sdk.browserAuth.mockReturnValue({ currentUser: { uid: 'admin' } })
  sdk.getIdTokenResult.mockResolvedValue({ claims: { admin: true } })
  sdk.getIdToken.mockResolvedValue('admin-token')
  const pending = Promise.withResolvers()
  const request = vi.fn(() => pending.promise)
  vi.stubGlobal('fetch', request)
  const { router, mount, host, unmount } = navigation()
  await router.push('/admin')
  mount()
  await vi.waitFor(() => expect(request).toHaveBeenCalledOnce())
  expect(host.querySelector('main [role=status]').textContent).toContain('Checking administrator')
  const signal = request.mock.calls[0][1].signal
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
  pending.resolve(Response.json({ admin: true }))
})

test('admin guard waits for restored claims and mounted access ends on role loss', async () => {
  const client = { currentUser: { uid: 'admin', email: 'admin@example.test' } }
  sdk.browserAuth.mockReturnValue(client)
  const claims = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(claims.promise)
  const { router, host, mount } = navigation()
  sdk.getIdToken.mockResolvedValue('admin-token')
  const request = vi.fn(async () => Response.json({ admin: true }))
  vi.stubGlobal('fetch', request)
  const entry = router.push('/admin')
  await vi.waitFor(() => expect(sdk.getIdTokenResult).toHaveBeenCalledOnce())
  expect(router.currentRoute.value.path).toBe('/')
  claims.resolve({ claims: { admin: true } })
  await entry
  mount()
  expect(host.querySelector('nav a[href="/admin"]')).toBeTruthy()
  expect(host.querySelector('.account a[href="/admin"]')).toBeTruthy()
  expect(host.querySelector('.account').textContent).toContain('Administrator')
  await vi.waitFor(() => expect(host.textContent).toContain('The server confirmed'))
  expect(request).toHaveBeenCalledWith('/api/auth/admin', expect.objectContaining({
    headers: { Authorization: 'Bearer admin-token' }, redirect: 'error'
  }))
  const refresh = Promise.withResolvers()
  sdk.getIdTokenResult.mockReturnValueOnce(refresh.promise)
  const update = sdk.onIdTokenChanged.mock.calls[0][1](client.currentUser)
  await nextTick()
  expect(host.textContent).not.toContain('The server confirmed')
  expect(host.querySelector('nav a[href="/admin"]')).toBeNull()
  expect(host.querySelector('.account a')).toBeNull()
  expect(host.querySelector('.account').textContent).toContain('Checking role')
  refresh.resolve({ claims: {} })
  await update
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/access-denied'))
  expect(host.querySelector('main a').getAttribute('href')).toBe('/')
  await router.push('/admin')
  expect(router.currentRoute.value.path).toBe('/access-denied')
  expect(request).toHaveBeenCalledOnce()
})

test.each([[401, 'Sign out'], [403, 'denied'], [503, 'Could not verify'], [200, 'Could not verify']])(
  'admin verification fails safely for status %i without a true confirmation', async (status, message) => {
    sdk.browserAuth.mockReturnValue({ currentUser: { uid: 'user' } })
    sdk.getIdTokenResult.mockResolvedValue({ claims: { admin: true } })
    sdk.getIdToken.mockResolvedValue('admin-token')
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ admin: 'true', debug: 'private' }, { status })))
    const { router, mount, host } = navigation()
    await router.push('/admin')
    mount()
    await vi.waitFor(() => expect(host.querySelector('main [role=alert]')?.textContent).toContain(message))
    expect(host.textContent).not.toMatch(/private|server confirmed/)
  })

test('a guest requesting admin is sent to login without a verification request', async () => {
  const { router } = navigation()
  await router.push('/admin')
  expect(router.currentRoute.value.name).toBe('login')
  expect(router.currentRoute.value.query.redirect).toBe('/admin')
  expect(sdk.getIdToken).not.toHaveBeenCalled()
})
