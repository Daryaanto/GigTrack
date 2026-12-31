// @vitest-environment jsdom
import './dialog.js'
import { expect, test, vi } from 'vitest'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { createApp, nextTick } from 'vue'
import { apiGet, apiWrite } from '../src/api.js'
import * as transport from '../src/firebase-catalog.js'
import { createPinia, disposePinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { localDay } from '../src/dashboard.js'

test.runIf(process.env.GIGTRACK_READ_INTEGRATION === '1')(
  'real API lists, details and ticket to event to artist links',
  async () => {
    const origin = process.env.GIGTRACK_READ_ORIGIN
    expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
    const { artists, events, tickets } = JSON.parse(process.env.GIGTRACK_READ_RECORDS)
    const nativeFetch = globalThis.fetch
    const host = document.createElement('div')
    expect(import.meta.env.VITE_FIREBASE_MODE).toBe('emulator')
    expect(import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL).toBe('http://127.0.0.1:9099')
    let pinia = createPinia()
    let auth = useAuthStore(pinia)
    let router = createAppRouter(pinia, createMemoryHistory())
    await router.push('/tickets')
    expect(router.currentRoute.value.name).toBe('login')
    const email = crypto.randomUUID() + '@example.test'
    const password = crypto.randomUUID()
    expect(await auth.register(email, password)).toBe(true)
    expect(await auth.logout()).toBe(true)
    expect(await auth.login(email, password)).toBe(true)
    expect(auth.user.email).toBe(email)
    expect(auth.admin).toBe(false)
    await router.push('/admin')
    expect(router.currentRoute.value.name).toBe('access-denied')
    const first = createApp(App).use(pinia).use(router)
    first.mount(host)
    expect(host.querySelector('nav a[href="/admin"]')).toBeNull()
    first.unmount()
    disposePinia(pinia)
    pinia = createPinia()
    auth = useAuthStore(pinia)
    router = createAppRouter(pinia, createMemoryHistory())
    await router.push('/tickets')
    expect(router.currentRoute.value.name).toBe('tickets')
    expect(auth.user.email).toBe(email)
    await router.push('/')
    const app = createApp(App).use(pinia).use(router)
    await router.isReady()

    const allText = selector => [...host.querySelectorAll(selector)].map(node => node.textContent)
    async function click(selector, text, path, ready) {
      const link = [...host.querySelectorAll(selector)].find(node => node.textContent === text)
      expect(link).toBeDefined()
      link.click()
      await vi.waitFor(() => {
        expect(router.currentRoute.value.path).toBe(path)
        expect(host.querySelector(ready)).toBeTruthy()
      }, { timeout: 12_000 })
    }
    async function list(resource, labels) {
      const title = resource[0].toUpperCase() + resource.slice(1)
      await click('nav a', title, '/' + resource, 'main > section > ul a')
      while (host.querySelector('.pagination button')) {
        const previous = allText('main ul a').length
        host.querySelector('.pagination button').click()
        await vi.waitFor(() => expect(allText('main ul a').length).toBeGreaterThan(previous),
          { timeout: 12_000 })
      }
      expect(allText('main a').sort()).toEqual(labels.sort())
    }
    async function detail(resource, row, label) {
      await click('main a', label, '/' + resource + '/' + encodeURIComponent(row.id), 'main dl')
      expect(host.querySelector('dd').textContent).toBe(row.id)
    }
    function checkEvent(row) {
      expect(allText('dd').slice(0, 5)).toEqual([row.id, row.name, row.type, row.date, row.venue])
      expect(allText('main .lineup a')).toEqual(row.artistIds)
      expect(host.querySelector('main a.back').getAttribute('href')).toBe('/events')
    }

    let expectedToken = await auth.token()
    expect(Boolean(expectedToken)).toBe(true)
    let authenticatedReads = 0
    const reads = []
    const snapshots = []
    let hold = false
    let held
    const subscribe = transport.subscribeCatalog
    const spy = vi.spyOn(transport, 'subscribeCatalog').mockImplementation((receive, failed, cached) =>
      subscribe(versions => {
        snapshots.push(versions)
        if (hold) held = () => receive(versions)
        else receive(versions)
      }, failed, cached))
    function holdDeletion(value) {
      hold = value
      if (!hold) {
        held?.()
        held = undefined
      }
    }
    const writes = []
    const created = new Map()
    const advancedEventIds = new Set()
    let advancedScenario = false
    let rejectNextEventProjection = false
    vi.stubGlobal('fetch', async (path, options) => {
      if (/^http:\/\/127\.0\.0\.1:(9099|8080)\//.test(String(path))) return nativeFetch(path, options)
      expect(path).toMatch(/^\/api\//)
      expect(options.headers.Authorization === 'Bearer ' + expectedToken).toBe(true)
      expect(options.redirect).toBe('error')
      if (!options.method) {
        authenticatedReads++
        reads.push({ path, version: snapshots.at(-1)?.artists })
      }
      const response = await nativeFetch(new URL(path, origin).href, options)
      if (options.method) writes.push(response.status)
      if (options.method === 'POST' && response.status === 201) {
        const resource = path.split('/')[2]
        const record = await response.clone().json()
        if (advancedScenario && resource === 'events') {
          advancedEventIds.add(record.id)
          if (rejectNextEventProjection) {
            rejectNextEventProjection = false
            return Response.json({ ...record, type: 'unsupported' }, { status: 201 })
          }
        } else {
          created.set(resource, record.id)
        }
      }
      return response
    })
    try {
      document.body.append(host)
      app.mount(host)
      await vi.waitFor(() => expect(snapshots.length).toBeGreaterThan(0), { timeout: 12_000 })
      await list('artists', artists.map(row => row.name))
      if (process.env.GIGTRACK_CRUD_INTEGRATION === '1') {
        const authorization = process.env.GIGTRACK_DEMO_ADMIN
        expect(Boolean(authorization && authorization !== 'Bearer ' + expectedToken)).toBe(true)
        expect(auth.admin).toBe(false)
        const target = artists[1]
        const route = router.currentRoute.value
        const change = async name => {
          const before = snapshots.at(-1).artists
          const count = reads.length
          const result = await nativeFetch(origin + '/api/artists/' + encodeURIComponent(target.id), {
            method: 'PATCH', redirect: 'error', signal: AbortSignal.timeout(12_000),
            headers: { Authorization: authorization, 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          })
          expect(result.status).toBe(200)
          expect(result.headers.get('Catalog-Version')).toBe(String(before + 1))
          await vi.waitFor(() => {
            expect(snapshots.at(-1).artists).toBe(before + 1)
            expect(allText('main ul a')).toContain(name)
          }, { timeout: 12_000 })
          expect(reads.slice(count)).toEqual([{ path: '/api/artists?page=1&limit=20', version: before + 1 }])
          expect(router.currentRoute.value).toBe(route)
        }
        try {
          await change('Remote ' + crypto.randomUUID())
        } finally {
          await change(target.name)
        }
      }
      await detail('artists', artists[0], artists[0].name)
      expect(allText('dd')).toEqual([artists[0].id, artists[0].name])

      await list('events', events.map(row => row.name))
      async function checkOrder(expectedIds) {
        await router.push('/events')
        await vi.waitFor(() => expect(host.querySelector('#event-sort-direction-0')?.value).toBe('desc'),
          { timeout: 12_000 })
        const persisted = await apiGet(auth, 'events')
        expect(persisted.kind).toBe('success')
        const byDate = [...persisted.data].sort((a, b) => b.date.localeCompare(a.date))
        expect(byDate.map(row => row.id)).toEqual(expectedIds)
        const links = [...host.querySelectorAll('main ul a')]
        expect(links.map(link => link.getAttribute('href'))).toEqual(
          expectedIds.map(id => '/events/' + encodeURIComponent(id)))
        expect(allText('main ul a')).toEqual(byDate.map(row => row.name))
      }
      if (process.env.GIGTRACK_CRUD_INTEGRATION === '1') {
        expect(host.querySelector('.sort-panel .configuration').textContent).toBe('Newest first')
        expect(allText('main ul a')).toEqual([...events].sort((a, b) => a.id < b.id ? -1 : 1).map(row => row.name))
        expect(host.querySelector('main a[href$="/new"]')).toBeNull()
        host.querySelector('.sort-panel .footer button').click()
        await nextTick()
        expect(allText('main ul a')).toEqual(['Solo', 'Open Air'])
        const select = host.querySelector('#event-sort-direction-0')
        select.value = 'desc'
        select.dispatchEvent(new Event('change'))
        await nextTick()
        await checkOrder(events.map(row => row.id))
      }
      await detail('events', events[0], events[0].name)
      checkEvent(events[0])

      const ticketEvent = row => events.find(event => event.id === row.eventId)
      const ticketLabel = row => ticketEvent(row).name.trim() || 'Unnamed event'
      await list('tickets', tickets.map(ticketLabel))
      const cards = [...host.querySelectorAll('main .ticket-card')]
      expect(cards).toHaveLength(tickets.length)
      for (const row of tickets) {
        const card = cards.find(node => node.querySelector('.identifier').textContent === row.id)
        const event = ticketEvent(row)
        expect(card.querySelector('a').getAttribute('href')).toBe('/tickets/' + encodeURIComponent(row.id))
        expect(card.querySelector('a').textContent).toBe(ticketLabel(row))
        expect(card.querySelector('.stub b').textContent).toBe(String(row.price))
        expect(card.querySelector('time').dateTime).toBe(event.date)
        expect(card.querySelector('.venue').textContent).toBe(event.venue)
        expect(card.querySelector('.type').textContent.trim()).toBe(event.type)
      }
      const ticketPath = '/tickets/' + encodeURIComponent(tickets[0].id)
      await click('main a[href="' + ticketPath + '"]', ticketLabel(tickets[0]), ticketPath, 'main dl')
      expect(allText('dd')).toEqual([tickets[0].id, events[0].id, String(tickets[0].price)])
      expect(host.querySelector('main h1').textContent).toBe(ticketLabel(tickets[0]))
      expect(host.querySelector('main .venue').textContent).toBe(events[0].venue)
      expect(host.querySelector('main time').dateTime).toBe(events[0].date)
      await detail('events', events[0], tickets[0].eventId)
      checkEvent(events[0])
      await detail('artists', artists[0], artists[0].id)
      expect(allText('dd')).toEqual([artists[0].id, artists[0].name])
      expect(authenticatedReads).toBeGreaterThanOrEqual(8)
      async function changeRole(operation) {
        expect(process.env.FIREBASE_MODE).toBe('emulator')
        const child = spawnSync(process.execPath, [
          resolve('../api/scripts/admin-role.js'), operation, '--uid', auth.user.uid,
          '--project', 'demo-gigtrack'
        ], { timeout: 15000, windowsHide: true })
        expect(child.status).toBe(0)
        expectedToken = await auth.token(true)
        expect(Boolean(expectedToken)).toBe(true)
        await auth.initialize()
        expect(auth.admin).toBe(operation === 'grant')
      }
      expect(host.querySelector('main button')).toBeNull()
      async function dashboard(extraEvent) {
        const today = localDay()
        const rows = extraEvent ? [...events, extraEvent] : events
        const upcoming = rows.filter(row => row.date >= today).length
        await router.push('/dashboard')
        await vi.waitFor(() => {
          expect(allText('main dd')).toEqual([
            artists.length + Number(created.has('artists')), rows.length,
            rows.filter(row => row.type === 'concert').length,
            rows.filter(row => row.type === 'festival').length,
            upcoming, rows.length - upcoming, tickets.length + Number(created.has('tickets'))
          ].map(String))
        }, { timeout: 12_000 })
        expect(host.querySelectorAll('main ol li')).toHaveLength(upcoming)
        expect(host.querySelector('main button, main a[href$="/new"], main a[href$="/edit"]')).toBeNull()
      }
      if (process.env.GIGTRACK_CRUD_INTEGRATION === '1') await dashboard()
      await router.push('/artists/actions/new')
      expect(router.currentRoute.value.name).toBe('access-denied')
      await changeRole('grant')
      if (process.env.GIGTRACK_CRUD_INTEGRATION === '1') {
        try {
          await linkedCrud(host, router, auth, created, writes, dashboard, artists[1].id,
            checkOrder, events.map(row => row.id), holdDeletion)
        } finally {
          for (const [resource, id] of [...created].reverse()) {
            const result = await apiWrite(auth, resource, { method: 'DELETE', id })
            expect(['success', 'missing']).toContain(result.kind)
          }
        }
        advancedScenario = true
        const catalog = useCatalogStore(pinia)
        // Keep the emulator Admin authorization for cleanup even if a claim transition fails.
        const cleanupAuthorization = 'Bearer ' + expectedToken
        try {
          await advancedSorting(host, router, auth, catalog, changeRole, artists, events)
          const before = advancedEventIds.size
          rejectNextEventProjection = true
          const result = await catalog.create('events', {
            name: 'Rejected response fixture', venue: 'Hall', date: '2090-10-01',
            type: 'concert', artistIds: [artists[0].id],
          })
          expect(result.kind).toBe('error')
          expect(advancedEventIds.size).toBe(before + 1)
          const id = [...advancedEventIds].at(-1)
          expect((await apiGet(auth, 'events', { id })).kind).toBe('success')
          await changeRole('revoke')
        } finally {
          await cleanupEvents(nativeFetch, origin, cleanupAuthorization, advancedEventIds)
        }
        const remaining = await apiGet(auth, 'events')
        expect(remaining.kind).toBe('success')
        expect(remaining.data.map(row => row.id).sort()).toEqual(events.map(row => row.id).sort())
        await changeRole('grant')
      }
      await click('nav a', 'Admin', '/admin', 'main [role=status]')
      await vi.waitFor(() => expect(host.textContent).toContain('The server confirmed'))
      await changeRole('revoke')
      await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('access-denied'))
      expect(host.querySelector('nav a[href="/admin"]')).toBeNull()
      await router.push('/tickets/actions/new')
      expect(router.currentRoute.value.name).toBe('access-denied')
      expect(await auth.logout()).toBe(true)
      await router.push('/tickets')
      expect(router.currentRoute.value.name).toBe('login')
      expect(host.querySelector('.account')).toBeNull()
    } finally {
      app.unmount()
      spy.mockRestore()
      host.remove()
      vi.unstubAllGlobals()
      if (auth.signedIn) await auth.logout()
      disposePinia(pinia)
    }
  },
  120_000
)

async function cleanupEvents(fetch, origin, authorization, eventIds) {
  const results = await Promise.allSettled([...eventIds].map(async id => {
    const response = await fetch(origin + '/api/events/' + encodeURIComponent(id), {
      method: 'DELETE', headers: { Authorization: authorization }, redirect: 'error',
      signal: AbortSignal.timeout(12_000),
    })
    expect([204, 404], 'cleanup status for ' + id).toContain(response.status)
    eventIds.delete(id)
  }))
  const failures = results.filter(result => result.status === 'rejected')
  if (failures.length) throw new AggregateError(failures.map(result => result.reason), 'Event cleanup failed')
}

async function advancedSorting(host, router, auth, catalog, changeRole, artists, [festival, concert]) {
  const fieldSelector = '#event-sort-field-'
  const directionSelector = '#event-sort-direction-'
  const fields = () => [...host.querySelectorAll('[data-sort-control="field"]')].map(select => select.value)
  const button = text => [...host.querySelectorAll('main button')].find(item => item.textContent === text)
  const ids = selector => [...host.querySelectorAll(selector)].map(link =>
    decodeURIComponent(link.getAttribute('href').slice('/events/'.length)))
  const wait = check => vi.waitFor(check, { timeout: 12_000 })
  const choose = async (selector, index, value) => {
    const select = host.querySelector(selector + index)
    select.value = value
    select.dispatchEvent(new Event('change'))
    await nextTick()
  }
  async function create(name, venue) {
    const result = await catalog.create('events', {
      name, venue, date: '2090-01-01', type: 'concert', artistIds: [artists[0].id],
    })
    expect(result.kind).toBe('success')
    return result.data.id
  }
  async function checkOrder(expected) {
    await router.push('/events')
    await wait(() => {
      expect(fields()).toEqual(['type', 'date', 'name', 'venue'])
      expect(ids('main ul a')).toEqual(expected)
    })
  }
  async function edit(id, body, expected) {
    const result = await catalog.update('events', id, body)
    expect(result.kind).toBe('success')
    expect(result.data).toMatchObject(body)
    await checkOrder(expected)
  }
  const park = await create('Alpha', 'Park')
  const zoo = await create('ALPHA', 'Zoo')
  const zulu = await create('Zulu', 'Hall')
  await changeRole('revoke')
  await router.push('/events')
  await wait(() => expect(fields()).toEqual(['date']))
  expect(host.querySelector('main a[href$="/new"]')).toBeNull()
  const read = await apiGet(auth, 'events')
  expect(read.kind).toBe('success')
  expect(read.data.map(row => row.id).sort()).toEqual([concert.id, festival.id, park, zoo, zulu].sort())
  await choose(fieldSelector, 0, 'type')
  for (let count = 0; count < 3; count++) {
    button('Add criterion').click()
    await nextTick()
  }
  await choose(directionSelector, 3, 'desc')
  await checkOrder([concert.id, zoo, park, zulu, festival.id])
  await router.push('/dashboard')
  const upcoming = [concert, festival].filter(row => row.date >= localDay()).map(row => row.id)
  await wait(() => expect(ids('main ol a')).toEqual([...upcoming, ...[park, zoo, zulu].sort()]))

  await changeRole('grant')
  await checkOrder([concert.id, zoo, park, zulu, festival.id])
  expect(host.querySelector('main a[href$="/new"]')).toBeTruthy()
  const beta = await create('Beta', 'Hall')
  await checkOrder([concert.id, zoo, park, beta, zulu, festival.id])
  await edit(zulu, { name: 'Aardvark' }, [concert.id, zulu, zoo, park, beta, festival.id])
  await edit(park, { venue: 'Zoo West' }, [concert.id, zulu, park, zoo, beta, festival.id])
  await edit(zulu, { date: '2090-02-01' }, [concert.id, park, zoo, beta, zulu, festival.id])
  await edit(zulu, { type: 'festival', artistIds: artists.map(row => row.id) },
    [concert.id, park, zoo, beta, festival.id, zulu])
  expect((await catalog.remove('events', park)).kind).toBe('success')
  await checkOrder([concert.id, zoo, beta, festival.id, zulu])
}

async function linkedCrud(host, router, auth, created, writes, dashboard, secondArtist,
  checkOrder, originalIds, holdDeletion) {
  const find = selector => host.querySelector('main ' + selector)
  const wait = check => vi.waitFor(check, { timeout: 12_000 })
  const button = text => [...host.querySelectorAll('main button')].find(node => node.textContent === text)
  const suffix = crypto.randomUUID()

  function checkNotice(resource, verb) {
    const title = resource[0].toUpperCase() + resource.slice(1, -1)
    const notices = host.querySelectorAll('main .notice [role=status]')
    expect(notices).toHaveLength(1)
    expect(notices[0].textContent).toBe(title + ' ' + verb + '.')
    expect(button('Dismiss')).toBeTruthy()
  }

  async function save(resource, fields, editing = false) {
    if (!editing) {
      await router.push('/' + resource)
      await wait(() => expect(find('ul')).toBeTruthy())
    }
    find(editing ? 'a[href$="/edit"]' : 'a[href$="/actions/new"]').click()
    await wait(() => expect(find('form')).toBeTruthy())
    if (!editing && resource === 'artists') {
      button('Save').click()
      await nextTick()
      expect(find('#catalog-name').getAttribute('aria-invalid')).toBe('true')
      expect(writes).toHaveLength(0)
    }
    for (const [key, value] of Object.entries(fields)) {
      const relation = key === 'artistIds' || key === 'eventId'
      const selector = relation ? '#relationship' : '[name="' + key + '"]'
      await wait(() => expect(find(selector)).toBeTruthy())
      const input = find(selector)
      const addingArtist = key === 'artistIds' && fields.type === 'festival'
      input.value = addingArtist ? value.at(-1) : String(value)
      input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'))
      await nextTick()
      if (addingArtist) {
        button('Add artist').click()
        await nextTick()
      }
    }
    if (!editing && resource === 'events') {
      holdDeletion(true)
      try {
        const removed = await apiWrite(auth, 'artists', { method: 'DELETE', id: created.get('artists') })
        expect(removed.kind).toBe('success')
        created.delete('artists')
        button('Save').click()
        await wait(() => expect(writes.at(-1)).toBe(400))
      } finally {
        holdDeletion(false)
      }
      await wait(() => expect(find('#relationship-error')?.textContent).toContain('unavailable'))
      expect(writes.at(-1)).toBe(400)
      expect(find('#relationship').getAttribute('aria-describedby')).toBe('relationship-error')
      expect(find('#venue').value).toBe(fields.venue)
      expect(find('.notice')).toBeNull()
      const replacement = await apiWrite(auth, 'artists', {
        method: 'POST', body: { name: 'Replacement ' + suffix }
      })
      expect(replacement.kind).toBe('success')
      const id = replacement.data.id
      button('Retry').click()
      await wait(() => expect(find('#relationship option[value="' + id + '"]')).toBeTruthy())
      const select = find('#relationship')
      select.value = id
      select.dispatchEvent(new Event('change'))
      await nextTick()
      expect(find('#relationship-error')).toBeNull()
      fields.artistIds = [id]
    }
    button('Save').click()
    await wait(() => expect(find('dl')).toBeTruthy())
    checkNotice(resource, editing ? 'updated' : 'created')
    const id = created.get(resource)
    expect(router.currentRoute.value.params.id).toBe(id)
    const result = await apiGet(auth, resource, { id })
    expect(result.kind).toBe('success')
    expect(result.data).toMatchObject({ id, ...fields })
    expect(result.data.createdAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{9}Z$/)
    return id
  }

  async function remove(resource, blocked = false) {
    const id = created.get(resource)
    await router.push({ name: resource + '-detail', params: { id } })
    await wait(() => expect(find('dd')?.textContent).toBe(id))
    button('Delete').click()
    await nextTick()
    button('Confirm delete').click()
    if (blocked) {
      await wait(() => expect(find('[role=alert]')?.textContent).toContain('still references'))
      expect(find('dd').textContent).toBe(id)
      expect((await apiGet(auth, resource, { id })).kind).toBe('success')
    } else {
      await wait(() => {
        expect(router.currentRoute.value.name).toBe(resource)
        expect(find('ul')).toBeTruthy()
      })
      checkNotice(resource, 'deleted')
      expect(find('a[href$="/' + id + '"]')).toBeNull()
      expect((await apiGet(auth, resource, { id })).kind).toBe('missing')
      created.delete(resource)
    }
  }

  async function returnToDetail(resource) {
    const id = created.get(resource)
    await router.push({ name: resource + '-detail', params: { id } })
    await wait(() => expect(find('dd')?.textContent).toBe(id))
  }

  const artist = await save('artists', { name: 'Artist ' + suffix })
  await dashboard()
  await returnToDetail('artists')
  await save('artists', { name: 'Updated ' + suffix }, true)
  const concert = {
    name: 'Concert ' + suffix, venue: 'Hall', date: '2096-02-29', type: 'concert', artistIds: [artist]
  }
  const event = await save('events', concert)
  await checkOrder([event, ...originalIds])
  await dashboard(concert)
  const preview = find('ol a[href="/events/' + event + '"]')
  expect(preview.textContent).toBe(concert.name)
  preview.click()
  await wait(() => expect(find('dd')?.textContent).toBe(event))
  const festival = {
    venue: 'New hall', date: '2000-01-01', type: 'festival',
    artistIds: [created.get('artists'), secondArtist],
  }
  await save('events', festival, true)
  await checkOrder([...originalIds, event])
  await dashboard(festival)
  expect(find('ol a[href="/events/' + event + '"]')).toBeNull()
  await save('tickets', { eventId: event, price: 12.5 })
  await dashboard(festival)
  await returnToDetail('tickets')
  await save('tickets', { price: 15.75 }, true)
  await remove('artists', true)
  await remove('events', true)
  for (const resource of ['tickets', 'events', 'artists']) {
    await remove(resource)
    if (resource === 'events') await checkOrder(originalIds)
    await dashboard(created.has('events') ? festival : undefined)
    expect(find('ol a[href="/events/' + event + '"]')).toBeNull()
  }
}
