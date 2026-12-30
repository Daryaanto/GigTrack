// @vitest-environment jsdom
import { expect, onTestFinished, test, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { createPinia, disposePinia } from 'pinia'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'

let live
vi.mock('../src/firebase-catalog.js', () => ({
  subscribeCatalog(receive, failed, cached) {
    live = { receive, failed, cached }
    receive({ artists: 0, events: 0, tickets: 0 })
    return () => {}
  }
}))

let identify
vi.mock('../src/firebase-auth.js', () => ({ browserAuth: () => ({}) }))
vi.mock('firebase/auth', () => ({
  onIdTokenChanged(client, observe) {
    identify = account => {
      client.currentUser = account
      return observe(account)
    }
    return () => {}
  },
  getIdTokenResult: async account => ({ claims: { admin: account.admin } }),
  getIdToken: async () => 'test',
}))

const reader = { uid: 'user', email: 'user@example.test' }
const artist = { id: 'a', name: 'Aria' }
const concert = {
  id: 'Ș %2F ?#', name: 'Solo', type: 'concert', venue: 'Hall', date: '2096-02-29', artistIds: ['a'],
}
const festival = {
  ...concert, id: 'f', name: 'Open Air', venue: 'Park', type: 'festival', date: '2095-12-31',
}
const summary = { name: concert.name, venue: concert.venue, type: concert.type, date: concert.date }
const ticket = { id: 't', eventId: concert.id, price: 0, event: summary }
const old = { ...concert, id: 'old', name: 'Yesterday', date: '2000-01-01' }
const response = (data, status = 200) => ({ status, ok: status < 300, json: async () => data })
const settle = () => new Promise(resolve => setTimeout(resolve, 0))

async function open(account = reader, data = {}) {
  const calls = []
  vi.stubGlobal('fetch', async (path, options) => {
    const resource = path.split('/')[2]
    calls.push({ path, ...options })
    const result = data[resource] ?? []
    return typeof result === 'function' ? result(options) : response(result)
  })
  const pinia = createPinia()
  const router = createAppRouter(pinia, createMemoryHistory())
  const auth = useAuthStore(pinia)
  void auth.initialize()
  const entering = router.push('/dashboard')
  await settle()
  expect(auth.ready).toBe(false)
  expect(calls).toHaveLength(0)
  await identify(account)
  await entering
  const host = document.createElement('div')
  const app = createApp(App).use(pinia).use(router)
  await router.isReady()
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    disposePinia(pinia)
    vi.unstubAllGlobals()
  })
  await settle()
  const main = host.querySelector('main')
  const text = selector => [...main.querySelectorAll(selector)].map(node => node.textContent)
  return { router, calls, host, main, text, catalog: useCatalogStore(pinia) }
}

test('T7 event revisions refresh Dashboard events without fetching ticket totals again', async () => {
  const data = { events: [concert], tickets: [ticket] }
  const { calls, text, catalog } = await open(reader, data)
  data.events = [festival]
  catalog.invalidate('events')
  await settle()
  expect(calls.slice(3).map(call => call.path)).toEqual(['/api/events'])
  expect(text('ol a')).toEqual(['Open Air'])
  expect(text('dd').at(-1)).toBe('1')
})

test('T3 dashboard reflects live metadata, failure, retry and logout without extra reads', async () => {
  const { host, calls } = await open()
  const status = () => host.querySelector('.feedback [role=status]')
  expect(status().textContent).toContain('Live updates connected')
  live.cached()
  await nextTick()
  expect(status().textContent).toContain('Connecting to live updates')
  expect(status().querySelector('button')).toBeNull()
  live.failed()
  await nextTick()
  expect(status().textContent).toContain('Live updates unavailable')
  status().querySelector('button').click()
  await nextTick()
  expect(status().textContent).toContain('Live updates connected')
  expect(calls).toHaveLength(3)
  await identify(null)
  await nextTick()
  expect(status()).toBeNull()
})

test('T2 guest has no dashboard reads or navigation and returns after login', async () => {
  const { host, router, calls, main } = await open(null)
  expect(router.currentRoute.value.name).toBe('login')
  expect(router.currentRoute.value.query.redirect).toBe('/dashboard')
  expect(host.querySelector('nav a[href="/dashboard"]')).toBeNull()
  expect(calls).toHaveLength(0)
  await identify(reader)
  await vi.waitFor(() => expect(main.querySelectorAll('dd')).toHaveLength(7))
  expect(router.currentRoute.value.path).toBe('/dashboard')
  expect(calls).toHaveLength(3)
})

