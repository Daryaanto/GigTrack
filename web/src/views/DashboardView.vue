<script setup>
import { computed, ref } from 'vue'
import { localDay, summarizeEvents } from '../dashboard.js'
import { useRead } from '../useRead.js'

function collection(resource, label) {
  const attempt = ref(0)
  const result = useRead({ resource }, () => attempt.value)
  return {
    resource, label,
    get state() { return result.value },
    retry() { attempt.value++ },
  }
}

const events = collection('events', 'All events')
const collections = [collection('artists', 'Artists'), events, collection('tickets', 'Tickets')]
const summary = computed(() => events.state.kind === 'list'
  ? summarizeEvents(events.state.rows, localDay()) : undefined)

function eventLabel(row) {
  return row.name.trim() || row.id.trim() || encodeURIComponent(row.id)
}
</script>

<template>
  <section class="dashboard">
    <h1>Dashboard</h1>
    <div class="catalog">
      <section v-for="item in collections" :key="item.resource">
        <h2><RouterLink :to="{ name: item.resource }">{{ item.label }}</RouterLink></h2>
        <p v-if="item.state.kind === 'loading'" role="status">Loading {{ item.resource }}…</p>
        <p v-else-if="item.state.kind === 'session'" role="alert">
          Could not verify your session for {{ item.resource }}. Sign out and sign in again.
        </p>
        <template v-else-if="item.state.kind !== 'list'">
          <p role="alert">Could not load {{ item.resource }}.</p>
          <button type="button" @click="item.retry()">Retry {{ item.resource }}</button>
        </template>
        <template v-else>
          <dl>
            <div>
              <dt>Total {{ item.resource === 'tickets' ? 'ticket entries' : item.resource }}</dt>
              <dd>{{ item.state.rows.length }}</dd>
            </div>
            <template v-if="item.resource === 'events'">
              <div><dt>Concerts</dt><dd>{{ summary.concerts }}</dd></div>
              <div><dt>Festivals</dt><dd>{{ summary.festivals }}</dd></div>
              <div><dt>Upcoming (including today, local time)</dt><dd>{{ summary.upcoming }}</dd></div>
              <div><dt>Past</dt><dd>{{ summary.past }}</dd></div>
            </template>
          </dl>
          <p v-if="!item.state.rows.length" role="status">No {{ item.resource }} yet.</p>
        </template>
      </section>
    </div>
    <section v-if="summary">
      <h2>Upcoming events</h2>
      <p v-if="!summary.upcoming" role="status">No upcoming events.</p>
      <ol v-else>
        <li v-for="row in summary.preview" :key="row.id">
          <RouterLink :to="{ name: 'events-detail', params: { id: row.id } }">
            {{ eventLabel(row) }}
          </RouterLink>
          <span><time :datetime="row.date">{{ row.date }}</time> · {{ row.type }} · {{ row.venue }}</span>
        </li>
      </ol>
    </section>
  </section>
</template>

<style scoped>
.dashboard {
  max-width: 72rem;
  margin-inline: auto;
  overflow-wrap: anywhere;
}

.catalog {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}

.catalog section {
  border: 1px solid currentColor;
  border-radius: .5rem;
  padding: 1rem;
}

.catalog h2 { margin-top: 0; }
dl { margin-bottom: 0; }
dl div, li span {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  padding-block: .4rem;
}

dl div { justify-content: space-between; }
dd { margin: 0; font-weight: bold; }
ol { padding-inline-start: 1.5rem; }
li { margin-block: 1rem; }
a { color: inherit; }
li a { font-weight: bold; }
button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid;
  border-radius: .3rem;
  padding: .5rem .75rem;
  cursor: pointer;
}

:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
</style>
