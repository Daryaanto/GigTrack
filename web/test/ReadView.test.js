// @vitest-environment jsdom
import './dialog.js'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'

vi.mock('../src/firebase-catalog.js', () => ({
  subscribeCatalog(receive) {
    receive({ artists: 0, events: 0, tickets: 0 })
    return () => {}
  }
}))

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
const ticket = { id, eventId: 'live', price: 0,
  event: { name: 'Open Air', venue: 'Field', date: '2028-02-29', type: 'festival' } }

let app
afterEach(() => {
  vi.useRealTimers()
  app?.unmount()
  app = undefined
  vi.unstubAllGlobals()
})

async function mount(path, admin = false, rawPage = false) {
  const calls = []
  vi.stubGlobal('fetch', (url, { signal, headers, redirect, method, body }) => {
    expect(headers.Authorization).toBe('Bearer reader-token')
    expect(redirect).toBe('error')
    const pending = Promise.withResolvers()
    calls.push({ url, signal, method, body, ...pending })
    return pending.promise.then(async result => {
      if (rawPage || !url.includes('?') || !result.ok) return result
      const data = await result.json()
      return Array.isArray(data) ? pageResponse(data) : result
    })
  })
  const pinia = createPinia()
  const router = createAppRouter(pinia, createMemoryHistory())
  await router.push(path)
  const auth = useAuthStore(pinia)
  auth.admin = admin
  const host = document.createElement('div')
  document.body.append(host)
  onTestFinished(() => host.remove())
  app = createApp(App).use(pinia).use(router)
  await router.isReady()
  app.mount(host)
  await settle()
  const main = host.querySelector('main')
  return { calls, router, main, auth, catalog: useCatalogStore(pinia), button: label =>
    [...main.querySelectorAll('button')].find(item => item.textContent === label) }
}

function response(data, status = 200) {
  return { status, ok: status === 200, json: vi.fn(async () => data) }
}

function pageResponse(items, nextCursor = null) {
  return response({ items, pagination: { hasMore: nextCursor !== null, nextCursor } })
}

async function settle() {
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}

const earlier = { ...event, id: 'earlier', date: '2027-12-31', type: 'concert', name: 'Solo', venue: 'Arena' }
const eventRows = [event, earlier]

test.each([true, false])('artist grid preserves full labels, link encoding and create access for admin=%s', async admin => {
  const { main, calls, auth } = await mount('/artists', admin)
  expect(main.querySelector('.skeletons').getAttribute('aria-hidden')).toBe('true')
  const name = 'LongArtistName'.repeat(20)
  calls[0].resolve(response([{ id, name }, { id: 'known', name: ' ' }, { id: '  ', name: '' }]))
  await settle()
  const cards = [...main.querySelectorAll('ul.catalog-grid li a.artist-card')]
  expect(cards.map(card => card.textContent)).toEqual([name, 'known', '%20%20'])
  expect(cards.map(card => card.getAttribute('href'))).toEqual([
    '/artists/' + encodeURIComponent(id), '/artists/known', '/artists/%20%20',
  ])
  for (const card of cards) {
    expect(card.querySelector('.artwork.artist.card').getAttribute('aria-hidden')).toBe('true')
  }
  const create = () => main.querySelector('a[href="/artists/actions/new"]')
  expect(!!create()).toBe(admin)
  if (admin) expect(create().textContent).toBe('Add Artist')
  auth.rolePending = true
  await nextTick()
  expect(create()).toBeNull()
  expect(calls).toHaveLength(1)
})

test.each([['artists', artist], ['tickets', ticket]])(
  'observer and manual retry share bounded requests for %s', async (resource, row) => {
    const observers = []
    vi.stubGlobal('IntersectionObserver', class {
      constructor(notify) {
        this.enter = () => notify([{ isIntersecting: true }])
        observers.push(this)
      }
      observe(element) { expect(element.textContent.trim()).toBe('Load More') }
      disconnect = vi.fn()
    })
    const { main, calls } = await mount('/' + resource, false, true)
    expect(calls[0].url).toContain('?page=1&limit=20')
    calls[0].resolve(pageResponse([row], 'next'))
    await settle()
    observers[0].enter()
    observers[0].enter()
    await settle()
    expect(calls).toHaveLength(2)
    expect(calls[1].url).toContain('&cursor=next')
    expect(main.querySelector('.pagination button').disabled).toBe(true)
    expect(main.querySelector('.continuation').getAttribute('aria-hidden')).toBe('true')
    expect(main.querySelector('.pagination [role=status]').textContent).toContain('Loading more')
    expect(observers[0].disconnect).toHaveBeenCalled()
    calls[1].reject(new Error('offline'))
    await settle()
    expect(main.querySelectorAll('li')).toHaveLength(1)
    expect(main.querySelector('[role=alert]').textContent).toContain('Could not load more')
    expect(observers).toHaveLength(1)
    main.querySelector('.pagination button').click()
    await settle()
    expect(calls[2].url).toBe(calls[1].url)
    calls[2].resolve(pageResponse([row, { ...row, id: 'second' }], 'last'))
    await settle()
    expect(main.querySelectorAll('li')).toHaveLength(2)
    observers[1].enter()
    await settle()
    calls[3].resolve(pageResponse([{ ...row, id: 'third' }]))
    await settle()
    observers[1].enter()
    await settle()
    expect(calls).toHaveLength(4)
    expect(main.querySelectorAll('li')).toHaveLength(3)
    expect(main.querySelector('.pagination button')).toBeNull()
    expect(main.textContent).toContain('End of list.')
  })

