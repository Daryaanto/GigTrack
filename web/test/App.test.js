// @vitest-environment jsdom
import { expect, onTestFinished, test } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import { createAppRouter } from '../src/router.js'

async function mountApp(initialPath) {
  const host = document.createElement('div')
  const app = createApp(App)
  const router = createAppRouter(createMemoryHistory())
  await router.push(initialPath)
  app.use(router)
  await router.isReady()
  app.mount(host)
  onTestFinished(() => app.unmount())

  const links = [...host.querySelectorAll('nav a')]
  expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
    ['Home', '/'],
    ['About', '/about'],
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

  return { host, clickLink, expectPage }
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
