import { createApp, nextTick } from 'vue'
import { createPinia, disposePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { expect, onTestFinished, test, vi } from 'vitest'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { useAuthStore } from '../src/stores/auth.js'
import { submission } from '../src/catalogForm.js'

const artists = Array.from({ length: 100 }, (_, i) => ({
  id: 'artist-' + i, name: i < 2 ? 'Twins' : 'Artist ' + i
}))
const concert = {
  id: 'seed', name: ' Original ', venue: ' Hall ', type: 'concert',
  date: '2028-02-29', artistIds: ['artist-2']
}

async function mount({ record, lookup = vi.fn(async () => Response.json(artists)) } = {}) {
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
    return Response.json(record, { status: options.method === 'POST' ? 201 : 200 })
  })
  vi.stubGlobal('fetch', async (url, options) => {
    if (options.method) return writes(url, options)
    if (url === '/api/artists') return lookup()
    return Response.json(record)
  })
  await router.push(record ? '/events/' + record.id + '/edit' : '/events/actions/new')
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
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'))
    await nextTick()
  }
  const button = text => [...host.querySelectorAll('main button')].find(item => item.textContent === text)
  return { find, set, writes, button, router, host }
}

test('create a festival with four distinct artists through searchable choices', async () => {
  const { find, set, button, writes, router } = await mount()
  await vi.waitFor(() => expect(find('#relationship')?.options.length).toBe(101))
  const choices = find('#relationship').options
  expect(choices[1].text).not.toBe(choices[2].text)
  expect(find('#event-date').type).toBe('date')
  expect(find('#venue').required).toBe(true)
  expect(find('#event-type').value).toBe('concert')
  expect(button('Save').disabled).toBe(true)
  await set('#catalog-name', 'Live')
  await set('#venue', 'Field')
  await set('#event-date', '2028-02-29')
  await set('#relationship-search', 'ARTIST 99')
  expect(find('#relationship').options.length).toBe(2)
  await set('#relationship', 'artist-99')
  expect(button('Save').disabled).toBe(false)
  await set('#relationship-search', 'nothing')
  expect(find('#relationship').value).toBe('artist-99')
  expect(find('form').textContent).toContain('No matching')
  await set('#event-type', 'festival')
  expect(find('li').textContent).toContain('Artist 99')
  expect(button('Save').disabled).toBe(true)
  for (const id of ['artist-0', 'artist-1', 'artist-2']) {
    await set('#relationship', id)
    button('Add artist').click()
    await nextTick()
    expect(find('option[value="' + id + '"]')).toBeNull()
  }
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
  expect(button('Save').disabled).toBe(true)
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
  expect(button('Save').disabled).toBe(true)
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