test.each(['artists', 'tickets'])('manual %s loading ignores stale pages after writes and route exit', async resource => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const { main, calls, catalog, router } = await mount('/' + resource, false, true)
  const row = resource === 'artists' ? artist : ticket
  calls[0].resolve(pageResponse([row], 'old'))
  await settle()
  main.querySelector('.pagination button').click()
  await settle()
  catalog.invalidate(resource === 'artists' ? 'events' : 'artists')
  await settle()
  expect(calls).toHaveLength(2)
  expect(calls[1].signal.aborted).toBe(false)
  catalog.invalidate(resource)
  await settle()
  expect(calls[1].signal.aborted).toBe(true)
  expect(calls[2].url).toBe(calls[0].url)
  calls[1].resolve(pageResponse([row]))
  await settle()
  expect(main.querySelectorAll('li')).toHaveLength(1)
  expect(main.textContent).toContain('Refreshing ' + resource)
  expect(main.querySelector('.pagination button')).toBeNull()
  calls[2].resolve(pageResponse([row], 'old'))
  await settle()
  main.querySelector('.pagination button').click()
  await settle()
  calls[3].resolve(pageResponse([row, { ...row, id: 'fresh' }], 'next'))
  await settle()
  expect(main.querySelectorAll('li')).toHaveLength(2)
  main.querySelector('.pagination button').click()
  await settle()
  await router.push('/about')
  await settle()
  expect(calls[4].signal.aborted).toBe(true)
  calls[4].resolve(pageResponse([row]))
  await settle()
  expect(main.querySelector('.pagination')).toBeNull()
})

test.each([true, false])('T7 cold ticket cards show event data and retain distinct ticket targets, admin=%s', async admin => {
  const { calls, main, catalog } = await mount('/tickets', admin)
  const second = { ...ticket, id: 'pass', price: 12.345 }
  const blank = { ...ticket, id: 'blank', event: { ...ticket.event, name: '  ' } }
  calls[0].resolve(response([ticket, second, blank]))
  await settle()
  const cards = [...main.querySelectorAll('.ticket-card')]
  expect(cards).toHaveLength(3)
  expect(cards.map(card => card.querySelector('h2 a').textContent)).toEqual(['Open Air', 'Open Air', 'Unnamed event'])
  for (const [index, row] of [ticket, second, blank].entries()) {
    const card = cards[index]
    expect(card.querySelectorAll('a')).toHaveLength(1)
    const link = card.querySelector('a')
    expect(link.getAttribute('href')).toBe('/tickets/' + encodeURIComponent(row.id))
    expect(link.getAttribute('aria-describedby')).toBe(card.querySelector('.stub').id)
    expect(card.querySelector('.identifier').textContent).toBe(row.id)
    expect(card.querySelector('.stub b').textContent).toBe(String(row.price))
    expect(card.querySelector('time').dateTime).toBe(row.event.date)
    expect(card.querySelector('.venue').textContent).toBe(row.event.venue)
    expect(card.querySelector('.type').textContent.trim()).toBe(row.event.type)
  }
  expect(!!main.querySelector('a[href="/tickets/actions/new"]')).toBe(admin)
  catalog.invalidate('events')
  await settle()
  calls[1].resolve(response([{ ...ticket, event: { ...ticket.event, name: 'New show' } }]))
  await settle()
  expect(main.querySelector('.ticket-card h2 a').textContent).toBe('New show')
  expect(calls.map(call => call.url)).toEqual(Array(2).fill('/api/tickets?page=1&limit=20'))
})

test('T7 event change resets ticket cursor, IDs and observer, ignoring late continuation', async () => {
  const observers = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(notify) {
      this.enter = () => notify([{ isIntersecting: true }])
      observers.push(this)
    }
    observe() {}
    disconnect = vi.fn()
  })
  const { main, calls, catalog } = await mount('/tickets', false, true)
  calls[0].resolve(pageResponse([ticket], 'same'))
  await settle()
  observers[0].enter()
  await settle()
  catalog.invalidate('events')
  await settle()
  expect(calls[1].signal.aborted).toBe(true)
  expect(observers[0].disconnect).toHaveBeenCalledOnce()
  expect(calls[2].url).toBe('/api/tickets?page=1&limit=20')
  calls[2].resolve(pageResponse([{ ...ticket, price: 7 }], 'same'))
  calls[1].resolve(pageResponse([{ ...ticket, id: 'old' }]))
  await settle()
  observers[0].enter()
  expect(main.querySelectorAll('li')).toHaveLength(1)
  expect(main.querySelector('li').textContent).toContain('7')
  observers[1].enter()
  await settle()
  expect(calls).toHaveLength(4)
  expect(calls[3].url).toBe(calls[1].url)
  calls[3].resolve(pageResponse([{ ...ticket, id: 'new' }]))
  await settle()
  expect(main.querySelectorAll('li')).toHaveLength(2)
})

test('T7 combined ticket and event invalidation replaces a cold detail once and rejects the stale reply', async () => {
  const { main, calls, catalog } = await mount('/tickets/pass')
  catalog.invalidate('events')
  catalog.invalidate('tickets')
  await settle()
  expect(calls.map(call => call.url)).toEqual(['/api/tickets/pass', '/api/tickets/pass'])
  expect(calls[0].signal.aborted).toBe(true)
  calls[1].resolve(response({ ...ticket, id: 'pass', price: 55 }))
  await settle()
  calls[0].resolve(response({ ...ticket, id: 'pass', price: 99 }))
  await settle()
  expect(main.textContent).toContain('55')
  expect(main.textContent).not.toContain('99')
})

test.each(['artists', 'tickets'])('initial %s service errors never trigger a full read', async resource => {
  const { main, calls } = await mount('/' + resource)
  calls[0].resolve(response({}, 503))
  await settle()
  expect(calls.map(call => call.url)).toEqual(['/api/' + resource + '?page=1&limit=20'])
  expect(main.querySelector('[role=alert]').textContent).toContain('Could not load')
})

test.each(['/events', '/events/first'])('denied reads show a safe error on %s', async path => {
  const { main, calls } = await mount(path)
  calls[0].resolve(response({}, 403))
  await settle()
  expect(main.querySelector('[role=alert]').textContent).toContain('Could not load events')
  expect(main.querySelector('.pagination')).toBeNull()
})

async function selectSort(main, control, index, value) {
  const select = main.querySelector('#event-sort-' + control + '-' + index)
  select.value = value
  select.dispatchEvent(new Event('change'))
  await nextTick()
  expect(select.value).toBe(value)
}

async function chooseOrder(main, key) {
  const [field, direction] = key.split('-')
  if (!main.querySelector('#event-sort-field-0')) {
    main.querySelector('.sort-panel .footer button').click()
    await nextTick()
  }
  await selectSort(main, 'field', 0, field)
  await selectSort(main, 'direction', 0, direction)
}

