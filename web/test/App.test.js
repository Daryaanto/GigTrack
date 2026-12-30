// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import { useThemeStore } from '../src/stores/theme.js'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'
import { useAuthStore } from '../src/stores/auth.js'
import { subscribeCatalog } from '../src/firebase-catalog.js'

vi.mock('../src/firebase-catalog.js', () => ({
  subscribeCatalog: vi.fn(receive => {
    receive({ artists: 0, events: 0, tickets: 0 })
    return () => {}
  })
}))

vi.mock('../src/firebase-auth.js', () => ({ browserAuth: () => ({ currentUser: null }) }))
vi.mock('firebase/auth', () => ({
  onIdTokenChanged(client, observe) {
    observe(client.currentUser)
    return () => {}
  }
}))

async function mountApp(initialPath) {
  const host = document.createElement('div')
  const app = createApp(App)
  const pinia = createPinia()
  await useAuthStore(pinia).initialize()
  const router = createAppRouter(pinia, createMemoryHistory())
  await router.push(initialPath)
  app.use(pinia)
  app.use(router)
  await router.isReady()
  app.mount(host)
  expect(subscribeCatalog).not.toHaveBeenCalled()
  function unmount() {
    if (host.firstChild) app.unmount()
  }
  onTestFinished(unmount)

  const links = [...host.querySelectorAll('nav a')]
  expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
    ['Home', '/'],
    ['About', '/about'],
    ['Login', '/login'],
    ['Register', '/register'],
  ])

  async function clickLink(label) {
    const link = links.find(link => link.textContent === label)
    await new Promise(resolve => {
      const remove = router.afterEach(() => {
        remove()
        resolve()
      })
      link.click()
    })
    await nextTick()
  }

  function expectPage(path, heading, currentLink) {
    expect(router.currentRoute.value.fullPath).toBe(path)
    expect(host.querySelectorAll('h1')).toHaveLength(1)
    expect(host.querySelector('main h1').textContent).toBe(heading)
    const current = [...host.querySelectorAll('nav a[aria-current="page"]')]
    expect(current.map(link => link.textContent)).toEqual(currentLink ? [currentLink] : [])
  }

  const store = useThemeStore(pinia)
  const button = host.querySelector('header .theme')

  function expectTheme(theme, label) {
    expect(store.theme).toBe(theme)
    expect(document.documentElement.dataset.theme).toBe(theme)
    expect(document.documentElement.style.colorScheme).toBe(theme)
    expect(host.firstElementChild.dataset.theme).toBe(theme)
    expect(button.textContent.trim()).toBe(label)
  }

  return { host, clickLink, expectPage, store, button, expectTheme, unmount }
}

