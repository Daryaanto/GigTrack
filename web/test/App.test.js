// @vitest-environment jsdom
import { expect, test } from 'vitest'
import { createApp } from 'vue'
import App from '../src/App.vue'

test('shows the GigTrack heading and description', () => {
  const host = document.createElement('div')
  const app = createApp(App)
  app.mount(host)

  try {
    expect(host.querySelectorAll('h1')).toHaveLength(1)
    expect(host.querySelector('h1').textContent).toBe('GigTrack')
    expect(host.querySelector('p').textContent).toBe('Track concerts, festivals, artists and tickets.')
  } finally {
    app.unmount()
  }
})