test('T4 event posters retain full metadata and stable artwork through sorting', async () => {
  const { main, calls } = await mount('/events')
  const long = { ...event, venue: 'Venue'.repeat(60), name: 'Festival'.repeat(45) }
  calls[0].resolve(response([long, earlier]))
  await settle()
  const cards = () => [...main.querySelectorAll('ul.catalog-grid .event-card')]
  expect(cards()).toHaveLength(2)
  const original = cards()
  for (const [index, row] of [earlier, long].entries()) {
    const card = original[index]
    expect(card.querySelectorAll('a')).toHaveLength(1)
    expect(card.querySelector('h2 a').textContent).toBe(row.name)
    expect(card.querySelector('.badge').textContent).toBe(row.type)
    expect(card.querySelector('time').dateTime).toBe(row.date)
    expect(card.querySelector('time').textContent).toBe(row.date)
    expect(card.querySelector('p').textContent).toBe(row.venue)
    expect(card.querySelector('.artwork.event.card').getAttribute('aria-hidden')).toBe('true')
  }
  const artwork = original[1].querySelector('.artwork')
  await chooseOrder(main, 'date-desc')
  expect(cards()[0].querySelector('.artwork')).toBe(artwork)
  expect(calls.map(call => call.url)).toEqual(['/api/events'])
})

test.each([false, true])('T6 accessible event ordering without extra requests, admin=%s', async admin => {
  const { calls, main, router, button } = await mount('/events', admin)
  expect(main.querySelector('select')).toBeNull()
  calls[0].resolve(response(eventRows))
  await settle()
  expect(main.querySelector('.configuration').textContent).toBe('Newest first')
  button('Add criterion').click()
  await settle()
  const select = main.querySelector('#event-sort-field-0')
  expect(select.getAttribute('aria-label')).toBe('Field for criterion 1')
  expect(select.value).toBe('date')
  expect([...select.options].map(option => option.value)).toEqual(['date', 'name', 'type', 'venue'])
  const direction = main.querySelector('#event-sort-direction-0')
  expect(direction.getAttribute('aria-label')).toBe('Direction for criterion 1')
  expect([...direction.options].map(option => option.textContent.trim())).toEqual(['Earliest first', 'Latest first'])
  expect(!!main.querySelector('a[href="/events/actions/new"]')).toBe(admin)
  const links = () => [...main.querySelectorAll('li a')].map(link => link.getAttribute('href'))
  const first = '/events/earlier'
  const second = '/events/' + encodeURIComponent(id)
  expect(links()).toEqual([first, second])
  onTestFinished(() => {
    delete document.documentElement.dataset.theme
    document.documentElement.style.removeProperty('color-scheme')
    localStorage.removeItem('gigtrack-theme')
  })
  expect(main.parentElement.dataset.theme).toBe('dark')
  main.parentElement.querySelector('header .theme').click()
  await nextTick()
  expect(main.parentElement.dataset.theme).toBe('light')
  for (const key of ['date-desc', 'name-asc', 'type-desc', 'venue-desc']) {
    await chooseOrder(main, key)
    expect(links()).toEqual([second, first])
  }
  for (const key of ['venue-asc', 'type-asc', 'name-desc', 'date-asc']) {
    await chooseOrder(main, key)
    expect(links()).toEqual([first, second])
  }
  expect(calls.map(call => call.url)).toEqual(['/api/events'])
  expect(main.querySelector('.pagination').textContent).toContain('Showing 2 of 2 events.')
  expect(button('Load More')).toBeUndefined()
  await chooseOrder(main, 'date-desc')
  main.querySelector('li a').click()
  await settle()
  expect(router.currentRoute.value.params.id).toBe(id)
  calls.at(-1).resolve(response(event))
  await settle()
  expect(main.querySelector('select')).toBeNull()
  await router.push('/events')
  await settle()
  calls.at(-1).resolve(response(eventRows))
  await settle()
  expect(main.querySelector('#event-sort-field-0').value).toBe('date')
  expect(main.querySelector('#event-sort-direction-0').value).toBe('desc')
  expect(links()).toEqual([second, first])
})

test('T6 empty Events supports sorting and paged lists have independent controls', async () => {
  const { calls, main, router } = await mount('/events')
  calls[0].resolve(response([]))
  await settle()
  expect(main.textContent).toContain('No events yet.')
  await chooseOrder(main, 'name-desc')
  for (const [path, row] of [['/artists', artist], ['/tickets', ticket]]) {
    await router.push(path)
    await settle()
    calls.at(-1).resolve(response([row]))
    await settle()
    expect(main.querySelector('.page-order select').value).toBe('newest')
    expect(main.querySelector('[data-sort-control]')).toBeNull()
    expect(main.querySelectorAll('li')).toHaveLength(1)
  }
})

