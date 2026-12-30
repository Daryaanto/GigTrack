<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Pencil, Plus } from 'lucide-vue-next'
import ArtistCard from '../components/ArtistCard.vue'
import EventCard from '../components/EventCard.vue'
import TicketCard from '../components/TicketCard.vue'
import RecordDetail from '../components/RecordDetail.vue'
import ReadState from '../components/ReadState.vue'
import '../styles/catalog.css'
import { enabledResources } from '../catalogForm.js'
import { sortEvents } from '../eventSort.js'
import { useAuthStore } from '../stores/auth.js'
import { useCatalogStore } from '../stores/catalog.js'
import { useCatalogRead } from '../useCatalogRead.js'
import { useMutation } from '../useMutation.js'
import DeleteRecord from '../components/DeleteRecord.vue'
import EventSortControls from '../components/EventSortControls.vue'

const props = defineProps({
  resource: { type: String, required: true },
  id: String,
})
const titles = { artists: 'Artists', events: 'Events', tickets: 'Tickets' }
const descriptions = {
  artists: 'Explore the artists in the live music catalog.',
  events: 'Browse concerts and festivals by date, venue, type or name.',
  tickets: 'Explore ticket records and their listed prices.',
}
const { state, sentinel, loadMore, retry } = useCatalogRead(props)
const record = computed(() => state.value.record)
const auth = useAuthStore()
const catalog = useCatalogStore()
const listRows = computed(() => {
  if (state.value.kind !== 'list') return []
  const rows = state.value.rows
  return props.resource === 'events' ? sortEvents(rows, catalog.eventSort) : rows
})
const route = useRoute()
const notice = ref()
const { saving, confirmed, error, failureKind, uncertain, clearError, run } = useMutation()
const deleteTarget = ref(null)
const deletingHere = computed(() => saving.value && deleteTarget.value?.resource === props.resource &&
  deleteTarget.value.id === props.id)
watch(() => route.fullPath, path => {
  clearError()
  notice.value = catalog.takeNotice(path)
}, { immediate: true })
const canManage = computed(() => auth.ready && auth.signedIn && auth.admin && !auth.rolePending &&
  enabledResources.includes(props.resource))

const busy = computed(() => catalog.pending || saving.value)
watch([() => auth.generation, () => auth.admin, () => auth.rolePending],
  ([generation, admin, resolving], [previous]) => {
    if (generation !== previous || (!resolving && !admin)) {
      notice.value = undefined
      clearError()
    }
  })

// Keep the operation here while the confirmation unmounts on refresh or invalidation.
async function remove(id) {
  if (!canManage.value || catalog.pending || saving.value || id !== props.id || record.value?.id !== id) return
  const resource = props.resource
  deleteTarget.value = { resource, id }
  notice.value = undefined
  const failure = await run(active => catalog.remove(resource, id, active),
    () => ({ name: resource }), titles[resource].slice(0, -1) + ' deleted.')
  if (failure === 'conflict') {
    error.value = resource === 'artists'
      ? 'An event still references this artist. Update the event before deleting the artist.'
      : 'A ticket still references this event. Reassign or delete the ticket first.'
  }
  if (failure === 'missing') catalog.invalidate(resource)
}
</script>

