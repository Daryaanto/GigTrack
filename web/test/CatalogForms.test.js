import { createApp, nextTick } from 'vue'
import { createPinia, disposePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { expect, onTestFinished, test, vi } from 'vitest'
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

async function mount(path, admin = true) {
  const pinia = createPinia()
  const auth = useAuthStore(pinia)
  auth.initialize = async () => {}
  auth.token = async () => 'test'
  auth.user = { uid: 'test' }
  auth.ready = true
  auth.admin = admin
  const router = createAppRouter(pinia, createMemoryHistory())
  const host = document.createElement('div')
  document.body.append(host)
  const find = selector => host.querySelector('main ' + selector)
  let artist = { id: 'seed', name: ' Original ' }
  const writes = vi.fn(async (url, options) => {
    artist = { ...artist, ...JSON.parse(options.body) }
    return Response.json(artist, { status: options.method === 'POST' ? 201 : 200 })
  })
  const request = vi.fn(async (url, options) => {
    if (options.method) return writes(url, options)
    if (url.startsWith('/api/artists?')) {
      return Response.json({ items: [artist], pagination: { hasMore: false, nextCursor: null } })
    }
    if (url.endsWith('/missing')) return new Response(null, { status: 404 })
    if (url.endsWith('/another')) return Response.json({ ...artist, id: 'another' })
    return Response.json(url.endsWith('/artists') ? [artist] : artist)
  })
  vi.stubGlobal('fetch', request)
  await router.push(path)
  const app = createApp(App).use(pinia).use(router)
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    host.remove()
    disposePinia(pinia)
    vi.unstubAllGlobals()
  })
  function fill(value) {
    const input = find('input')
    input.value = value
    input.dispatchEvent(new Event('input'))
  }
  function submit() {
    find('form').dispatchEvent(new Event('submit', { cancelable: true }))
  }
  return { router, find, fill, submit, writes, request, auth, catalog: useCatalogStore(pinia) }
}

test('Add opens a blank labeled form and POST shows the saved detail and refreshed list', async () => {
  const { router, find, fill, submit, writes } = await mount('/artists')
  find('a[href="/artists/actions/new"]').click()
  await vi.waitFor(() => expect(find('form')).toBeTruthy())
  expect(find('h1').textContent).toBe('Add Artist')
  expect(find('form').getAttribute('aria-labelledby')).toBe(find('h1').id)
  expect(find('legend').textContent).toBe('Artist details')
  expect(find('input').required).toBe(true)
  expect(find('input').labels[0].textContent).toBe('Name')
  expect(find('input').type).toBe('text')
  expect(find('input').value).toBe('')
  expect(find('form').checkValidity()).toBe(false)
  fill('   ')
  submit()
  await nextTick()
  expect(find('[role=alert]').textContent).toMatch(/name/)
  expect(find('input').getAttribute('aria-describedby')).toBe(find('#name-error').id)
  expect(writes).not.toHaveBeenCalled()
  fill('New artist')
  submit()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('New artist'))
  expect(router.currentRoute.value.path).toBe('/artists/seed')
  expect(find('[role=status]').textContent).toContain('created')
  expect(writes).toHaveBeenCalledWith('/api/artists', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ name: 'New artist' })
  }))
  await router.push('/artists')
  await vi.waitFor(() => expect(find('ul')?.textContent).toContain('New artist'))
  expect(find('.notice')).toBeNull()
  expect(find('.pagination [role=status]').textContent).toContain('1 artist loaded')
})

test('editing preloads a seeded artist and sends only a changed name', async () => {
  const { find, fill, submit, writes } = await mount('/artists/seed')
  await vi.waitFor(() => expect(find('dl')).toBeTruthy())
  find('a[href="/artists/seed/edit"]').click()
  await vi.waitFor(() => expect(find('input')?.value).toBe(' Original '))
  expect(find('h1').textContent).toBe('Edit Artist')
  submit()
  await nextTick()
  expect(find('[role=alert]').textContent).toContain('No changes')
  expect(writes).not.toHaveBeenCalled()
  fill('Updated')
  submit()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('Updated'))
  expect(writes).toHaveBeenCalledWith('/api/artists/seed', expect.objectContaining({
    method: 'PATCH', body: JSON.stringify({ name: 'Updated' })
  }))
})