test.each([['artists', artist, 'name'], ['tickets', ticket, 'price']])(
  'T5 %s changes order at depth, cancels obsolete loads and preserves focus and navigation choices',
  async (resource, row, field) => {
    const scrollTo = vi.fn()
    const original = Object.getOwnPropertyDescriptor(document, 'scrollingElement')
    Object.defineProperty(document, 'scrollingElement', { configurable: true, value: { scrollTo } })
    onTestFinished(() => {
      if (original) Object.defineProperty(document, 'scrollingElement', original)
      else delete document.scrollingElement
    })
    const observers = []
    vi.stubGlobal('IntersectionObserver', class {
      constructor(notify) { observers.push(() => notify([{ isIntersecting: true }])) }
      observe() {}
      disconnect() {}
    })
    const { calls, main, router, catalog } = await mount('/' + resource, false, true)
    const select = main.querySelector('.page-order select')
    expect(select.labels[0].textContent).toContain('Sort ' + resource)
    expect(select.tabIndex).toBe(0)
    expect([...select.options].map(option => option.text)).toEqual(resource === 'artists'
      ? ['Newest first', 'Name: A–Z', 'Name: Z–A']
      : ['Newest first', 'Price: Low to High', 'Price: High to Low'])
    expect([...select.options].map(option => option.value)).toEqual(['newest', field + '-asc', field + '-desc'])
    const choose = order => {
      select.value = order
      select.dispatchEvent(new Event('change'))
    }
    const rows = start => Array.from({ length: 20 }, (_, i) => ({ ...row, id: String(start + i) }))
    const base = '/api/' + resource + '?page=1&limit=20'
    calls[0].resolve(pageResponse(rows(0), 'first'))
    await settle()
    observers[0]()
    await settle()
    calls[1].resolve(pageResponse(rows(20), 'second'))
    await settle()
    expect(main.querySelectorAll('li')).toHaveLength(40)
    observers[1]()
    await settle()
    scrollTo.mockClear()
    select.focus()
    choose(field + '-asc')
    observers[1]()
    await settle()
    expect(calls[2].signal.aborted).toBe(true)
    expect(calls[3].url).toBe(base + '&sort=' + field + '-asc')
    expect(document.activeElement).toBe(select)
    expect(main.querySelectorAll('li')).toHaveLength(0)
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
    choose(field + '-desc')
    await settle()
    expect(calls[3].signal.aborted).toBe(true)
    const desc = base + '&sort=' + field + '-desc'
    expect(calls[4].url).toBe(desc)
    calls[4].resolve(pageResponse(rows(0), 'first'))
    await settle()
    calls[2].resolve(pageResponse(rows(40)))
    calls[3].resolve(pageResponse([]))
    observers[1]()
    await settle()
    expect(main.querySelectorAll('li')).toHaveLength(20)
    expect(calls).toHaveLength(5)
    main.querySelector('.pagination button').click()
    await settle()
    expect(calls[5].url).toBe(desc + '&cursor=first')
    await router.push('/' + resource + '/0')
    await settle()
    expect(calls[5].signal.aborted).toBe(true)
    expect(main.querySelector('.page-order')).toBeNull()
    expect(calls[6].url).toBe('/api/' + resource + '/0')
    await router.push('/' + resource)
    await settle()
    expect(calls[7].url).toBe(desc)
    calls[7].resolve(pageResponse([]))
    await settle()
    expect(main.textContent).toContain('No ' + resource + ' yet.')
    expect(main.querySelector('.page-order select').value).toBe(field + '-desc')
    catalog.setPageOrder(resource, 'newest')
    await settle()
    expect(calls[8].url).toBe(base)
    await changeIdentity(null)
    await settle()
    calls[8].resolve(pageResponse(rows(0)))
    await settle()
    expect(calls[8].signal.aborted).toBe(true)
    expect(main.querySelector('.catalog-grid')).toBeNull()
  })

test('T6 revision and role loss retain order, stale replies and session changes cannot restore it', async () => {
  const { calls, catalog, main } = await mount('/events', true)
  calls[0].resolve(response(eventRows))
  await settle()
  await chooseOrder(main, 'name-desc')
  catalog.invalidate()
  await settle()
  const stale = calls.at(-1)
  await changeIdentity({ uid: 'reader', email: 'reader@example.test' })
  await settle()
  expect(stale.signal.aborted).toBe(true)
  calls.at(-1).resolve(response(eventRows))
  await settle()
  expect(main.querySelector('#event-sort-field-0').value).toBe('name')
  expect(main.querySelector('#event-sort-direction-0').value).toBe('desc')
  expect(main.querySelector('li a').textContent).toBe('Solo')
  expect(main.querySelector('a[href="/events/actions/new"]')).toBeNull()
  stale.resolve(response([]))
  await settle()
  expect(main.querySelectorAll('li')).toHaveLength(2)
  expect(useCatalogStore(createPinia()).eventSort).toEqual([])
  await changeIdentity({ uid: 'next', email: 'next@example.test' })
  await settle()
  calls.at(-1).resolve(response(eventRows))
  await settle()
  expect(main.querySelector('#event-sort-field-0')).toBeNull()
  expect(main.querySelector('.configuration').textContent).toBe('Newest first')
  await chooseOrder(main, 'venue-desc')
  await changeIdentity(null)
  await settle()
  expect(catalog.eventSort).toEqual([])
  expect(main.querySelector('select')).toBeNull()
})

test('G2 collapsed sorting still shows applied priorities without rereading events', async () => {
  const { main, calls, button } = await mount('/events')
  calls[0].resolve(response(eventRows))
  await settle()
  const panel = main.querySelector('details.sort-panel')
  const summary = panel.querySelector('summary')
  const configuration = () => summary.querySelector('.configuration').textContent
  expect(panel.open).toBe(true)
  expect(configuration()).toBe('Newest first')
  await chooseOrder(main, 'venue-desc')
  button('Add criterion').click()
  await settle()
  const legends = [...panel.querySelectorAll('fieldset legend')].map(node => node.textContent)
  expect(legends).toEqual(['1. Sort by', '2. Then by'])
  expect(configuration()).toBe('Venue · Z to A → Date · Earliest first')
  panel.querySelector('[aria-label="Move up criterion 2"]').click()
  await settle()
  summary.click()
  expect(panel.open).toBe(false)
  expect(configuration()).toBe('Date · Earliest first → Venue · Z to A')
  expect(main.querySelector('li a').textContent).toBe('Solo')
  summary.click()
  expect(panel.open).toBe(true)
  button('Reset sorting').click()
  await settle()
  summary.click()
  expect(configuration()).toBe('Newest first')
  expect(calls.map(call => call.url)).toEqual(['/api/events'])
})

