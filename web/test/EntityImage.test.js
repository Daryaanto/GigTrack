// @vitest-environment jsdom
import { createApp, h, nextTick, reactive } from 'vue'
import { expect, onTestFinished, test } from 'vitest'
import EntityImage from '../src/components/EntityImage.vue'

function mount(options = {}) {
  const props = reactive({ entity: 'artist', id: 'a', ...options })
  const host = document.createElement('div')
  const app = createApp(() => h(EntityImage, props))
  app.mount(host)
  onTestFinished(() => app.unmount())
  const root = host.firstElementChild
  return { root, props, img: () => root.querySelector('img') }
}

test.each(['artist', 'event'])('stable %s artwork across updates, reorder and remount', async entity => {
  const { root, props } = mount({ entity, id: '🎸-artist-29' })
  const original = root.dataset.pattern
  expect(root.getAttribute('aria-hidden')).toBe('true')
  expect(root.querySelector('svg')).toBeTruthy()
  expect(root.querySelector('img')).toBeNull()
  expect(root.classList.contains(entity)).toBe(true)
  const variants = new Set()
  for (const id of ['a', 'b', 'c']) {
    props.id = id
    await nextTick()
    variants.add(root.dataset.pattern)
  }
  expect(variants.size).toBe(3)
  props.id = '🎸-artist-29'
  props.variant = 'detail'
  await nextTick()
  expect(root.classList.contains('detail')).toBe(true)
  expect(root.dataset.pattern).toBe(original)
  expect(mount({ entity, id: props.id }).root.dataset.pattern).toBe(original)
})

test('one accessible name across pending, loaded and failed sources', async () => {
  const { root, props, img } = mount({ src: '/first.webp', alt: 'Artist portrait' })
  expect(root.getAttribute('role')).toBe('img')
  expect(root.getAttribute('aria-label')).toBe('Artist portrait')
  expect(img().alt).toBe('')
  expect(img().getAttribute('loading')).toBe('lazy')
  expect(root.dataset.state).toBe('loading')
  const pattern = root.dataset.pattern
  img().dispatchEvent(new Event('load'))
  await nextTick()
  expect(root.dataset.state).toBe('loaded')
  expect(root.querySelector('svg')).toBeNull()
  props.src = '/second.webp'
  props.loading = 'eager'
  await nextTick()
  expect(root.dataset.state).toBe('loading')
  expect(img().getAttribute('loading')).toBe('eager')
  img().dispatchEvent(new Event('error'))
  await nextTick()
  expect(root.dataset.state).toBe('fallback')
  expect(root.getAttribute('aria-label')).toBe('Artist portrait')
  expect(root.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
  expect(root.dataset.pattern).toBe(pattern)
  expect(img()).toBeNull()
  props.src = '/third.webp'
  await nextTick()
  expect(root.dataset.state).toBe('loading')
  expect(img().getAttribute('src')).toBe(props.src)
})

test.each(['src', 'id', 'entity'])('changing %s invalidates stale image events', async field => {
  const { root, props, img } = mount({ src: '/image.webp' })
  const first = img()
  props[field] = field === 'entity' ? 'event' : 'different'
  await nextTick()
  expect(img()).not.toBe(first)
  first.dispatchEvent(new Event('error'))
  first.dispatchEvent(new Event('load'))
  await nextTick()
  expect(root.dataset.state).toBe('loading')
  img().dispatchEvent(new Event('load'))
  await nextTick()
  expect(root.dataset.state).toBe('loaded')
  props.src = ''
  await nextTick()
  expect(root.dataset.state).toBe('fallback')
  expect(img()).toBeNull()
})
