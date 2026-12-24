// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'

let changeIdentity
vi.mock('../src/firebase-auth.js', () => ({ browserAuth: () => ({
  currentUser: { uid: 'reader', email: 'reader@example.test' }
}) }))
vi.mock('firebase/auth', () => ({
  onIdTokenChanged(client, observe) {
    changeIdentity = account => {
      client.currentUser = account
      return observe(account)
    }
    observe(client.currentUser)
    return () => {}
  },
  getIdTokenResult: async () => ({ claims: {} }),
  getIdToken: async () => 'reader-token'
}))

const id = 'Ș %2F ?#'
const artist = { id, name: '<strong>Artist</strong>' }
const event = {
  id, name: 'Festival', type: 'festival', venue: 'Field', date: '2028-02-29',
  artistIds: ['one', 'one', id]
}
const ticket = { id, eventId: 'live', price: 0 }

let app
afterEach(() => {
  app?.unmount()
  app = undefined
  vi.unstubAllGlobals()
})

async function mount(path) {
  const calls = []
  vi.stubGlobal('fetch', (url, { signal, headers, redirect }) => {
    expect(headers.Authorization).toBe('Bearer reader-token')
    expect(redirect).toBe('error')
    const pending = Promise.withResolvers()
    calls.push({ url, signal, ...pending })
    return pending.promise
  })
  const pinia = createPinia()
  const router = createAppRouter(pinia, createMemoryHistory())
  await router.push(path)
  const host = document.createElement('div')
  app = createApp(App).use(pinia).use(router)
  await router.isReady()
  app.mount(host)
  await settle()
  return { calls, router, main: host.querySelector('main') }
}

function response(data, status = 200) {
  return { status, ok: status === 200, json: vi.fn(async () => data) }
}

async function settle() {
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}

test.each([
  ['artists', artist, artist.name, [id, artist.name]],
  ['events', event, event.name, [id, event.name, event.type, event.date, event.venue]],
  ['tickets', ticket, id + ' — 0', [id, ticket.eventId, '0']],
])('direct list and encoded detail for %s', async (resource, row, label, fields) => {
  const path = '/' + resource
  const { calls, main } = await mount(path)
  expect(main.textContent).toContain('Loading…')
  expect(calls[0].url).toBe('/api' + path)
  calls[0].resolve(response([row]))
  await settle()
  expect(main.querySelector('a').textContent.trim()).toBe(label)
  expect(main.querySelector('strong')).toBeNull()
  app.unmount()
  app = undefined

  const detailPath = path + '/' + encodeURIComponent(id)
  const detail = await mount(detailPath)
  expect(detail.calls[0].url).toBe('/api' + detailPath)
  detail.calls[0].resolve(response(row))
  await settle()
  const values = [...detail.main.querySelectorAll('dd')].map(node => node.textContent)
  expect(values.slice(0, fields.length)).toEqual(fields)
  if (resource === 'events') {
    expect([...detail.main.querySelectorAll('a')].map(a => a.textContent)).toEqual(row.artistIds)
  }
  expect(detail.main.querySelector('strong')).toBeNull()
})

test.each([
  ['/artists', [], 200, 'No artists yet.'],
  ['/artists/id', null, 404, 'Record not found.'],
  ['/tickets', null, 401, 'Could not verify your session. Sign out and sign in again.'],
  ['/artists', null, 404, 'Could not load artists.'],
  ['/artists', 'privateMarker', 500, 'Could not load artists.'],
  ['/artists', {}, 200, 'Could not load artists.'],
  ['/events', [{ id }], 200, 'Could not load events.'],
  ['/tickets/id', [], 200, 'Could not load tickets.'],
  ['/artists/id', artist, 200, 'Could not load artists.'],
])('safe status for %s with %j at %i', async (path, data, status, message) => {
  const { calls, main } = await mount(path)
  const result = response(data, status)
  calls[0].resolve(result)
  await settle()
  expect(main.querySelector('p').textContent).toBe(message)
  if (status !== 200) expect(result.json).not.toHaveBeenCalled()
})

test.each(['network', 'json'])('hides %s errors', async kind => {
  const { calls, main } = await mount('/artists')
  const error = new Error('privateMarker')
  if (kind === 'network') calls[0].reject(error)
  else calls[0].resolve({ ok: true, json: async () => { throw error } })
  await settle()
  expect(main.querySelector('[role=alert]').textContent).toBe('Could not load artists.')
  expect(main.textContent).not.toContain('privateMarker')
})

test('switching accounts aborts the old read and logout removes the protected view', async () => {
  const { calls, main, router } = await mount('/artists')
  await changeIdentity({ uid: 'other', email: 'other@example.test' })
  await settle()
  expect(calls[0].signal.aborted).toBe(true)
  expect(calls).toHaveLength(2)
  calls[1].resolve(response([{ id: 'new', name: 'Current artist' }]))
  await settle()
  calls[0].resolve(response([{ id: 'old', name: 'Previous artist' }]))
  await settle()
  expect(main.textContent).toContain('Current artist')
  expect(main.textContent).not.toContain('Previous artist')
  await changeIdentity(null)
  await settle()
  expect(router.currentRoute.value.name).toBe('login')
  expect(main.textContent).not.toContain('Current artist')
  expect(calls).toHaveLength(2)
})

test('dot segments never reach fetch and static routes do not request data', async () => {
  const { calls, router, main } = await mount('/')
  await router.push('/about')
  await router.push('/apiary')
  for (const value of ['.', '..']) {
    await router.push({ name: 'artists-detail', params: { id: value } })
    await settle()
    expect(main.querySelector('[role=alert]')).toBeTruthy()
  }
  expect(calls).toHaveLength(0)
})

test('late success and failure cannot replace the current route or update an unmounted app', async () => {
  const { calls, router, main } = await mount('/artists/first')
  await router.push('/artists/second')
  await settle()
  await router.push('/events/second')
  await settle()
  expect(calls.map(call => call.signal.aborted)).toEqual([true, true, false])
  calls[2].resolve(response({ ...event, id: 'second' }))
  await settle()
  calls[0].resolve(response({ id: 'first', name: 'stale' }))
  calls[1].reject(new Error('stale'))
  await settle()
  expect(main.querySelector('dl').textContent).toContain(event.name)
  expect(main.textContent).not.toContain('stale')
  await router.push('/tickets')
  await settle()
  expect(main.textContent).toContain('Loading…')
  expect(main.querySelector('dl')).toBeNull()
  app.unmount()
  app = undefined
  expect(calls[3].signal.aborted).toBe(true)
  calls[3].resolve(response([ticket]))
  await settle()
  expect(main.textContent).not.toContain(ticket.id)
})
