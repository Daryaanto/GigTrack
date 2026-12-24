// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { createApp } from 'vue'
import { createPinia, disposePinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth.js'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'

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
      expect(allText('main a').sort()).toEqual(labels.sort())
    }
    async function detail(resource, row, label) {
      await click('main a', label, '/' + resource + '/' + encodeURIComponent(row.id), 'main dl')
      expect(host.querySelector('dd').textContent).toBe(row.id)
    }
    function checkEvent(row) {
      expect(allText('dd').slice(0, 5)).toEqual([row.id, row.name, row.type, row.date, row.venue])
      expect(allText('main a')).toEqual(row.artistIds)
    }

    let expectedToken = await auth.token()
    expect(Boolean(expectedToken)).toBe(true)
    let authenticatedReads = 0
    vi.stubGlobal('fetch', (path, options) => {
      if (String(path).startsWith('http://127.0.0.1:9099/')) return nativeFetch(path, options)
      expect(path).toMatch(/^\/api\//)
      expect(options.headers.Authorization === 'Bearer ' + expectedToken).toBe(true)
      expect(options.redirect).toBe('error')
      authenticatedReads++
      return nativeFetch(new URL(path, origin).href, options)
    })
    try {
      app.mount(host)
      await list('artists', artists.map(row => row.name))
      await detail('artists', artists[0], artists[0].name)
      expect(allText('dd')).toEqual([artists[0].id, artists[0].name])

      await list('events', events.map(row => row.name))
      await detail('events', events[0], events[0].name)
      checkEvent(events[0])

      const ticketLabel = row => row.id + ' — ' + row.price
      await list('tickets', tickets.map(ticketLabel))
      await detail('tickets', tickets[0], ticketLabel(tickets[0]))
      expect(allText('dd')).toEqual([tickets[0].id, events[0].id, String(tickets[0].price)])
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
      await changeRole('grant')
      await click('nav a', 'Admin', '/admin', 'main [role=status]')
      await vi.waitFor(() => expect(host.textContent).toContain('The server confirmed'))
      await changeRole('revoke')
      await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('access-denied'))
      expect(host.querySelector('nav a[href="/admin"]')).toBeNull()
      expect(await auth.logout()).toBe(true)
      await router.push('/tickets')
      expect(router.currentRoute.value.name).toBe('login')
      expect(host.querySelector('.account')).toBeNull()
    } finally {
      app.unmount()
      vi.unstubAllGlobals()
      if (auth.signedIn) await auth.logout()
      disposePinia(pinia)
    }
  },
  60_000
)
