import { computed, reactive, ref, watch } from 'vue'
import { dashboardGet } from './api.js'
import { validRecord } from './catalogRecords.js'
import { localDay, summarizeEvents } from './dashboard.js'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

function validSummary(data, today) {
  const counts = ['artists', 'tickets', 'events', 'concerts', 'festivals', 'past', 'upcoming']
  return counts.every(key => Number.isSafeInteger(data?.[key]) && data[key] >= 0) &&
    data.concerts + data.festivals === data.events && data.past + data.upcoming === data.events &&
    Array.isArray(data.preview) && data.preview.length === Math.min(5, data.upcoming) &&
    data.preview.every(row => validRecord('events', row) && row.date >= today)
}

export function useDashboard() {
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const retry = ref(0)
  const collections = reactive([
    { resource: 'artists', label: 'Artists' },
    { resource: 'events', label: 'All events' },
    { resource: 'tickets', label: 'Tickets' },
  ])
  const summary = computed(() => collections[1].state.summary)

  watch([() => auth.generation, () => catalog.revision, retry], async ([generation, revision], _, clean) => {
    const controller = new AbortController()
    const { signal } = controller
    clean(() => controller.abort())
    const stale = () => signal.aborted || generation !== auth.generation || revision !== catalog.revision
    const today = localDay()
    for (const item of collections) {
      item.state = { kind: 'loading' }
      item.retry = () => { retry.value++ }
    }
    const result = await dashboardGet(auth, today, signal).catch(() => ({ kind: 'error' }))
    if (stale()) return

    async function legacy(item) {
      item.state = { kind: 'loading' }
      const response = await catalog.load(item.resource, undefined, signal).catch(() => ({ kind: 'error' }))
      if (stale()) return
      if (response.kind !== 'list') {
        item.state = response
        return
      }
      item.state = { kind: 'list', total: response.rows.length }
      if (item.resource === 'events') item.state.summary = summarizeEvents(response.rows, localDay())
    }

    if (result.kind === 'legacy') {
      for (const item of collections) {
        item.retry = () => legacy(item)
        void legacy(item)
      }
      return
    }

    const valid = result.kind === 'success' && validSummary(result.data, today)
    for (const item of collections) {
      item.state = valid
        ? { kind: 'list', total: result.data[item.resource], summary: result.data }
        : { kind: result.kind === 'session' ? 'session' : 'error' }
    }
  }, { immediate: true })
  return { collections, summary }
}
