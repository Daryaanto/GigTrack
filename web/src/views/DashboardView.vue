<script setup>
import { computed, ref } from 'vue'
import { ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, History, MicVocal, Music, Tent, Ticket } from 'lucide-vue-next'
import EntityImage from '../components/EntityImage.vue'
import EventCard from '../components/EventCard.vue'
import ReadState from '../components/ReadState.vue'
import { localDay, summarizeEvents } from '../dashboard.js'
import { useRead } from '../useRead.js'

function collection(resource, icon) {
  const attempt = ref(0)
  const result = useRead({ resource }, () => attempt.value)
  return {
    resource, icon,
    get state() { return result.value },
    retry() { attempt.value++ },
  }
}

const events = collection('events', CalendarDays)
const collections = [collection('artists', MicVocal), events, collection('tickets', Ticket)]
const summary = computed(() => events.state.kind === 'list'
  ? summarizeEvents(events.state.rows, localDay()) : undefined)

const breakdown = [
  ['concerts', 'Concerts', Music],
  ['festivals', 'Festivals', Tent],
  ['upcoming', 'Upcoming (including today, local time)', CalendarCheck],
  ['past', 'Past', History],
]
</script>

<template>
  <div class="dashboard stack">
    <section class="banner">
      <EntityImage entity="event" id="a" variant="panorama" />
      <h1>The night starts here.</h1>
      <p>Find your next concert or festival in the catalog.</p>
      <RouterLink class="button primary" to="/events">Explore events <ArrowRight :size="18" aria-hidden="true" /></RouterLink>
    </section>
    <section>
      <h2>Catalog overview</h2>
      <div class="metrics">
        <template v-for="item in collections" :key="item.resource">
          <ReadState v-if="item.state.kind === 'loading'" class="total" kind="loading"
            variant="compact" :message="'Loading ' + item.resource + '…'" />
          <ReadState v-else-if="item.state.kind === 'session'" class="total" kind="error" variant="compact"
            :message="'Could not verify your session for ' + item.resource + '. Sign out and sign in again.'" />
          <ReadState v-else-if="item.state.kind !== 'list'" class="total" kind="error" variant="compact"
            :message="'Could not load ' + item.resource + '.'">
            <button type="button" class="button" @click="item.retry()">Retry {{ item.resource }}</button>
          </ReadState>
          <template v-else>
            <div class="total statistic">
              <dl>
                <dt>
                  <component :is="item.icon" aria-hidden="true" />
                  <RouterLink :to="{ name: item.resource }">
                    Total {{ item.resource === 'tickets' ? 'ticket entries' : item.resource }}
                    <ArrowUpRight :size="16" aria-hidden="true" />
                  </RouterLink>
                </dt>
                <dd>{{ item.state.rows.length }}</dd>
              </dl>
              <p class="note" v-if="item.state.refreshing" role="status">Refreshing {{ item.resource }}…</p>
              <p class="note" v-else-if="!item.state.rows.length" role="status">No {{ item.resource }} yet.</p>
            </div>
            <template v-if="item.resource === 'events'">
              <dl v-for="[key, label, icon] in breakdown" :key="key">
                <dt><component :is="icon" :size="18" aria-hidden="true" />{{ label }}</dt>
                <dd>{{ summary[key] }}</dd>
              </dl>
            </template>
          </template>
        </template>
      </div>
    </section>
    <section v-if="summary">
      <h2>Upcoming events</h2>
      <ReadState v-if="!summary.upcoming" kind="empty" message="No upcoming events." />
      <ol v-else>
        <li v-for="row in summary.preview" :key="row.id"><EventCard :event="row" /></li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.dashboard { gap: var(--space-8); }
.banner {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: clamp(var(--space-6), 4vw, var(--space-12));
  border-radius: var(--card-radius);
  background: #080e1c;
  color: #f8fafc;
}
.banner .artwork, .banner::after {
  position: absolute;
  inset: 0 0 0 auto;
  width: 65%;
  height: 100%;
  z-index: -2;
}
.banner::after {
  content: "";
  z-index: -1;
  background: linear-gradient(90deg, #080e1c, transparent 75%);
}
h1, dl, dd, ol { margin: 0; }
.banner p { margin: var(--space-3) 0 var(--space-5); text-wrap: balance; }
h2 { margin: 0 0 var(--space-5); }
.metrics, ol { display: grid; gap: var(--space-4); }
.metrics { grid-template-columns: repeat(12, minmax(0, 1fr)); }
.total { grid-column: span 4; order: -1; }
.metrics > dl, .statistic {
  padding: var(--space-4);
  border-radius: var(--card-radius);
  background: var(--surface);
}
.metrics > dl { grid-column: span 3; }
dl {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-2);
}
dt, dt a { display: flex; align-items: center; gap: var(--space-2); }
dt, .note { color: var(--muted); font: 500 var(--small)/1.4 var(--font-body); }
dt svg { flex: none; color: var(--secondary); }
dt a { color: var(--text); font-weight: 600; text-decoration: none; }
dt a:hover { text-decoration: underline; }
dt a svg { color: var(--accent); }
dd { font: 700 var(--section-title)/1.1 var(--font-display); }
.total dd { font-size: var(--page-title); }
.note { margin: var(--space-2) 0 0; }
ol { grid-template-columns: repeat(5, minmax(0, 1fr)); padding: 0; list-style: none; }
@media (max-width: 70rem) {
  ol { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 50rem) {
  .metrics, ol { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .metrics > dl { grid-column: span 1; }
  .total { grid-column: 1 / -1; }
  .total dl { flex-flow: row wrap; align-items: center; }
  .banner::after { width: 100%; background: linear-gradient(90deg, #080e1c 12%, rgb(8 14 28 / 58%)); }
}
@media (max-width: 34rem) {
  ol { grid-template-columns: 1fr; }
  .metrics > dl dt { flex-direction: column; align-items: start; }
}
</style>