test('advanced controls apply independent priorities, limit fields, manage focus and reset', async () => {
  const { calls, catalog, main, button, router } = await mount('/events')
  const rows = [
    { ...earlier, id: 'a', name: 'Bravo', venue: 'Park' },
    { ...earlier, id: 'b', name: 'Alpha', venue: 'Zoo' },
    { ...earlier, id: 'c', name: 'ALPHA', venue: 'Arena' },
    { ...earlier, id: 'd', name: 'Aardvark', date: '2028-03-01' },
    { ...event, id: 'e', date: '2027-01-01' },
  ]
  const order = () => [...main.querySelectorAll('li a')].map(link => link.getAttribute('href').slice(8))
  const action = label => main.querySelector('button[aria-label="' + label + '"]')
  const field = index => main.querySelector('#event-sort-field-' + index)
  const fields = () => [...main.querySelectorAll('[data-sort-control="field"]')].map(select => select.value)
  const activate = async control => {
    control.focus()
    control.click()
    await settle()
  }
  calls[0].resolve(response(rows))
  await settle()
  expect(order()).toEqual(['a', 'b', 'c', 'd', 'e'])
  expect(fields()).toEqual([])
  await activate(button('Add criterion'))
  expect(order()).toEqual(['e', 'a', 'b', 'c', 'd'])
  expect(action('Remove criterion 1').disabled).toBe(false)
  expect(action('Move up criterion 1').disabled).toBe(true)
  await activate(action('Remove criterion 1'))
  expect(fields()).toEqual([])
  expect(document.activeElement).toBe(button('Add criterion'))
  await chooseOrder(main, 'type-asc')
  await activate(button('Add criterion'))
  expect(document.activeElement).toBe(field(1))
  expect(fields()).toEqual(['type', 'date'])
  expect(order()).toEqual(['a', 'b', 'c', 'd', 'e'])
  await activate(button('Add criterion'))
  expect(fields()).toEqual(['type', 'date', 'name'])
  expect(order()).toEqual(['b', 'c', 'a', 'd', 'e'])
  await activate(button('Add criterion'))
  expect(fields()).toEqual(['type', 'date', 'name', 'venue'])
  expect(order()).toEqual(['c', 'b', 'a', 'd', 'e'])
  expect(button('Add criterion').disabled).toBe(true)
  expect([...field(2).options].map(option => option.value)).toEqual(['name'])
  expect(action('Move down criterion 4').disabled).toBe(true)
  await selectSort(main, 'direction', 3, 'desc')
  expect(order()).toEqual(['b', 'c', 'a', 'd', 'e'])
  await activate(action('Move up criterion 2'))
  expect(fields()).toEqual(['date', 'type', 'name', 'venue'])
  expect(document.activeElement).toBe(field(0))
  expect(order()).toEqual(['e', 'b', 'c', 'a', 'd'])
  await activate(action('Move down criterion 1'))
  expect(fields()).toEqual(['type', 'date', 'name', 'venue'])
  expect(document.activeElement).toBe(action('Move down criterion 2'))
  expect(order()).toEqual(['b', 'c', 'a', 'd', 'e'])
  await activate(action('Remove criterion 4'))
  expect(document.activeElement).toBe(field(2))
  expect(button('Add criterion').disabled).toBe(false)
  await selectSort(main, 'field', 2, 'venue')
  expect(fields()).toEqual(['type', 'date', 'venue'])
  expect(order()).toEqual(['c', 'a', 'b', 'd', 'e'])
  expect(calls).toHaveLength(1)

  await router.push('/events/c')
  await settle()
  calls.at(-1).resolve(response(rows[2]))
  await settle()
  await router.push('/events')
  await settle()
  calls.at(-1).resolve(response(rows))
  await settle()
  expect(fields()).toEqual(['type', 'date', 'venue'])
  const control = field(0)
  catalog.invalidate('events')
  await settle()
  expect(field(0)).toBe(control)
  expect(main.textContent).toContain('Refreshing events')
  calls.at(-1).resolve(response(rows.map(row => row.id === 'd' ? { ...row, date: '2027-01-01' } : row)))
  await settle()
  expect(order()).toEqual(['d', 'c', 'a', 'b', 'e'])
  await activate(button('Reset sorting'))
  expect(fields()).toEqual([])
  expect(order()).toEqual(['a', 'b', 'c', 'd', 'e'])
  expect(document.activeElement).toBe(button('Reset sorting'))
})

function eventBatch(size) {
  return Array.from({ length: size }, (_, i) => ({
    ...earlier, id: String(i), name: 'Show ' + String(i).padStart(2, '0'),
    createdAt: '2028-01-01T00:00:00.' + String(i).padStart(9, '0') + 'Z',
  }))
}

test.each([0, 20, 40, 45])('T7 %i events sort before slicing and reveal locally by keyboard button', async size => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const { main, calls, button } = await mount('/events')
  const rows = eventBatch(size)
  calls[0].resolve(response(rows))
  await settle()
  const names = () => [...main.querySelectorAll('li h2 a')].map(link => link.textContent)
  const expected = rows.map(row => row.name).reverse()
  expect(names()).toEqual(expected.slice(0, 20))
  for (let count = 20; count < size; count += 20) {
    const reveal = button('Load More')
    reveal.focus()
    expect(document.activeElement).toBe(reveal)
    reveal.click()
    await nextTick()
    expect(names()).toEqual(expected.slice(0, count + 20))
    expect(main.querySelector('.continuation')).toBeNull()
  }
  expect(main.querySelector('.pagination').textContent).toContain('Showing ' + size + ' of ' + size)
  expect(main.textContent).toContain('End of list.')
  expect(button('Load More')).toBeUndefined()
  await chooseOrder(main, 'name-asc')
  expect(names()).toEqual(rows.slice(0, 20).map(row => row.name))
  expect(calls.map(call => call.url)).toEqual(['/api/events'])
})

test('T7 stale observers, live replacement, shrinkage and repeated resets preserve local boundaries', async () => {
  const observers = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(notify) {
      this.enter = () => notify([{ isIntersecting: true }])
      observers.push(this)
    }
    observe() {}
    disconnect = vi.fn()
  })
  const { main, calls, button, catalog, router } = await mount('/events')
  const scrollTo = vi.fn()
  const original = Object.getOwnPropertyDescriptor(document, 'scrollingElement')
  Object.defineProperty(document, 'scrollingElement', { configurable: true, value: { scrollTo } })
  onTestFinished(() => {
    if (original) Object.defineProperty(document, 'scrollingElement', original)
    else delete document.scrollingElement
  })
  const count = () => main.querySelectorAll('li').length
  calls[0].resolve(response(eventBatch(45)))
  await settle()
  observers[0].enter()
  observers[0].enter()
  await settle()
  expect(count()).toBe(40)
  expect(observers[0].disconnect).toHaveBeenCalledOnce()
  catalog.invalidate('events')
  await settle()
  observers[1].enter()
  expect(main.querySelector('.pagination').textContent).toContain('Refreshing events')
  expect(count()).toBe(40)
  calls[1].resolve(response(eventBatch(46)))
  await settle()
  expect(count()).toBe(40)
  expect(main.querySelector('li h2 a').textContent).toBe('Show 45')
  expect(scrollTo).not.toHaveBeenCalled()
  const obsolete = observers.at(-1)
  catalog.setEventSort([{ field: 'name', direction: 'asc' }])
  obsolete.enter()
  await settle()
  expect(count()).toBe(20)
  expect(main.querySelector('li h2 a').textContent).toBe('Show 00')
  expect(scrollTo).toHaveBeenCalledWith(0, 0)
  for (let i = 0; i < 2; i++) {
    observers.at(-1).enter()
    await settle()
    expect(count()).toBe(40)
    button('Reset sorting').click()
    await settle()
    expect(count()).toBe(20)
    expect(main.querySelector('li h2 a').textContent).toBe('Show 45')
  }
  expect(scrollTo).toHaveBeenCalledTimes(3)
  expect(calls).toHaveLength(2)
  observers.at(-1).enter()
  await settle()
  for (const size of [7, 45]) {
    catalog.invalidate('events')
    await settle()
    calls.at(-1).resolve(response(eventBatch(size)))
    await settle()
    expect(count()).toBe(Math.min(20, size))
  }
  expect(scrollTo).toHaveBeenCalledTimes(3)
  observers.at(-1).enter()
  await settle()
  const last = observers.at(-1)
  await router.push('/about')
  await settle()
  expect(last.disconnect).toHaveBeenCalledOnce()
  await router.push('/events')
  await settle()
  calls.at(-1).resolve(response(eventBatch(45)))
  await settle()
  last.enter()
  await settle()
  expect(count()).toBe(20)
  expect(calls).toHaveLength(5)
})

