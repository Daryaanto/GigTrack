import { createApp, nextTick } from 'vue'
import { createPinia, disposePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { expect, onTestFinished, test, vi } from 'vitest'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'
import { submission } from '../src/catalogForm.js'

vi.mock('../src/firebase-catalog.js', () => ({
  subscribeCatalog(receive) {
    receive({ artists: 0, events: 0, tickets: 0 })
    return () => {}
  }
}))

const artists = Array.from({ length: 100 }, (_, i) => ({
  id: 'artist-' + i, name: i < 2 ? 'Twins' : 'Artist ' + i
}))
const concert = {
  id: 'seed', name: ' Original ', venue: ' Hall ', type: 'concert',
  date: '2028-02-29', artistIds: ['artist-2']
}

const events = Array.from({ length: 300 }, (_, i) => ({
  ...concert, id: 'event-' + i, name: 'Live', venue: 'Stage ' + i
}))
function summary(eventId) {
  const { name, venue, type, date } = events.find(event => event.id === eventId)
  return { name, venue, type, date }
}
const ticket = { id: 'seed-ticket', eventId: 'event-2', price: 18.75, event: summary('event-2') }

async function mount({ record, resource = 'events', lookup } = {}) {
  const tickets = resource === 'tickets'
  lookup ??= vi.fn(async () => Response.json(tickets ? events : artists))
  const pinia = createPinia()
  const auth = useAuthStore(pinia)
  auth.initialize = async () => {}
  auth.token = async () => 'test'
  auth.user = { uid: 'operator' }
  auth.admin = auth.ready = true
  const router = createAppRouter(pinia, createMemoryHistory())
  const host = document.createElement('div')
  document.body.append(host)
  const find = selector => host.querySelector('main ' + selector)
  const writes = vi.fn(async (url, options) => {
    record = { id: 'generated', ...record, ...JSON.parse(options.body) }
    if (tickets) record.event = summary(record.eventId)
    return Response.json(record, { status: options.method === 'POST' ? 201 : 200 })
  })
  const reads = []
  vi.stubGlobal('fetch', async (url, options) => {
    if (options.method) return writes(url, options)
    reads.push(url)
    if (url === (tickets ? '/api/events' : '/api/artists')) return lookup()
    return Response.json(record)
  })
  await router.push('/' + resource + (record ? '/' + record.id + '/edit' : '/actions/new'))
  const app = createApp(App).use(pinia).use(router)
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    host.remove()
    disposePinia(pinia)
    vi.unstubAllGlobals()
  })
  await vi.waitFor(() => expect(find('form')).toBeTruthy())
  async function set(selector, value) {
    const field = find(selector)
    field.value = value
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    await nextTick()
  }
  const button = text => [...host.querySelectorAll('main button')].find(item => item.textContent === text)
  return { find, set, writes, button, router, host, reads, catalog: useCatalogStore(pinia) }
}

test('T7 dirty ticket editor refreshes only event choices and retains its draft and selection', async () => {
  const lookup = vi.fn(async () => Response.json([events[2]]))
  const { catalog, find, set, reads, writes } = await mount({ resource: 'tickets', record: ticket, lookup })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe(ticket.eventId))
  expect(reads.slice().sort()).toEqual(['/api/events', '/api/tickets/seed-ticket'])
  await set('#ticket-price', '45.67')
  lookup.mockResolvedValueOnce(Response.json([{ ...events[2], venue: 'Updated venue' }]))
  catalog.invalidate('events')
  await vi.waitFor(() => expect(find('#relationship').textContent).toContain('Updated venue'))
  expect(reads.slice(2)).toEqual(['/api/events'])
  expect(find('#ticket-price').value).toBe('45.67')
  expect(find('#relationship').value).toBe(ticket.eventId)
  expect(writes).not.toHaveBeenCalled()
})

