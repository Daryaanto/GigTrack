<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { enabledResources } from '../catalogForm.js'
import { useAuthStore } from '../stores/auth.js'
import { useCatalogStore } from '../stores/catalog.js'
import { useRead } from '../useRead.js'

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
watch(() => route.fullPath, path => { notice.value = catalog.takeNotice(path) }, { immediate: true })
const canManage = computed(() => auth.ready && auth.signedIn && auth.admin && !auth.rolePending &&
  enabledResources.includes(props.resource))

function detail(resource, id) {
  return { name: resource + '-detail', params: { id } }
}
</script>

<template>
  <section>
    <h1>{{ id === undefined ? titles[resource] : titles[resource].slice(0, -1) + ' details' }}</h1>
    <p v-if="notice" role="status">{{ notice }}</p>
    <RouterLink v-if="canManage && id === undefined" :to="{ name: resource + '-new' }">
      Add {{ titles[resource].slice(0, -1) }}
    </RouterLink>
    <RouterLink v-if="canManage && state.kind === 'detail'" :to="{ name: resource + '-edit', params: { id } }">
      Edit {{ titles[resource].slice(0, -1) }}
    </RouterLink>
    <p v-if="state.kind === 'loading'" role="status">Loading…</p>
    <p v-else-if="state.kind === 'missing'" role="status">Record not found.</p>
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