const artistPage = (start, cursor, size = 20) => pageResponse(Array.from({ length: size }, (_, i) =>
  ({ id: String(start + i), name: 'Artist ' + (start + i) })), cursor)

async function twoArtistPages() {
  const view = await mount('/artists', false, true)
  view.calls[0].resolve(artistPage(0, 'old'))
  await settle()
  view.button('Load More').click()
  await settle()
  view.calls[1].resolve(artistPage(20, 'tail'))
  await settle()
  expect(view.main.querySelectorAll('li')).toHaveLength(40)
  return view
}

test('T6 two failed second pages retain 40 mounted cards until full manual recovery and fresh append', async () => {
  const callbacks = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(notify) { callbacks.push(() => notify([{ isIntersecting: true }])) }
    observe() {}
    disconnect() {}
  })
  const { main, calls, catalog, button } = await twoArtistPages()
  const scrollTo = vi.fn()
  const original = Object.getOwnPropertyDescriptor(document, 'scrollingElement')
  Object.defineProperty(document, 'scrollingElement', { configurable: true, value: { scrollTo } })
  onTestFinished(() => {
    if (original) Object.defineProperty(document, 'scrollingElement', original)
    else delete document.scrollingElement
  })
  const cards = [...main.querySelectorAll('li')]
  const retained = () => {
    expect(main.querySelectorAll('li')).toHaveLength(40)
    expect(cards.every(card => card.isConnected)).toBe(true)
    expect(button('Load More')).toBeUndefined()
    expect(main.textContent).not.toContain('End of list.')
  }
  vi.useFakeTimers()
  const advance = vi.advanceTimersByTimeAsync
  catalog.invalidate('artists')
  await advance(0)
  for (const index of [2, 4]) {
    expect(calls[index].url).toBe(calls[0].url)
    calls[index].resolve(artistPage(index, 'retry' + index))
    await advance(0)
    retained()
    callbacks[1]()
    expect(calls[index + 1].url).toContain('&cursor=retry' + index)
    calls[index + 1].reject(new Error('offline'))
    await advance(999)
    expect(calls).toHaveLength(index + 2)
    await advance(1)
  }
  await advance(3000)
  retained()
  expect(main.querySelector('[role=alert]').textContent).toContain('out of date')
  expect(calls).toHaveLength(6)
  button('Retry refresh').click()
  await advance(0)
  expect(calls[6].url).toBe(calls[0].url)
  calls[6].resolve(artistPage(1, 'start'))
  await advance(0)
  retained()
  expect(calls[7].url).toContain('&cursor=start')
  calls[7].resolve(artistPage(21, 'fresh'))
  await advance(0)
  expect(main.querySelector('li')).toBe(cards[1])
  expect(main.querySelectorAll('li')).toHaveLength(40)
  expect(main.querySelector('[role=alert]')).toBeNull()
  callbacks[1]()
  callbacks[2]()
  await advance(0)
  expect(calls).toHaveLength(9)
  expect(calls[8].url).toContain('&cursor=fresh')
  calls[8].resolve(artistPage(40, null, 6))
  await advance(0)
  expect(main.querySelectorAll('li')).toHaveLength(45)
  expect(main.textContent).toContain('End of list.')
  expect(scrollTo).not.toHaveBeenCalled()
})

test.each(['duplicate', 'cursor'])('T6 rejects a repeated %s during refresh and clamps on early end', async cause => {
  const { calls, main, catalog } = await twoArtistPages()
  vi.useFakeTimers()
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(0)
  calls[2].resolve(artistPage(5, 'middle'))
  await vi.advanceTimersByTimeAsync(0)
  calls[3].resolve(cause === 'duplicate' ? artistPage(24, 'next') : artistPage(25, 'middle'))
  await vi.advanceTimersByTimeAsync(1000)
  expect(main.querySelectorAll('li')).toHaveLength(40)
  expect(calls[4].url).toBe(calls[0].url)
  calls[4].resolve(artistPage(5, null, 7))
  await vi.advanceTimersByTimeAsync(0)
  expect(calls).toHaveLength(5)
  expect(main.querySelectorAll('li')).toHaveLength(7)
  expect(main.textContent).toContain('End of list.')
})

test.each(['sort', 'session', 'logout', 'navigation'])('T6 %s clears retained rows during replacement', async cause => {
  const { main, calls, router, catalog } = await twoArtistPages()
  catalog.invalidate('artists')
  await settle()
  calls[2].resolve(artistPage(1, 'middle'))
  await settle()
  if (cause === 'sort') {
    catalog.invalidate('artists')
    catalog.setPageOrder('artists', 'name-asc')
  } else if (cause === 'logout') await changeIdentity(null)
  else if (cause === 'navigation') await router.push('/about')
  else calls[3].resolve(response({}, 401))
  await settle()
  if (cause !== 'session') {
    expect(calls[3].signal.aborted).toBe(true)
    calls[3].resolve(artistPage(21, 'stale'))
    await settle()
  } else expect(main.textContent).toContain('verify your session')
  expect(main.querySelector('.catalog-grid')).toBeNull()
  if (cause === 'sort') {
    expect(calls[4].url).toBe('/api/artists?page=1&limit=20&sort=name-asc')
    calls[4].resolve(artistPage(50, 'a'))
    await settle()
    expect(main.querySelectorAll('li')).toHaveLength(20)
    expect(calls).toHaveLength(5)
  }
})