test('T4 refresh keeps search, updates pristine edits and exposes unavailable artists even when empty', async () => {
  const record = { ...concert }
  const lookup = vi.fn(async () => Response.json(artists.slice(0, 4)))
  const { catalog, find, set, button, writes } = await mount({ record, lookup })
  await vi.waitFor(() => expect(find('#relationship-search')).toBeTruthy())
  await set('#relationship-search', 'Artist 3')
  const search = find('#relationship-search')
  record.name = 'Renamed'
  record.type = 'festival'
  record.artistIds = ['artist-2', 'artist-1']
  catalog.invalidate('events')
  await vi.waitFor(() => expect(find('#catalog-name').value).toBe('Renamed'))
  expect(find('#relationship-search')).toBe(search)
  expect(search.value).toBe('Artist 3')
  expect(lookup).toHaveBeenCalledOnce()
  await set('#catalog-name', 'Draft')
  for (const rows of [[artists[3]], []]) {
    lookup.mockResolvedValueOnce(Response.json(rows))
    catalog.invalidate('artists')
    await vi.waitFor(() => expect(find('li').textContent).toContain('Unavailable artist'))
    await vi.waitFor(() => expect(find('#relationship').options.length).toBe(rows.length + 1))
    expect(find('#catalog-name').value).toBe('Draft')
    expect(search.value).toBe('Artist 3')
    button('Save').click()
    await nextTick()
    expect(writes).not.toHaveBeenCalled()
  }
  expect(find('form').textContent).toContain('No artists available')
  button('Remove').click()
  await nextTick()
  button('Remove').click()
  await nextTick()
  expect(find('li')).toBeNull()
  button('Retry').click()
  await vi.waitFor(() => expect(find('#relationship').options.length).toBe(2))
  await set('#relationship', 'artist-3')
  button('Add artist').click()
  await nextTick()
  expect(find('li').textContent).toContain('Artist 3')
})

test('T4 an incomplete native input protects the baseline and a deleted last event stays visible', async () => {
  const record = { ...ticket }
  const lookup = vi.fn(async () => Response.json([events[2]]))
  const { catalog, find, set, button, writes } = await mount({ resource: 'tickets', record, lookup })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe(ticket.eventId))
  const price = find('#ticket-price')
  Object.defineProperty(price, 'validity', { configurable: true, value: { badInput: true } })
  await set('#ticket-price', String(ticket.price))
  record.price = 99
  catalog.invalidate('tickets')
  await nextTick()
  await vi.waitFor(() => expect(find('fieldset').disabled).toBe(false))
  expect(price.value).toBe(String(ticket.price))
  lookup.mockResolvedValueOnce(Response.json([]))
  catalog.invalidate('events')
  await vi.waitFor(() => expect(find('form').textContent).toContain('Unavailable event'))
  expect(find('#relationship').value).toBe(ticket.eventId)
  expect(button('Save').disabled).toBe(true)
  expect(writes).not.toHaveBeenCalled()
})

test('create a ticket by venue search and send a numeric price once', async () => {
  const { find, set, button, writes, router } = await mount({ resource: 'tickets' })
  await vi.waitFor(() => expect(find('#relationship')?.options.length).toBe(301))
  expect(find('#relationship').labels[0].textContent).toBe('Event')
  expect(find('#catalog-name')).toBeNull()
  expect(find('#ticket-price').type).toBe('number')
  expect(find('#ticket-price').required).toBe(true)
  expect(find('#ticket-price').step).toBe('any')
  expect(find('[aria-invalid=true]')).toBeNull()
  await set('#relationship-search', 'STAGE 299')
  const choices = find('#relationship').options
  expect(choices.length).toBe(2)
  expect(choices[1].text).toBe('Live · 2028-02-29 · Stage 299')
  await set('#relationship', 'event-299')
  expect(find('.selection strong').textContent).toBe(choices[1].text)
  expect(find('#ticket-price').getAttribute('aria-describedby')).toBe(find('#price-hint').id)
  await set('#ticket-price', '0')
  button('Save').click()
  await nextTick()
  expect(find('[role=alert]').textContent).toContain('greater than zero')
  expect(writes).not.toHaveBeenCalled()
  await set('#ticket-price', '17.345')
  button('Save').click()
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('17.345'))
  expect(router.currentRoute.value.path).toBe('/tickets/generated')
  expect(writes).toHaveBeenCalledOnce()
  expect(writes).toHaveBeenCalledWith('/api/tickets', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ eventId: 'event-299', price: 17.345 })
  }))
})