test.each([['/artists/actions/new', '/artists'], ['/artists/seed/edit', '/artists/seed']])(
  'Cancel leaves %s without writing', async (path, target) => {
    const { router, find, writes, fill } = await mount(path)
    await vi.waitFor(() => expect(find('form')).toBeTruthy())
    fill('Discard')
    find('button[type=button]').click()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe(target))
    expect(writes).not.toHaveBeenCalled()
  })

test.each([[400, /values/], [401, /session/], [403, /access/], [500, /retrying/], [503, /retrying/]])(
  'failed save %i preserves the draft without success or duplicate requests', async (status, message) => {
    const { find, fill, submit, writes, request, router } = await mount('/artists/actions/new')
    expect(request).not.toHaveBeenCalled()
    const pending = Promise.withResolvers()
    writes.mockReturnValueOnce(pending.promise)
    fill('Keep')
    submit()
    submit()
    await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
    expect(find('fieldset').disabled).toBe(true)
    expect(find('fieldset').getAttribute('aria-busy')).toBe('true')
    expect(find('[role=status]').textContent).toContain('Saving')
    pending.resolve(new Response('private', { status }))
    await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toMatch(message))
    expect(find('input').value).toBe('Keep')
    expect(find('[role=status]')).toBeNull()
    expect(router.currentRoute.value.path).toBe('/artists/actions/new')
  })

test.each(['network', 'malformed', 'service'])('uncertain %s creation offers inspection without replay', async kind => {
  const { find, fill, submit, writes } = await mount('/artists/actions/new')
  if (kind === 'network') writes.mockRejectedValueOnce(new Error('private'))
  else writes.mockResolvedValueOnce(new Response('private', { status: kind === 'service' ? 503 : 201 }))
  fill('Preserved')
  submit()
  await vi.waitFor(() => expect(find('a[target="_blank"]')).toBeTruthy())
  const link = find('a[target="_blank"]')
  expect(link.getAttribute('href')).toBe('/artists')
  expect(link.rel).toBe('noopener')
  expect(find('input').value).toBe('Preserved')
  expect(find('form').textContent).not.toMatch(/private|created/)
  expect(find('[role=alert]').textContent).toMatch(/before retrying/)
  if (kind === 'network') expect(find('[role=alert]').textContent).toMatch(/Connection/)
  expect(writes).toHaveBeenCalledOnce()
})

test('a rejected draft can be corrected without inferring fields from server text', async () => {
  const { find, fill, submit, writes } = await mount('/artists/actions/new')
  writes.mockResolvedValueOnce(Response.json({ error: 'private name error' }, { status: 400 }))
  fill('First')
  submit()
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toMatch(/rejected/))
  expect(find('.field-error')).toBeNull()
  expect(find('form').textContent).not.toContain('private')
  fill('Second')
  await nextTick()
  expect(find('[role=alert]')).toBeNull()
  submit()
  await vi.waitFor(() => expect(find('dl')?.textContent).toContain('Second'))
  expect(writes).toHaveBeenCalledTimes(2)
})

test('a missing PATCH target offers the list without recreating the record', async () => {
  const { find, fill, submit, writes } = await mount('/artists/seed/edit')
  await vi.waitFor(() => expect(find('input')).toBeTruthy())
  writes.mockResolvedValueOnce(new Response(null, { status: 404 }))
  fill('Change')
  submit()
  await vi.waitFor(() => expect(find('form')).toBeNull())
  expect(find('a').getAttribute('href')).toBe('/artists')
  expect(find('[role=alert]').textContent).toMatch(/not found/)
  expect(writes).toHaveBeenCalledOnce()
})

test('missing edit record offers a safe return', async () => {
  const { find } = await mount('/artists/missing/edit')
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toMatch(/not found/))
  expect(find('form')).toBeNull()
  expect(find('a').getAttribute('href')).toBe('/artists')
})

test('read-only and unresolved roles have no management links', async () => {
  const { auth, router, find } = await mount('/artists', false)
  await vi.waitFor(() => expect(find('ul')).toBeTruthy())
  expect(find('a[href$="/new"]')).toBeNull()
  auth.rolePending = true
  auth.admin = true
  await nextTick()
  expect(find('a[href$="/new"]')).toBeNull()
  auth.admin = false
  auth.rolePending = false
  await router.push('/artists/seed')
  await vi.waitFor(() => expect(find('dl')).toBeTruthy())
  expect(find('a[href$="/edit"]')).toBeNull()
})

