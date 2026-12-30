<script setup>
import { CalendarDays, MapPin } from 'lucide-vue-next'
import EntityImage from './EntityImage.vue'

defineProps({ event: { type: Object, required: true }, catalog: Boolean })
</script>

<template>
  <article class="event-card" :class="{ poster: catalog }">
    <EntityImage entity="event" :id="event.id" />
    <div class="info">
      <span class="badge" :class="event.type">{{ event.type }}</span>
      <component :is="catalog ? 'h2' : 'h3'">
        <RouterLink :to="{ name: 'events-detail', params: { id: event.id } }">
          {{ event.name.trim() || event.id.trim() || encodeURIComponent(event.id) }}
        </RouterLink>
      </component>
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
h2, h3 { margin: var(--space-3) 0; font-size: var(--card-title); line-height: 1.3; }
.poster .info { padding: var(--space-5); }
.poster time {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  max-width: calc(100% - var(--space-6));
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  color: var(--text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.poster time svg { margin: 0; align-self: center; color: var(--accent); }
.poster .badge { background: color-mix(in srgb, currentColor 10%, var(--surface)); }
a { text-decoration: none; color: var(--text); }
a::after { content: ""; position: absolute; inset: 0; border-radius: var(--card-radius); }
a:focus-visible { outline: none; }
a:focus-visible::after { outline: 3px solid var(--focus); outline-offset: 3px; }
time, p { display: flex; align-items: baseline; gap: var(--space-2); color: var(--muted); }
svg { flex-shrink: 0; align-self: flex-start; margin-top: .15em; }
p { margin: var(--space-1) 0 0; }
@media (hover: hover) {
  .event-card:hover { transform: translateY(-3px); box-shadow: var(--shadow); }
  a:hover { color: var(--accent); }
}
</style>
