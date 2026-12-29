// @vitest-environment jsdom
import { createApp, h } from 'vue'
import { expect, onTestFinished, test, vi } from 'vitest'
import ReadState from '../src/components/ReadState.vue'

function mount(props, action) {
  const host = document.createElement('div')
  const app = createApp(() => h(ReadState, props, action))
  app.mount(host)
  onTestFinished(() => app.unmount())
  expect(host.querySelectorAll('[role="status"], [role="alert"]')).toHaveLength(1)
  return host
}

test.each([['grid', 4], ['detail', 1], ['compact', 1]])('loading %s hides skeletons from assistive technology', (variant, count) => {
  const host = mount({ kind: 'loading', message: 'Loading artists', variant }, () => h('a', 'Add'))
  expect(host.querySelectorAll('[aria-hidden="true"] .skeleton')).toHaveLength(count)
  expect(host.querySelector('[role=status]').textContent).toBe('Loading artists')
  expect(host.querySelector('a')).toBeNull()
})

test('empty announces the message with an optional relevant action', () => {
  const host = mount({ kind: 'empty', message: 'No artists yet.' }, () => h('a', { href: '/artists/actions/new' }, 'Add artist'))
  expect(host.querySelector('[role=status]').textContent).toBe('No artists yet.')
  expect(host.querySelector('a').textContent).toBe('Add artist')
  expect(host.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
  expect(host.querySelector('button')).toBeNull()
})

test('errors announce once and only expose retry when available', () => {
  const props = { kind: 'error', message: 'Could not load events.' }
  expect(mount(props).querySelector('button')).toBeNull()
  const retry = vi.fn()
  const host = mount({ ...props, retry })
  expect(host.querySelector('[role=alert]').textContent).toBe(props.message)
  const button = host.querySelector('button')
  expect(button.type).toBe('button')
  expect(button.textContent.trim()).toBe('Retry')
  button.click()
  expect(retry).toHaveBeenCalledExactlyOnceWith()
})