test.each(['fetch', 'json'])('a rejected %s during claim refresh retains uncertain creation guidance', async phase => {
  const { auth, find, fill, submit, writes } = await mount('/artists/actions/new')
  const failure = Promise.withResolvers()
  const refresh = Promise.withResolvers()
  const decode = vi.fn(() => failure.promise)
  if (phase === 'fetch') writes.mockReturnValueOnce(failure.promise)
  else writes.mockResolvedValueOnce({ ok: true, status: 201, json: decode })
  fill('Preserved')
  submit()
  await vi.waitFor(() => expect(phase === 'fetch' ? writes : decode).toHaveBeenCalledOnce())
  auth.initialize = vi.fn(() => refresh.promise)
  auth.rolePending = true
  auth.admin = false
  failure.reject(new Error('private'))
  await vi.waitFor(() => expect(auth.initialize).toHaveBeenCalled())
  expect(find('form')).toBeNull()
  auth.admin = true
  auth.rolePending = false
  refresh.resolve()
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toMatch(/before retrying/))
  expect(find('a[target="_blank"]').getAttribute('href')).toBe('/artists')
  expect(find('input').value).toBe('Preserved')
  expect(find('form').textContent).not.toMatch(/private|created|permission/)
  expect(writes).toHaveBeenCalledOnce()
})

test('a same-account refresh during save hides controls and retains a failed draft', async () => {
  const { auth, find, fill, submit, writes } = await mount('/artists/actions/new')
  const pending = Promise.withResolvers()
  writes.mockReturnValueOnce(pending.promise)
  fill('Preserved')
  submit()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
  auth.admin = false
  auth.rolePending = true
  await nextTick()
  expect(find('form')).toBeNull()
  auth.admin = true
  auth.rolePending = false
  pending.reject(new Error('private'))
  await vi.waitFor(() => expect(find('[role=alert]')?.textContent).toMatch(/retrying/))
  expect(find('input').value).toBe('Preserved')
})

test('a reopened edit uses the post-PATCH read for its values and next diff', async () => {
  const { router, request, writes, find, fill, submit } = await mount('/artists/seed/edit')
  await vi.waitFor(() => expect(find('input')?.value).toBe(' Original '))
  const patch = Promise.withResolvers()
  writes.mockReturnValueOnce(patch.promise)
  fill('Committed')
  submit()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
  await router.push('/about')
  await router.push('/artists/seed/edit')
  await vi.waitFor(() => expect(find('input')?.value).toBe(' Original '))
  expect(find('fieldset').disabled).toBe(true)

  const refreshed = Promise.withResolvers()
  request.mockReturnValueOnce(refreshed.promise)
  const updated = { id: 'seed', name: 'Committed' }
  patch.resolve(Response.json(updated))
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(4))
  expect(find('input').value).toBe(' Original ')
  expect(find('fieldset').disabled).toBe(true)
  submit()
  await nextTick()
  expect(find('[role=alert]')).toBeNull()
  expect(writes).toHaveBeenCalledOnce()
  refreshed.resolve(Response.json(updated))
  await vi.waitFor(() => expect(find('input')?.value).toBe('Committed'))
  submit()
  await nextTick()
  expect(find('[role=alert]').textContent).toContain('No changes')
  expect(writes).toHaveBeenCalledOnce()
  fill(' Original ')
  submit()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledTimes(2))
  expect(JSON.parse(writes.mock.calls[1][1].body)).toEqual({ name: ' Original ' })
})

test('T4 retained editor stays locked on failure or deletion and manual retry preserves its draft', async () => {
  const { catalog, request, find, fill, submit, writes } = await mount('/artists/seed/edit')
  await vi.waitFor(() => expect(find('input')).toBeTruthy())
  fill('Unsaved')
  const input = find('input')
  request.mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
  vi.useFakeTimers()
  onTestFinished(() => vi.useRealTimers())
  catalog.invalidate('artists')
  submit()
  await vi.advanceTimersByTimeAsync(2000)
  expect(find('fieldset').disabled).toBe(true)
  expect(find('input')).toBe(input)
  expect(find('form > button').textContent).toBe('Retry')
  find('form > button').click()
  await vi.advanceTimersByTimeAsync(0)
  expect(find('fieldset').disabled).toBe(false)
  expect(input.value).toBe('Unsaved')
  request.mockResolvedValueOnce(new Response(null, { status: 404 }))
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(2000)
  expect(find('fieldset').disabled).toBe(true)
  expect(find('input').value).toBe('Unsaved')
  expect(find('[role=alert]').textContent).toContain('Record not found')
  expect(find('a[href="/artists"]')).toBeTruthy()
  submit()
  expect(writes).not.toHaveBeenCalled()
})

