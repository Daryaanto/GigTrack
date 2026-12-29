// @vitest-environment jsdom
import { expect, onTestFinished, test, vi } from 'vitest'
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
  const button = host.querySelector('button')

  function expectTheme(theme, label) {
    expect(store.theme).toBe(theme)
    expect(host.firstElementChild.dataset.theme).toBe(theme)
    expect(button.textContent.trim()).toBe(label)
  }

  return { host, clickLink, expectPage, store, button, expectTheme, unmount }
}

test('shows the GigTrack heading and description', async () => {
  const { host, expectPage } = await mountApp('/')
  expectPage('/', 'GigTrack', 'Home')
  expect(host.querySelector('p').textContent).toBe('Track concerts, festivals, artists and tickets.')
})

test('links navigate to About and back to Home', async () => {
  const { clickLink, expectPage } = await mountApp('/')
  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  await clickLink('Home')
  expectPage('/', 'GigTrack', 'Home')
})

test.each([
  ['/about', 'About GigTrack', 'About'],
  ['/missing', 'Page not found', null],
])('supports direct entry at %s and a return to Home', async (path, heading, currentLink) => {
  const { clickLink, expectPage } = await mountApp(path)
  expectPage(path, heading, currentLink)
  await clickLink('Home')
  expectPage('/', 'GigTrack', 'Home')
})

test('the theme action updates the shell and survives navigation', async () => {
  const { clickLink, expectPage, store, button, expectTheme } = await mountApp('/')
  const toggle = vi.spyOn(store, 'toggleTheme')
  expectTheme('light', 'Switch to dark')
  button.click()
  await nextTick()
  expect(toggle).toHaveBeenCalledTimes(1)
  expectTheme('dark', 'Switch to light')

  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  expectTheme('dark', 'Switch to light')
  await clickLink('Home')
  expectPage('/', 'GigTrack', 'Home')
  expectTheme('dark', 'Switch to light')
  await clickLink('About')
  expectPage('/about', 'About GigTrack', 'About')
  expectTheme('dark', 'Switch to light')

  button.click()
  await nextTick()
  expect(toggle).toHaveBeenCalledTimes(2)
  expectTheme('light', 'Switch to dark')
})

test('a fresh app starts light after an app unmounts in dark mode', async () => {
  const first = await mountApp('/')
  first.button.click()
  await nextTick()
  first.expectTheme('dark', 'Switch to light')
  first.unmount()

  const second = await mountApp('/')
  second.expectTheme('light', 'Switch to dark')
})