test('T4 detail refresh retries once, allows manual recovery and settles a remote deletion', async () => {
  const { calls, main, catalog, button } = await mount('/artists/a')
  const row = { id: 'a', name: 'Initial' }
  calls[0].resolve(response(row))
  await settle()
  vi.useFakeTimers()
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(0)
  calls[1].resolve(response(null, 503))
  await vi.advanceTimersByTimeAsync(999)
  expect(calls).toHaveLength(2)
  expect(main.textContent).toContain('Initial')
  await vi.advanceTimersByTimeAsync(1)
  expect(calls[2].signal).toBe(calls[1].signal)
  calls[2].reject(new Error('offline'))
  await vi.advanceTimersByTimeAsync(3000)
  expect(calls).toHaveLength(3)
  button('Retry').click()
  await vi.advanceTimersByTimeAsync(0)
  calls[3].resolve(response({ ...row, name: 'Recovered' }))
  await vi.advanceTimersByTimeAsync(0)
  expect(main.textContent).toContain('Recovered')
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(0)
  calls[4].resolve(response(null, 404))
  await vi.advanceTimersByTimeAsync(2000)
  expect(calls).toHaveLength(5)
  expect(main.textContent).toContain('Record not found')
  expect(main.querySelector('a[href="/artists"]')).toBeTruthy()
  expect(main.querySelector('dl')).toBeNull()
})

test.each(['navigation', 'logout', 'newer revision'])('T4 %s cancels a delayed page retry', async cause => {
  const { calls, router, catalog } = await mount('/artists', false, true)
  vi.useFakeTimers()
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(0)
  expect(calls[0].signal.aborted).toBe(true)
  calls[1].resolve(response(null, 503))
  await vi.advanceTimersByTimeAsync(500)
  if (cause === 'navigation') await router.push('/about')
  else if (cause === 'logout') await changeIdentity(null)
  else catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(2000)
  expect(calls[1].signal.aborted).toBe(true)
  expect(calls).toHaveLength(cause === 'newer revision' ? 3 : 2)
})

async function openDelete(resource = 'artists', row = artist) {
  const view = await mount('/' + resource + '/' + encodeURIComponent(id), true)
  view.calls[0].resolve(response(row))
  await settle()
  view.button('Delete').click()
  await nextTick()
  return view
}

test.each([['artists', artist], ['events', event], ['tickets', ticket]])(
  '%s delete identifies the target, supports cancel and sends only one confirmed request', async (resource, row) => {
    const { button, calls, main, router } = await openDelete(resource, row)
    const dialog = main.querySelector('dialog[open]')
    expect(dialog.textContent).toContain(row.name || id)
    expect(dialog.getAttribute('aria-labelledby')).toBe(dialog.querySelector('h2').id)
    expect(dialog.textContent).toContain('This cannot be undone.')
    expect(document.activeElement).toBe(button('Cancel'))
    button('Cancel').click()
    await settle()
    expect(document.activeElement).toBe(button('Delete'))
    expect(calls).toHaveLength(1)
    button('Delete').click()
    await nextTick()
    const confirm = button('Confirm delete')
    confirm.click()
    confirm.click()
    await settle()
    expect(calls).toHaveLength(2)
    expect(calls[1]).toMatchObject({ method: 'DELETE', url: calls[0].url, body: undefined })
    expect(main.textContent).toContain('Deleting')
    expect(main.querySelector('[aria-busy=true]')).toBeTruthy()
    expect(button('Confirm delete').disabled).toBe(true)
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(dialog.open).toBe(true)
    expect(document.activeElement).toBe(dialog.querySelector('[role=status]'))
    expect(main.querySelector('a[href$="/edit"]')).toBeNull()
    calls[1].resolve({ status: 204, ok: true })
    await settle()
    expect(router.currentRoute.value.path).toBe('/' + resource)
    expect(calls.at(-1).url).toBe('/api/' + resource + (resource === 'events' ? '' : '?page=1&limit=20'))
    calls.at(-1).resolve(response([]))
    await settle()
    expect(main.textContent).toContain('deleted')
    expect(main.querySelectorAll('.notice')).toHaveLength(1)
    button('Dismiss').click()
    await nextTick()
    expect(main.querySelector('.notice')).toBeNull()
    expect(main.querySelector('dl')).toBeNull()
  })

test('native cancel restores focus and role loss closes an open dialog without a write', async () => {
  const { main, auth, button, calls } = await openDelete()
  const dialog = main.querySelector('dialog')
  dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(button('Delete'))
  button('Delete').click()
  auth.admin = false
  await settle()
  expect(dialog.open).toBe(false)
  expect(document.activeElement).toBe(main.querySelector('.feedback'))
  expect(calls.map(call => call.method ?? 'GET')).toEqual(['GET', 'GET'])
})

test.each([
  ['artists', artist, 409, 'An event'], ['events', event, 409, 'A ticket'],
  ['artists', artist, 401, 'session'], ['artists', artist, 403, 'Administrator'],
  ['tickets', ticket, 500, 'retrying'], ['tickets', ticket, 0, 'retrying']
])('failed %s deletion (%i response) keeps the detail', async (resource, row, status, message) => {
  const { button, calls, main } = await openDelete(resource, row)
  button('Confirm delete').click()
  await settle()
  if (status) calls[1].resolve(response(null, status))
  else calls[1].reject(new Error('private'))
  await settle()
  expect(main.querySelector('[role=alert]').textContent).toContain(message)
  expect(document.activeElement).toBe(main.querySelector('dialog[open] [role=alert]'))
  if (status === 500 || !status) expect(main.querySelector('.deletion a[href="/tickets"]')).toBeTruthy()
  expect(main.querySelector('dd').textContent).toBe(id)
  expect(main.textContent).not.toContain('deleted')
  expect(calls).toHaveLength(2)
})