test.each([
  ['#ticket-price', '22.80', { price: 22.8 }],
  ['#relationship', 'event-4', { eventId: 'event-4' }]
])('edit seeded ticket with only %s changed', async (selector, value, patch) => {
  const { find, set, button, writes } = await mount({ record: ticket, resource: 'tickets' })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe(ticket.eventId))
  expect(find('#ticket-price').value).toBe('18.75')
  await set(selector, value)
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')).toBeTruthy())
  expect(writes).toHaveBeenCalledWith('/api/tickets/seed-ticket', expect.objectContaining({
    method: 'PATCH', body: JSON.stringify(patch)
  }))
  expect(find('dl').textContent).toContain(String(patch.price ?? ticket.price))
  expect(find('dl').textContent).toContain(patch.eventId ?? ticket.eventId)
})

test('ticket lookup failure and empty results allow retry and cancellation', async () => {
  const pending = Promise.withResolvers()
  const lookup = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json(events.slice(0, 3)))
  const { find, button, router, writes } = await mount({ resource: 'tickets', lookup })
  expect(find('form').textContent).toContain('Loading events')
  pending.resolve(new Response(null, { status: 503 }))
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toContain('Could not load events'))
  button('Retry').click()
  await vi.waitFor(() => expect(find('form').textContent).toContain('No events available'))
  expect(button('Save').disabled).toBe(true)
  button('Retry').click()
  await vi.waitFor(() => expect(find('#relationship')).toBeTruthy())
  button('Cancel').click()
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/tickets'))
  expect(writes).not.toHaveBeenCalled()
})

test('ticket keeps edited price on 400 and requires a replacement for a vanished event', async () => {
  const lookup = vi.fn().mockResolvedValueOnce(Response.json(events.slice(0, 3)))
    .mockResolvedValueOnce(Response.json(events.slice(0, 2)))
  const { find, set, button, writes } = await mount({ resource: 'tickets', record: ticket, lookup })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe(ticket.eventId))
  writes.mockResolvedValueOnce(new Response(null, { status: 400 }))
  await set('#ticket-price', '31.5')
  button('Save').click()
  await vi.waitFor(() => expect(find('form').textContent).toContain('Unavailable event'))
  expect(find('#ticket-price').value).toBe('31.5')
  expect(find('#relationship').getAttribute('aria-describedby')).toBe('relationship-error')
  await set('#relationship', 'event-1')
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('31.5'))
  expect(find('dl').textContent).toContain('event-1')
})

test.each([
  ['', 'Enter a price'], [' ', 'Enter a price'], [-1, 'greater than zero'], [0, 'greater than zero'],
  ['Infinity', 'finite number'], [NaN, 'finite number'], ['1e500', 'finite number']
])('reject ticket price %s', (price, message) => {
  expect(submission('tickets', { ...ticket, price }, null, { kind: 'list', rows: events }).error)
    .toContain(message)
})

test('create a festival with four distinct artists through searchable choices', async () => {
  const { find, set, button, writes, router } = await mount()
  await vi.waitFor(() => expect(find('#relationship')?.options.length).toBe(101))
  const choices = find('#relationship').options
  expect(choices[1].text).not.toBe(choices[2].text)
  expect(find('#event-date').type).toBe('date')
  expect(find('#venue').required).toBe(true)
  expect(find('#event-type').value).toBe('concert')
  expect(find('[aria-invalid=true]')).toBeNull()
  await set('#catalog-name', 'Live')
  await set('#venue', 'Field')
  await set('#event-date', '2028-02-29')
  await set('#relationship-search', 'ARTIST 99')
  expect(find('#relationship').options.length).toBe(2)
  await set('#relationship', 'artist-99')
  expect(button('Save').disabled).toBe(false)
  await set('#relationship-search', 'nothing')
  expect(find('#relationship').value).toBe('artist-99')
  expect(find('.selection strong').textContent).toBe('Artist 99')
  expect(find('form').textContent).toContain('No matching')
  await set('#event-type', 'festival')
  expect(find('li').textContent).toContain('Artist 99')
  expect(find('#relationship').getAttribute('aria-describedby')).toBe('relationship-error')
  for (const id of ['artist-0', 'artist-1', 'artist-2']) {
    await set('#relationship', id)
    const label = find('#relationship').selectedOptions[0].text
    expect(find('.selection strong').textContent).toBe(label)
    button('Add artist').click()
    await nextTick()
    expect(find('.selection')).toBeNull()
    expect(find('li:last-child strong').textContent).toBe(label)
    expect(find('option[value="' + id + '"]')).toBeNull()
  }
  expect(find('form').textContent).toContain('4 artists in lineup')
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')).toBeTruthy())
  expect(router.currentRoute.value.path).toBe('/events/generated')
  expect(writes.mock.calls[0][0]).toBe('/api/events')
  expect(writes.mock.calls[0][1].method).toBe('POST')
  expect(JSON.parse(writes.mock.calls[0][1].body)).toEqual({
    name: 'Live', venue: 'Field', type: 'festival', date: '2028-02-29',
    artistIds: ['artist-99', 'artist-0', 'artist-1', 'artist-2']
  })
})