test.each([false, true])('T2 direct access, links, history and re-entry for admin=%s', async admin => {
  const { router, calls, main, host, text } = await open({ ...reader, admin }, {
    artists: [artist], events: [concert, old, festival], tickets: [ticket],
  })
  expect(host.querySelector('nav a[aria-current="page"]').textContent).toBe('Dashboard')
  expect(text('dt').map(label => label.trim())).toEqual(['Total artists', 'Total events', 'Concerts', 'Festivals',
    'Upcoming (including today, local time)', 'Past', 'Total ticket entries'])
  expect(text('dd')).toEqual(['1', '3', '2', '1', '2', '1', '1'])
  expect(text('ol a')).toEqual(['Open Air', 'Solo'])
  expect(text('ol time')).toEqual(['2095-12-31', '2096-02-29'])
  expect([...main.querySelectorAll('ol time')].map(node => node.dateTime)).toEqual([festival.date, concert.date])
  expect(text('ol .badge')).toEqual(['festival', 'concert'])
  expect(text('ol p')).toEqual(['Park', 'Hall'])
  expect(main.querySelectorAll('ol .artwork.event.card')).toHaveLength(2)
  expect(main.querySelector('.banner a').textContent.trim()).toBe('Explore events')
  expect([...main.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual([
    '/events', '/artists', '/events', '/tickets', '/events/f', '/events/' + encodeURIComponent(concert.id),
  ])
  expect(calls.map(call => call.path).sort()).toEqual(['/api/artists', '/api/events', '/api/tickets'])
  await router.push('/about')
  expect(main.textContent).toContain('About GigTrack')
  router.back()
  await vi.waitFor(() => expect(text('dd')).toHaveLength(7))
  expect(calls).toHaveLength(6)
  router.forward()
  await vi.waitFor(() => expect(main.textContent).toContain('About GigTrack'))
  await identify(null)
  await router.push('/')
  expect(main.textContent).toContain('Track concerts')
  await router.push('/about')
  expect(main.textContent).toContain('About GigTrack')
})

test('T3 previews five ordered cards without limiting the upcoming count or fetching details', async () => {
  const events = ['f', 'e', 'b', 'd', 'a', 'c'].map(id => ({ ...concert, id, name: id.repeat(100) }))
  const { main, text, calls } = await open(reader, { events: [...events, old] })
  expect(text('ol a')).toEqual(['a', 'b', 'c', 'd', 'e'].map(id => id.repeat(100)))
  expect(text('dd')).toEqual(['0', '7', '7', '0', '6', '1', '0'])
  expect(main.querySelectorAll('ol li')).toHaveLength(5)
  expect(calls).toHaveLength(3)
})

test('T2 blank event names retain readable links including whitespace-only IDs', async () => {
  const { text } = await open(reader, { events: [
    { ...concert, name: '', id: 'known' }, { ...festival, name: ' ', id: '  ' },
  ] })
  expect(text('ol a')).toEqual(['%20%20', 'known'])
})

test('T3 loading is distinct from confirmed zeros, all past and both theme states', async () => {
  const pending = Promise.withResolvers()
  const data = { events: () => pending.promise }
  const { host, main, text, catalog } = await open(reader, data)
  expect(text('dd')).toEqual(['0', '0'])
  expect(main.textContent).toContain('Loading events')
  expect(main.textContent).not.toContain('No upcoming')
  pending.resolve(response([]))
  await settle()
  expect(text('dd')).toEqual(Array(7).fill('0'))
  for (const resource of ['artists', 'events', 'tickets']) {
    expect(main.textContent).toContain('No ' + resource + ' yet.')
  }
  onTestFinished(() => {
    delete document.documentElement.dataset.theme
    document.documentElement.style.removeProperty('color-scheme')
    localStorage.removeItem('gigtrack-theme')
  })
  expect(host.firstElementChild.dataset.theme).toBe('dark')
  host.querySelector('header .theme').click()
  await nextTick()
  expect(host.firstElementChild.dataset.theme).toBe('light')
  data.events = [old]
  catalog.invalidate()
  await settle()
  expect(text('dd')).toEqual(['0', '1', '1', '0', '0', '1', '0'])
  expect(main.textContent).toContain('No upcoming events.')
  expect(main.textContent).not.toContain('No events yet.')
})

test.each([
  ['network', () => Promise.reject(new Error('private'))],
  ['HTTP', () => response('private', 500)],
  ['malformed list', () => response([{ id: 'private' }])],
])('T3 %s failure preserves other totals and retries only events', async (_, fail) => {
  const data = { artists: [artist], events: fail, tickets: [ticket] }
  const { calls, text, main } = await open(reader, data)
  expect(text('dd')).toEqual(['1', '1'])
  expect(text('[role=alert]')).toEqual(['Could not load events.'])
  expect(main.textContent).not.toContain('private')
  expect(text('button')).toEqual(['Retry events'])
  data.events = [concert]
  main.querySelector('button').click()
  await settle()
  expect(calls).toHaveLength(4)
  expect(calls.at(-1).path).toBe('/api/events')
  expect(text('ol a')).toEqual(['Solo'])
  expect(text('[role=alert]')).toEqual([])
})

test('T3 expired session gives sign-in guidance and no false ticket count', async () => {
  const { text } = await open(reader, { tickets: () => response(null, 401) })
  expect(text('[role=alert]')[0]).toContain('Sign out and sign in again.')
  expect(text('dt').map(label => label.trim())).not.toContain('Total ticket entries')
  expect(text('button')).toEqual([])
})

test('T4 successful writes reload complete totals and discard an older revision', async () => {
  const stale = Promise.withResolvers()
  const data = { events: () => stale.promise }
  const { calls, catalog, text } = await open({ ...reader, admin: true }, data)
  const original = calls.find(call => call.path === '/api/events')
  for (const resource of ['artists', 'events', 'tickets']) {
    let rows = []
    data[resource] = ({ method, body }) => {
      if (!method) return response(rows)
      if (method === 'DELETE') {
        rows = []
        return response(null, 204)
      }
      const id = { artists: artist.id, events: concert.id, tickets: ticket.id }[resource]
      rows = [{ ...rows[0], ...JSON.parse(body), id }]
      if (resource === 'tickets') rows[0].event = summary
      return response(rows[0], method === 'POST' ? 201 : 200)
    }
  }
  async function check(write, totals, preview = []) {
    const count = calls.length
    expect((await write).kind).toBe('success')
    await settle()
    expect(calls).toHaveLength(count + 2)
    expect(calls.at(-1).path).toBe(calls[count].path.split('/').slice(0, 3).join('/'))
    expect(calls.at(-1).method).toBeUndefined()
    expect(text('dd')).toEqual(totals.map(String))
    expect(text('ol a')).toEqual(preview)
  }
  await check(catalog.create('artists', { name: artist.name }), [1, 0])
  expect(original.signal.aborted).toBe(false)
  expect(text('[role=status]').join(' ')).toContain('Loading events')
  const { id, ...fields } = concert
  await check(catalog.create('events', fields), [1, 1, 1, 0, 1, 0, 0], ['Solo'])
  expect(original.signal.aborted).toBe(true)
  stale.resolve(response([festival]))
  await settle()
  expect(text('ol a')).toEqual(['Solo'])
  await check(catalog.create('tickets', { eventId: id, price: 0 }), [1, 1, 1, 0, 1, 0, 1], ['Solo'])
  await check(catalog.update('events', id, { type: 'festival', date: old.date }), [1, 1, 0, 1, 0, 1, 1])
  await check(catalog.remove('tickets', ticket.id), [1, 1, 0, 1, 0, 1, 0])
  await check(catalog.update('events', id, { date: festival.date }), [1, 1, 0, 1, 1, 0, 0], ['Solo'])
  await check(catalog.remove('events', id), [1, 0, 0, 0, 0, 0, 0])
  await check(catalog.remove('artists', artist.id), [0, 0, 0, 0, 0, 0, 0])
})

test('T4 identity replacement and logout clear protected data and cancel pending replies', async () => {
  const stale = Promise.withResolvers()
  const data = { artists: () => stale.promise, events: [concert] }
  const { calls, host, main, router, text } = await open(reader, data)
  expect(text('ol a')).toEqual(['Solo'])
  data.artists = []
  data.events = [festival]
  await identify({ uid: 'other', email: 'other@example.test' })
  await settle()
  expect(calls.find(call => call.path === '/api/artists').signal.aborted).toBe(true)
  stale.resolve(response([artist]))
  await settle()
  expect(text('dd')[0]).toBe('0')
  expect(text('ol a')).toEqual(['Open Air'])
  await identify(null)
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('login'))
  expect(main.textContent).not.toContain('Open Air')
  expect(text('dd')).toEqual([])
  expect(host.querySelector('nav a[href="/dashboard"]')).toBeNull()
})