test('T4 a deletion in progress keeps its feedback when the refreshed detail is already gone', async () => {
  const { button, calls, main, catalog } = await openDelete()
  button('Confirm delete').click()
  await settle()
  catalog.invalidate('artists')
  await settle()
  calls[2].resolve(response(null, 404))
  await settle()
  expect(main.textContent).toContain('Deleting')
  expect(document.activeElement).toBe(main.querySelector('.read-state [role=status]'))
  calls[1].resolve({ status: 204, ok: true })
  await settle()
  expect(main.textContent).toContain('Artist deleted')
})

test.each([404, 503])('404 deletion offers a list link even when reread returns %i', async status => {
  const { button, calls, main } = await openDelete()
  button('Confirm delete').click()
  await settle()
  calls[1].resolve(response(null, 404))
  await settle()
  expect(main.querySelector('a[href="/artists"]')).toBeTruthy()
  calls[2].resolve(response(null, status))
  await settle()
  expect(main.textContent).toContain('Record not found')
  expect(main.querySelector('a').getAttribute('href')).toBe('/artists')
})

test('same-account claim refresh during deletion preserves navigation after 204', async () => {
  const { auth, button, calls, main, router } = await openDelete()
  button('Confirm delete').click()
  await settle()
  auth.admin = false
  auth.rolePending = true
  await nextTick()
  expect(main.querySelector('button')).toBeNull()
  auth.admin = true
  auth.rolePending = false
  await nextTick()
  calls[1].resolve({ status: 204, ok: true })
  await settle()
  expect(router.currentRoute.value.path).toBe('/artists')
})

test('late delete cannot label or redirect a different detail', async () => {
  const { button, calls, router, main } = await openDelete()
  button('Confirm delete').click()
  await settle()
  await router.push('/artists/other')
  await settle()
  const other = { id: 'other', name: 'Other artist' }
  calls[2].resolve(response(other))
  await settle()
  expect(main.querySelector('dd').textContent).toBe('other')
  expect(main.textContent).not.toContain('Deleting')
  expect(button('Delete')).toBeUndefined()
  expect(calls.filter(call => call.method === 'DELETE')).toHaveLength(1)
  calls[1].resolve({ status: 204, ok: true })
  await settle()
  expect(calls.at(-1).url).toBe('/api/artists/other')
  calls.at(-1).resolve(response(other))
  await settle()
  expect(button('Delete')).toBeTruthy()
  expect(router.currentRoute.value.path).toBe('/artists/other')
  expect(main.querySelector('dd').textContent).toBe('other')
  expect(main.textContent).not.toContain('deleted')
})

test.each([
  ['artists', artist, artist.name, [id, artist.name]],
  ['events', event, event.name, [id, event.name, event.type, event.date, event.venue]],
  ['tickets', ticket, ticket.event.name, [id, ticket.eventId, '0']],
])('direct list and encoded detail for %s', async (resource, row, label, fields) => {
  const path = '/' + resource
  const { calls, main } = await mount(path)
  expect(main.textContent).toContain('Loading…')
  expect(calls[0].url).toBe('/api' + path + (resource === 'events' ? '' : '?page=1&limit=20'))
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
  expect(detail.main.querySelectorAll('h1')).toHaveLength(1)
  expect(detail.main.querySelector('h1').textContent).toBe(resource === 'tickets' ? row.event.name : row.name)
  expect(detail.main.querySelector('a.back').getAttribute('href')).toBe(path)
  expect(detail.main.querySelector('a[href$="/edit"]')).toBeNull()
  expect(detail.main.querySelector('button')).toBeNull()
  expect(detail.calls).toHaveLength(1)
  if (resource === 'events') {
    const artists = [...detail.main.querySelectorAll('.lineup a')]
    expect(artists.map(a => a.textContent)).toEqual(row.artistIds)
    expect(artists.map(a => a.getAttribute('href'))).toEqual(row.artistIds.map(id => '/artists/' + encodeURIComponent(id)))
    expect(detail.main.querySelector('time').dateTime).toBe(row.date)
  }
  if (resource === 'tickets') {
    expect(detail.main.querySelector('.stub a').getAttribute('href')).toBe('/events/' + row.eventId)
    expect(detail.main.querySelector('.venue').textContent).toBe(row.event.venue)
    expect(detail.main.querySelector('time').dateTime).toBe(row.event.date)
    expect(detail.main.querySelector('.type').textContent.trim()).toBe(row.event.type)
  } else {
    expect(detail.main.querySelector('.artwork.detail.' + resource.slice(0, -1))).toBeTruthy()
  }
  expect(detail.main.querySelector('strong')).toBeNull()
})

test.each([['artists', artist], ['events', event], ['tickets', ticket]])(
  'T4 %s detail keeps a return link while loading and after remote removal', async (resource, row) => {
    const path = '/' + resource + '/' + encodeURIComponent(row.id)
    const { main, calls, catalog } = await mount(path, true)
    const back = main.querySelector('.back')
    expect(back.getAttribute('href')).toBe('/' + resource)
    expect(main.querySelectorAll('h1')).toHaveLength(1)
    calls[0].resolve(response(row))
    await settle()
    expect(main.querySelector('a[href$="/edit"]').getAttribute('href')).toBe(path + '/edit')
    expect(main.querySelector('.deletion button')).toBeTruthy()
    catalog.invalidate(resource)
    await settle()
    calls[1].resolve(response(null, 404))
    await settle()
    expect(main.querySelector('.back')).toBe(back)
    expect(main.querySelector('[role=status]').textContent).toBe('Record not found.')
    expect(main.querySelectorAll('h1')).toHaveLength(1)
    expect(main.querySelector('.deletion, a[href$="/edit"], dl')).toBeNull()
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

test('role loss clears a destination notice even when the list stays mounted', async () => {
  const { auth, calls, button, main } = await openDelete()
  button('Confirm delete').click()
  await settle()
  calls[1].resolve({ status: 204, ok: true })
  await settle()
  expect(main.querySelector('.notice')).toBeTruthy()
  auth.rolePending = true
  auth.admin = false
  await settle()
  expect(main.querySelector('.notice')).toBeNull()
  auth.rolePending = false
  await settle()
  auth.admin = true
  await settle()
  expect(main.querySelector('.notice')).toBeNull()
})
