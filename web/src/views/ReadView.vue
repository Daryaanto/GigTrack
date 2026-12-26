<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { enabledResources } from '../catalogForm.js'
import { useAuthStore } from '../stores/auth.js'
import { useCatalogStore } from '../stores/catalog.js'
import { useRead } from '../useRead.js'
import { useMutation } from '../useMutation.js'
import DeleteRecord from '../components/DeleteRecord.vue'

const props = defineProps({
  resource: { type: String, required: true },
  id: String,
})
const titles = { artists: 'Artists', events: 'Events', tickets: 'Tickets' }
const state = useRead(props)
const record = computed(() => state.value.record)
const auth = useAuthStore()
const catalog = useCatalogStore()
const route = useRoute()
const notice = ref()
const { saving, error, failureKind, uncertain, clearError, run } = useMutation()
const deleteTarget = ref(null)
const deletingHere = computed(() => saving.value && deleteTarget.value?.resource === props.resource &&
  deleteTarget.value.id === props.id)
watch(() => route.fullPath, path => {
  clearError()
  notice.value = catalog.takeNotice(path)
}, { immediate: true })
const canManage = computed(() => auth.ready && auth.signedIn && auth.admin && !auth.rolePending &&
  enabledResources.includes(props.resource))

function detail(resource, id) {
  return { name: resource + '-detail', params: { id } }
}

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
  if (failure === 'missing') catalog.invalidate()
}
</script>

<template>
  <section>
    <h1>{{ id === undefined ? titles[resource] : titles[resource].slice(0, -1) + ' details' }}</h1>
    <p v-if="notice" role="status">{{ notice }}</p>
    <RouterLink v-if="canManage && id === undefined" :to="{ name: resource + '-new' }">
      Add {{ titles[resource].slice(0, -1) }}
    </RouterLink>
    <RouterLink v-if="canManage && state.kind === 'detail' && failureKind !== 'missing'" :to="{ name: resource + '-edit', params: { id } }">
      Edit {{ titles[resource].slice(0, -1) }}
    </RouterLink>
    <template v-if="canManage && failureKind === 'missing' && state.kind !== 'missing'">
      <p role="alert">{{ error }}</p>
      <RouterLink :to="{ name: resource }">Back to {{ titles[resource] }}</RouterLink>
    </template>
    <DeleteRecord v-else-if="canManage && state.kind === 'detail' && (deletingHere || (!catalog.pending && !saving))"
      :key="route.fullPath" :resource="resource" :record="record" :pending="deletingHere" :error="error"
      :uncertain="uncertain" @confirm="remove" @clear="clearError" />
    <p v-if="state.kind === 'loading'" role="status">Loading…</p>
    <template v-else-if="state.kind === 'missing'">
      <p role="status">Record not found.</p>
      <RouterLink :to="{ name: resource }">Back to {{ titles[resource] }}</RouterLink>
    </template>
    <p v-else-if="state.kind === 'session'" role="alert">Could not verify your session. Sign out and sign in again.</p>
    <p v-else-if="state.kind === 'error'" role="alert">Could not load {{ resource }}.</p>
    <template v-else-if="state.kind === 'list'">
      <p v-if="!state.rows.length" role="status">No {{ resource }} yet.</p>
      <ul v-else>
        <li v-for="row in state.rows" :key="row.id">
          <RouterLink :to="detail(resource, row.id)">
            {{ resource === 'tickets' ? row.id + ' — ' + row.price : row.name.trim() ? row.name : row.id }}
          </RouterLink>
        </li>
      </ul>
    </template>
    <dl v-else>
      <dt>ID</dt>
      <dd>{{ record.id }}</dd>
      <template v-if="resource !== 'tickets'">
        <dt>Name</dt>
        <dd>{{ record.name }}</dd>
      </template>
      <template v-if="resource === 'events'">
        <dt>Type</dt>
        <dd>{{ record.type }}</dd>
        <dt>Date</dt>
        <dd>{{ record.date }}</dd>
        <dt>Venue</dt>
        <dd>{{ record.venue }}</dd>
        <dt>Artists</dt>
        <dd>
          <ul v-if="record.artistIds.length">
            <li v-for="(artistId, index) in record.artistIds" :key="index">
              <RouterLink :to="detail('artists', artistId)">{{ artistId }}</RouterLink>
            </li>
          </ul>
          <span v-else>None</span>
        </dd>
      </template>
      <template v-if="resource === 'tickets'">
        <dt>Event</dt>
        <dd><RouterLink :to="detail('events', record.eventId)">{{ record.eventId }}</RouterLink></dd>
        <dt>Price</dt>
        <dd>{{ record.price }}</dd>
      </template>
    </dl>
  </section>
</template>

<style scoped>
section {
  overflow-wrap: anywhere;
}

a {
  color: inherit;
}

dt {
  margin-top: 1rem;
  font-weight: bold;
}

dd {
  margin: 0.25rem 0;
  white-space: pre-wrap;
}
</style>