test('compact header follows visual order and keeps focus when the breakpoint changes', async () => {
  const narrow = Object.assign(new EventTarget(), { matches: true })
  vi.stubGlobal('matchMedia', () => narrow)
  onTestFinished(() => vi.unstubAllGlobals())
  const { host } = await mountApp('/')
  document.body.append(host)
  onTestFinished(() => host.remove())
  await nextTick()
  const menu = host.querySelector('.menu')
  const theme = host.querySelector('.theme')
  const first = host.querySelector('nav a')
  expect(theme.compareDocumentPosition(menu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  menu.click()
  await nextTick()
  first.focus()
  narrow.matches = false
  narrow.dispatchEvent(new Event('change'))
  await nextTick()
  expect(document.activeElement).toBe(first)
  expect(first.compareDocumentPosition(theme) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  narrow.matches = true
  narrow.dispatchEvent(new Event('change'))
  await nextTick()
  expect(document.activeElement).toBe(menu)
  expect(host.querySelectorAll('#primary')).toHaveLength(1)
})

test('menu dismissal restores focus and navigation focuses the destination', async () => {
  const { host, clickLink } = await mountApp('/')
  document.body.append(host)
  onTestFinished(() => host.remove())
  const trigger = host.querySelector('[aria-controls="primary"]')
  const nav = host.querySelector('#primary')
  const about = nav.querySelector('a[href="/about"]')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  trigger.click()
  await nextTick()
  expect(nav.classList.contains('expanded')).toBe(true)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  about.focus()
  about.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await nextTick()
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  trigger.click()
  await clickLink('About')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(host.querySelector('main'))
  trigger.click()
  await nextTick()
  about.focus()
  about.click()
  await nextTick()
  expect(document.activeElement).toBe(host.querySelector('main'))
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
})

test('shows branded Home with guest actions and no protected catalog reads', async () => {
  const request = vi.spyOn(globalThis, 'fetch')
  const { host, expectPage } = await mountApp('/')
  expectPage('/', 'Your next unforgettable night.', 'Home')
  expect(document.title).toBe('Home | GigTrack')
  expect(host.querySelector('a').getAttribute('href')).toBe('#main')
  expect(host.querySelector('main#main').getAttribute('tabindex')).toBe('-1')
  expect(host.querySelector('footer a[href="/"] img').getAttribute('src')).toBe('/gigtrack.svg')
  expect(host.querySelector('footer a[href="/about"]')).toBeTruthy()
  expect(host.querySelector('p').textContent).toBe('Track concerts, festivals, artists and tickets.')
  expect(host.querySelector('main .eyebrow').textContent.trim()).toBe('GigTrack')
  expect([...host.querySelectorAll('main h3')].map(node => node.textContent)).toEqual(['Artists', 'Events', 'Tickets'])
  expect([...host.querySelectorAll('main a')].map(link => link.getAttribute('href'))).toEqual(['/register', '/about'])
  expect(request).not.toHaveBeenCalled()
})

test('links navigate to About and back to Home without catalog reads', async () => {
  const request = vi.spyOn(globalThis, 'fetch')
  const { clickLink, expectPage, host } = await mountApp('/')
  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  expect(host.querySelector('main a').getAttribute('href')).toBe('/register')
  expect(host.querySelector('main').textContent).toContain('live updates')
  expect(document.title).toBe('About | GigTrack')
  await clickLink('Home')
  expectPage('/', 'Your next unforgettable night.', 'Home')
  expect(document.title).toBe('Home | GigTrack')
  expect(request).not.toHaveBeenCalled()
})

test.each([
  ['/missing?private=example', 'Page not found'],
  ['/access-denied', 'Access denied'],
])('provides branded recovery at %s', async (path, title) => {
  const { host } = await mountApp(path)
  expect(document.title).toBe(title + ' | GigTrack')
  expect(host.querySelector('main h1').textContent).toBe(title)
  expect(host.querySelector('main img').alt).toBe('')
  const link = host.querySelector('main a[href="/"]')
  expect(link.textContent.trim()).toBe('Return home')
  expect(link.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
})

test.each([
  ['/about', 'About GigTrack', 'About'],
  ['/missing', 'Page not found', null],
])('supports direct entry at %s and a return to Home', async (path, heading, currentLink) => {
  const { clickLink, expectPage } = await mountApp(path)
  expectPage(path, heading, currentLink)
  await clickLink('Home')
  expectPage('/', 'Your next unforgettable night.', 'Home')
})

test('the theme action updates the shell and survives navigation', async () => {
  loadHead()
  const { clickLink, expectPage, store, button, expectTheme } = await mountApp('/')
  const toggle = vi.spyOn(store, 'toggleTheme')
  expectTheme('dark', 'Switch to light')
  button.click()
  await nextTick()
  expect(toggle).toHaveBeenCalledTimes(1)
  expectTheme('light', 'Switch to dark')

  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  expectTheme('light', 'Switch to dark')
  await clickLink('Home')
  expectPage('/', 'Your next unforgettable night.', 'Home')
  expectTheme('light', 'Switch to dark')
  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  expectTheme('light', 'Switch to dark')

  button.click()
  await nextTick()
  expect(toggle).toHaveBeenCalledTimes(2)
  expectTheme('dark', 'Switch to light')
})

const html = readFileSync('index.html', 'utf8')

function loadHead() {
  const page = new DOMParser().parseFromString(html, 'text/html')
  document.documentElement.dataset.theme = page.documentElement.dataset.theme
  runInNewContext(page.head.querySelector('script:not([src])').textContent, { document, localStorage })
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  document.documentElement.style.removeProperty('color-scheme')
})

test.each(['dark', 'light', 'invalid', 'LIGHT'])('validates %s before mounting Vue', async value => {
  localStorage.setItem('gigtrack-theme', value)
  loadHead()
  const expected = value === 'light' ? 'light' : 'dark'
  expect(document.documentElement.dataset.theme).toBe(expected)
  const app = await mountApp('/')
  app.expectTheme(expected, expected === 'dark' ? 'Switch to light' : 'Switch to dark')
})

test('the selected theme survives a reload in either direction', async () => {
  loadHead()
  for (const theme of ['light', 'dark']) {
    const first = await mountApp('/')
    first.button.click()
    await nextTick()
    expect(localStorage.getItem('gigtrack-theme')).toBe(theme)
    first.unmount()
    loadHead()
    const second = await mountApp('/')
    second.expectTheme(theme, theme === 'dark' ? 'Switch to light' : 'Switch to dark')
    second.unmount()
  }
})

test('a blocked read keeps dark and still allows a later write', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error('blocked') })
  loadHead()
  const app = await mountApp('/')
  app.expectTheme('dark', 'Switch to light')
  app.button.click()
  await nextTick()
  expect(localStorage.getItem('gigtrack-theme')).toBe('light')
})

test('a blocked write leaves the theme usable during navigation', async () => {
  localStorage.setItem('gigtrack-theme', 'light')
  loadHead()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  const app = await mountApp('/')
  app.button.click()
  await app.clickLink('About')
  app.expectTheme('dark', 'Switch to light')
  expect(localStorage.getItem('gigtrack-theme')).toBe('light')
})
