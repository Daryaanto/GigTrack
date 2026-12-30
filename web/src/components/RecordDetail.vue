<script setup>
import { CalendarDays, MapPin, MicVocal } from 'lucide-vue-next'
import EntityImage from './EntityImage.vue'
import TicketCard from './TicketCard.vue'

defineProps({ resource: String, record: Object })
</script>

<template>
  <TicketCard v-if="resource === 'tickets'" :ticket="record" detail />
  <article v-else class="record" :class="resource">
    <EntityImage :entity="resource === 'artists' ? 'artist' : 'event'" :id="record.id" variant="detail" />
    <dl>
      <div class="identifier">
        <dt>{{ resource === 'artists' ? 'Artist' : 'Event' }} ID</dt>
        <dd>{{ record.id }}</dd>
      </div>
      <div>
        <dt class="sr-only">Name</dt>
        <dd><h1>{{ record.name.trim() ? record.name : record.id.trim() || encodeURIComponent(record.id) }}</h1></dd>
      </div>
      <template v-if="resource === 'events'">
        <div class="type">
          <dt class="sr-only">Type</dt>
          <dd :class="record.type">{{ record.type }}</dd>
        </div>
        <div class="meta">
          <dt><CalendarDays aria-hidden="true" :size="18" /><span class="sr-only">Date</span></dt>
          <dd><time :datetime="record.date">{{ record.date }}</time></dd>
        </div>
        <div class="meta">
          <dt><MapPin aria-hidden="true" :size="18" /><span class="sr-only">Venue</span></dt>
          <dd>{{ record.venue }}</dd>
        </div>
        <div class="lineup">
          <dt>Artists</dt>
          <dd>
            <ul v-if="record.artistIds.length">
              <li v-for="(id, index) in record.artistIds" :key="index">
                <RouterLink :to="{ name: 'artists-detail', params: { id } }">
                  <MicVocal :size="18" aria-hidden="true" /><span>{{ id.trim() ? id : encodeURIComponent(id) }}</span>
                </RouterLink>
              </li>
            </ul>
            <span v-else>None</span>
          </dd>
        </div>
      </template>
    </dl>
  </article>
</template>

<style scoped>
.record {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
  padding: var(--space-6);
  border-radius: var(--card-radius);
  background: var(--surface);
}
.artists { grid-template-columns: minmax(0, 25rem) minmax(0, 1fr); align-items: center; }
.artwork { border-radius: var(--card-radius); }
dl, ul, dd, h1 { margin: 0; }
dl { display: flex; flex-direction: column; gap: var(--space-4); }
dd { white-space: pre-wrap; }
.identifier { order: 1; font-size: var(--small); color: var(--muted); }
.identifier dt, .lineup dt { font-weight: 600; }
.type { order: -1; align-self: start; font-size: var(--small); font-weight: 600; text-transform: capitalize; }
.type dd { padding: var(--space-1) var(--space-3); background: var(--elevated); color: var(--accent); border-radius: var(--radius); }
.type .festival, .meta dt { color: var(--secondary); }
.meta, ul, a { display: flex; gap: var(--space-2); }
.meta svg { vertical-align: middle; }
.lineup { border-block: 1px solid var(--border); padding-block: var(--space-4); }
ul { flex-wrap: wrap; list-style: none; padding: 0; margin-top: var(--space-2); }
li { max-width: 100%; }
a {
  align-items: center;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  background: var(--elevated);
  font-size: var(--small);
}
a svg { flex: none; }
@media (max-width: 48rem) {
  .record { grid-template-columns: minmax(0, 1fr); padding: var(--space-4); gap: var(--space-5); }
  .artists .artwork { max-width: 24rem; justify-self: center; }
}
</style>