<template>
  <section :class="id === undefined ? ['catalog-list', resource] : 'detail-view'">
    <header v-if="id === undefined" class="catalog-heading">
      <div>
        <h1>{{ titles[resource] }}</h1>
        <span class="muted">{{ descriptions[resource] }}</span>
      </div>
      <RouterLink v-if="canManage && !busy" class="button primary" :to="{ name: resource + '-new' }">
        <Plus aria-hidden="true" :size="18" />Add {{ titles[resource].slice(0, -1) }}
      </RouterLink>
    </header>
    <template v-else>
      <div class="detail-actions actions">
        <RouterLink class="back" :to="{ name: resource }">
          <ArrowLeft :size="18" aria-hidden="true" />Back to {{ titles[resource] }}
        </RouterLink>
        <RouterLink v-if="canManage && !busy && !confirmed && state.kind === 'detail' && failureKind !== 'missing'"
          class="button" :to="{ name: resource + '-edit', params: { id } }">
          <Pencil :size="16" aria-hidden="true" />Edit {{ titles[resource].slice(0, -1) }}
        </RouterLink>
        <DeleteRecord v-if="canManage && !confirmed && state.kind === 'detail' && failureKind !== 'missing' && (deletingHere || !busy)"
          :key="route.fullPath" :resource="resource" :record="record" :pending="deletingHere" :error="error"
          :uncertain="uncertain" @confirm="remove" @clear="clearError" />
      </div>
      <h1 v-if="state.kind !== 'detail'">{{ titles[resource].slice(0, -1) }} details</h1>
    </template>
    <div v-if="canManage && notice" class="notice">
      <span role="status">{{ notice }}</span>
      <button type="button" @click="notice = undefined">Dismiss</button>
    </div>
    <p v-if="canManage && confirmed" role="status">{{ confirmed }}</p>
    <p v-if="canManage && busy && !deletingHere" role="status">Waiting for the previous change to finish...</p>
    <p v-if="canManage && deletingHere && state.kind !== 'detail'" role="status">Deleting…</p>
    <p v-if="canManage && failureKind === 'missing' && state.kind !== 'missing'" role="alert">{{ error }}</p>
    <EventSortControls v-if="resource === 'events' && id === undefined && state.kind === 'list'" />
    <p v-if="state.refreshing" role="status">Refreshing {{ resource }}…</p>
    <ReadState v-if="state.kind === 'loading'" kind="loading" message="Loading…"
      :variant="id === undefined ? 'grid' : 'detail'" />
    <ReadState v-else-if="state.kind === 'missing'" kind="empty" message="Record not found." />
    <ReadState v-else-if="state.kind === 'session'" kind="error"
      message="Could not verify your session. Sign out and sign in again." />
    <ReadState v-else-if="state.kind === 'error'" kind="error"
      :message="'Could not load ' + resource + '.'" :retry="retry" />
    <template v-else-if="state.kind === 'list'">
      <ReadState v-if="!state.rows.length" kind="empty" :message="'No ' + resource + ' yet.'" />
      <ul v-else class="catalog-grid">
        <li v-for="row in listRows" :key="row.id">
          <ArtistCard v-if="resource === 'artists'" :artist="row" />
          <EventCard v-else-if="resource === 'events'" :event="row" catalog />
          <TicketCard v-else :ticket="row" />
        </li>
      </ul>
      <div v-if="state.rows.length && resource !== 'events'" class="pagination">
        <p role="status">
          {{ state.rows.length }} {{ state.rows.length === 1 ? resource.slice(0, -1) : resource }} loaded.
          <span v-if="state.loadingMore">Loading more…</span>
          <span v-else-if="!state.nextCursor">End of list.</span>
        </p>
        <p v-if="state.failed" role="alert">Could not load more {{ resource }}.</p>
        <div v-if="state.loadingMore" class="continuation" aria-hidden="true">
          <span v-for="i in 3" :key="i"></span>
        </div>
        <button v-if="state.nextCursor" ref="sentinel" type="button" class="button"
          :disabled="state.loadingMore" @click="loadMore">
          {{ state.failed ? 'Retry loading more' : 'Load More' }}
        </button>
      </div>
    </template>
    <RecordDetail v-else :resource="resource" :record="record" />
  </section>
</template>

<style scoped>
.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .75rem;
  border-inline-start: .25rem solid currentColor;
  padding: .5rem .75rem;
  margin-bottom: 1rem;
}
.notice button {
  background: transparent;
  color: inherit;
  font: inherit;
  border: 1px solid;
  border-radius: .3rem;
  padding: .45rem .75rem;
  cursor: pointer;
}

.detail-actions { margin-bottom: var(--space-5); }
.detail-actions .back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  margin-right: auto;
  font-weight: 600;
  text-decoration: none;
}
.back:hover { text-decoration: underline; }
.detail-actions :deep(.deletion) { margin: 0; max-width: 100%; }
.detail-actions :deep(.deletion > button) {
  min-height: 2.75rem;
  margin: 0;
  color: var(--error);
  border-radius: var(--radius);
}
</style>