test('festival edit requires explicit concert reselection and preserves untouched whitespace', async () => {
  const record = { ...concert, type: 'festival', artistIds: ['artist-0', 'artist-2'] }
  const { find, set, button, writes } = await mount({ record })
  await vi.waitFor(() => expect(find('ul')?.children.length).toBe(2))
  expect(find('#catalog-name').value).toBe(record.name)
  expect(find('#venue').value).toBe(record.venue)
  expect(find('#event-date').value).toBe(record.date)
  expect(find('#event-type').value).toBe('festival')
  await set('#event-type', 'concert')
  expect(find('form').textContent).toContain('lineup cleared')
  expect(find('#relationship').getAttribute('aria-describedby')).toBe('relationship-error')
  await set('#relationship', 'artist-9')
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('concert'))
  expect(writes).toHaveBeenCalledWith('/api/events/seed', expect.objectContaining({
    method: 'PATCH', body: JSON.stringify({ type: 'concert', artistIds: ['artist-9'] })
  }))
})

test('loading, failed and empty artist choices block saves and support retry and cancel', async () => {
  const pending = Promise.withResolvers()
  const lookup = vi.fn().mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json(artists))
  const { find, button, writes, router } = await mount({ lookup })
  expect(find('form').textContent).toContain('Loading artists')
  expect(button('Save').disabled).toBe(true)
  pending.reject(new Error('private'))
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toContain('Could not load'))
  button('Retry').click()
  await vi.waitFor(() => expect(find('form').textContent).toContain('No artists available'))
  expect(button('Save').disabled).toBe(true)
  button('Retry').click()
  await vi.waitFor(() => expect(find('#relationship')).toBeTruthy())
  button('Cancel').click()
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/events'))
  expect(writes).not.toHaveBeenCalled()
})

test('failed refresh after rejection permits retry, replacement and resubmission', async () => {
  const lookup = vi.fn().mockResolvedValueOnce(Response.json(events.slice(0, 3)))
    .mockRejectedValueOnce(new Error('private'))
    .mockResolvedValueOnce(Response.json(events.slice(0, 1)))
    .mockResolvedValueOnce(Response.json(events.slice(0, 2)))
  const { find, set, button, writes } = await mount({ resource: 'tickets', record: ticket, lookup })
  await vi.waitFor(() => expect(find('#relationship')).toBeTruthy())
  writes.mockResolvedValueOnce(new Response('private', { status: 400 }))
  await set('#ticket-price', '29')
  button('Save').click()
  await vi.waitFor(() => expect(find('form').textContent).toContain('Could not load events'))
  expect(find('#relationship-error')).toBeNull()
  button('Retry').click()
  await vi.waitFor(() => expect(find('#relationship-error')?.textContent).toMatch(/available event/))
  button('Retry').click()
  await vi.waitFor(() => expect(find('option[value="event-1"]')).toBeTruthy())
  expect(find('#ticket-price').value).toBe('29')
  await set('#relationship', 'event-1')
  expect(find('[role=alert]')).toBeNull()
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('29'))
  expect(writes).toHaveBeenCalledTimes(2)
})

