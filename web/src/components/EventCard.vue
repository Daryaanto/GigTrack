<script setup>
import { CalendarDays, MapPin } from 'lucide-vue-next'
import EntityImage from './EntityImage.vue'

defineProps({ event: { type: Object, required: true } })
</script>

<template>
  <article class="event-card">
    <EntityImage entity="event" :id="event.id" />
    <div class="info">
      <span class="badge" :class="event.type">{{ event.type }}</span>
      <h3>
        <RouterLink :to="{ name: 'events-detail', params: { id: event.id } }">
          {{ event.name.trim() || event.id.trim() || encodeURIComponent(event.id) }}
        </RouterLink>
      </h3>
      <time :datetime="event.date"><CalendarDays :size="16" aria-hidden="true" />{{ event.date }}</time>
      <p><MapPin :size="16" aria-hidden="true" />{{ event.venue }}</p>
    </div>
  </article>
</template>

<style scoped>
.event-card {
  position: relative;
  height: 100%;
  background: var(--surface);
  border-radius: var(--card-radius);
  transition: transform var(--duration), box-shadow var(--duration);
}
.artwork { border-radius: var(--card-radius) var(--card-radius) 0 0; }
.info { padding: var(--space-4); font-size: var(--small); }
.badge {
  display: inline-block;
  border-radius: var(--space-1);
  padding: var(--space-1) var(--space-2);
  font-size: var(--caption);
  font-weight: 600;
  text-transform: capitalize;
  color: var(--accent);
  background: var(--elevated);
}
.festival { color: var(--secondary); }
h3 { margin: var(--space-3) 0; }
a { text-decoration: none; color: var(--text); }
a::after { content: ""; position: absolute; inset: 0; border-radius: var(--card-radius); }
a:focus-visible::after { outline: 3px solid var(--focus); outline-offset: 3px; }
time, p { display: flex; align-items: baseline; gap: var(--space-2); color: var(--muted); }
svg { flex-shrink: 0; align-self: flex-start; margin-top: .15em; }
p { margin: var(--space-1) 0 0; }
@media (hover: hover) {
  .event-card:hover { transform: translateY(-3px); box-shadow: var(--shadow); }
  a:hover { color: var(--accent); }
}
</style>