test('a background reload preserves unsaved edits and their original baseline', async () => {
  const { catalog, request, find, fill, submit, writes } = await mount('/artists/seed/edit')
  await vi.waitFor(() => expect(find('input')).toBeTruthy())
  fill('Unsaved')
  request.mockResolvedValueOnce(Response.json({ id: 'seed', name: 'Changed elsewhere' }))
  catalog.invalidate()
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  await nextTick()
  expect(find('input').value).toBe('Unsaved')
  fill(' Original ')
  submit()
  await nextTick()
  expect(find('[role=alert]').textContent).toContain('No changes')
  expect(writes).not.toHaveBeenCalled()
})

test('a late save refreshes catalog data without redirecting a remounted form', async () => {
  const { find, fill, submit, writes, router, catalog } = await mount('/artists/actions/new')
  const pending = Promise.withResolvers()
  writes.mockReturnValueOnce(pending.promise)
  fill('Old')
  submit()
  await vi.waitFor(() => expect(writes).toHaveBeenCalledOnce())
  await router.push('/about')
  router.back()
  await vi.waitFor(() => expect(find('form')).toBeTruthy())
  pending.resolve(Response.json({ id: 'old', name: 'Old' }, { status: 201 }))
  await vi.waitFor(() => expect(catalog.pending).toBe(false))
  expect(find('input').value).toBe('')
  expect(router.currentRoute.value.path).toBe('/artists/actions/new')
})

test.each(['Save', 'Cancel'])('%s keeps focus stable on primary mouse down and acts on click', async action => {
  const { find, fill, router, writes } = await mount('/artists/actions/new')
  fill('   ')
  find('input').focus()
  const button = find(action === 'Save' ? 'button[type=submit]' : '.actions button[type=button]')
  const down = new MouseEvent('mousedown', { button: 0, bubbles: true, cancelable: true })
  button.dispatchEvent(down)
  expect(down.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(find('input'))
  expect(find('[role=alert]')).toBeNull()
  expect(router.currentRoute.value.path).toBe('/artists/actions/new')
  button.click()
  if (action === 'Save') {
    await nextTick()
    expect(find('[role=alert]').textContent).toMatch(/name/)
    expect(find('input').getAttribute('aria-describedby')).toBe('name-error')
  } else {
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/artists'))
  }
  expect(writes).not.toHaveBeenCalled()
})

test('name validation begins on blur and resets between records and modes', async () => {
  const { find, fill, router, submit, writes } = await mount('/artists/actions/new')
  fill('  ')
  await nextTick()
  expect(find('.field-error')).toBeNull()
  find('input').dispatchEvent(new Event('blur'))
  await nextTick()
  expect(find('#name-error').textContent).toMatch(/spaces/)
  expect(find('input').getAttribute('aria-describedby')).toBe('name-error')
  fill('Band')
  await nextTick()
  expect(find('#name-error')).toBeNull()
  for (const path of ['/artists/seed/edit', '/artists/another/edit', '/artists/actions/new']) {
    fill('')
    submit()
    await nextTick()
    expect(find('[role=alert]')).toBeTruthy()
    await router.push(path)
    await vi.waitFor(() => expect(find('input')).toBeTruthy())
    expect(find('.field-error')).toBeNull()
    expect(find('[role=alert]')).toBeNull()
  }
  expect(writes).not.toHaveBeenCalled()
})

test('aborted navigation after a successful creation retires the form and queued notice', async () => {
  const { router, submit, fill, find, writes, catalog } = await mount('/artists/actions/new')
  router.beforeEach(to => to.name !== 'artists-detail')
  const form = find('form')
  fill('Saved once')
  submit()
  await vi.waitFor(() => expect(find('[role=status]')?.textContent).toContain('created'))
  expect(find('form')).toBeNull()
  expect(find('a').getAttribute('href')).toBe('/artists')
  expect(catalog.takeNotice('/artists/seed')).toBeUndefined()
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  await nextTick()
  expect(writes).toHaveBeenCalledOnce()
})