test('400 refreshes vanished artists and preserves other edits until replacement', async () => {
  const lookup = vi.fn().mockResolvedValueOnce(Response.json(artists))
    .mockResolvedValueOnce(Response.json(artists.slice(3)))
  const { find, set, button, writes } = await mount({ record: concert, lookup })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe('artist-2'))
  writes.mockResolvedValueOnce(new Response(null, { status: 400 }))
  await set('#venue', 'New venue')
  button('Save').click()
  await vi.waitFor(() => expect(find('form').textContent).toContain('Unavailable artist'))
  expect(find('#venue').value).toBe('New venue')
  expect(find('#relationship').getAttribute('aria-describedby')).toBe('relationship-error')
  await set('#relationship', 'artist-7')
  button('Save').click()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('New venue'))
  expect(writes).toHaveBeenCalledTimes(2)
})

test.each([{ venue: '  ' }, { date: '2027-02-29' }, { type: 'festival' }, { type: 'other' },
  { artistIds: ['artist-1', 'artist-2'] }, { type: 'festival', artistIds: ['artist-1', 'artist-1'] }])(
  'blocks invalid event %j before submission', changes => {
    const result = submission('events', { ...concert, ...changes }, null, { kind: 'list', rows: artists })
    expect(result.error).toBeTruthy()
  })

test('invalid Save links all event errors, focuses the first and preserves corrections', async () => {
  const { find, button, set, writes } = await mount()
  await vi.waitFor(() => expect(find('#relationship')).toBeTruthy())
  await set('#relationship-search', 'Artist')
  expect(find('.field-error')).toBeNull()
  button('Save').click()
  await nextTick()
  await nextTick()
  expect(document.activeElement).toBe(find('#catalog-name'))
  expect(find('[role=alert]')).toBeTruthy()
  for (const id of ['catalog-name', 'venue', 'event-date', 'relationship']) {
    const field = find('#' + id)
    expect(field.labels.length).toBe(1)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(find('#' + field.getAttribute('aria-describedby')).textContent).toBeTruthy()
  }
  find('#venue').focus()
  await set('#venue', 'Hall')
  expect(document.activeElement).toBe(find('#venue'))
  expect(find('#venue').hasAttribute('aria-describedby')).toBe(false)
  expect(find('#venue').getAttribute('aria-invalid')).toBe('false')
  expect(find('#date-error')).toBeTruthy()
  expect(writes).not.toHaveBeenCalled()
})

test('incomplete numeric input cannot submit the previous price', async () => {
  const { find, set, button, writes } = await mount({ resource: 'tickets', record: ticket })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe(ticket.eventId))
  const price = find('#ticket-price')
  Object.defineProperty(price, 'validity', { configurable: true, value: { badInput: true } })
  await set('#ticket-price', '45')
  button('Save').click()
  await nextTick()
  expect(find('#price-error').textContent).toMatch(/complete number/)
  expect(price.getAttribute('aria-describedby')).toBe('price-error')
  expect(writes).not.toHaveBeenCalled()
  delete price.validity
  await set('#ticket-price', '45.5')
  expect(find('#price-error')).toBeNull()
  expect(price.value).toBe('45.5')
  button('Save').click()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
  expect(JSON.parse(writes.mock.calls[0][1].body)).toEqual({ price: 45.5 })
})

test('a corrected native date replaces the previous edit value in the PATCH', async () => {
  const { find, set, button, writes } = await mount({ record: concert })
  await vi.waitFor(() => expect(find('#relationship')?.value).toBe('artist-2'))
  const date = find('#event-date')
  Object.defineProperty(date, 'validity', { configurable: true, value: { badInput: true } })
  await set('#event-date', '')
  button('Save').click()
  await nextTick()
  expect(find('#date-error').textContent).toMatch(/complete calendar date/)
  expect(writes).not.toHaveBeenCalled()
  delete date.validity
  await set('#event-date', '2024-02-29')
  expect(date.value).toBe('2024-02-29')
  expect(find('#date-error')).toBeNull()
  button('Save').click()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
  expect(JSON.parse(writes.mock.calls[0][1].body)).toEqual({ date: '2024-02-29' })
})
