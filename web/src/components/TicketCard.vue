<script setup>
import { useId } from 'vue'
import { ArrowUpRight, CalendarDays, MapPin, Ticket } from 'lucide-vue-next'

defineProps({ ticket: { type: Object, required: true } })
const description = useId()
</script>

<template>
  <article class="ticket-card">
    <div class="body">
      <div class="type">
        <Ticket :size="21" aria-hidden="true" />
        <span>{{ ticket.event.type }}</span>
      </div>
      <h2>
        <RouterLink :to="{ name: 'tickets-detail', params: { id: ticket.id } }" :aria-describedby="description">
          {{ ticket.event.name.trim() || 'Unnamed event' }}
        </RouterLink>
      </h2>
      <time :datetime="ticket.event.date"><CalendarDays :size="16" aria-hidden="true" />{{ ticket.event.date }}</time>
      <p class="venue"><MapPin :size="16" aria-hidden="true" />{{ ticket.event.venue }}</p>
    </div>
    <div class="stub" :id="description">
      <div>
        <span>Price</span>
        <b>{{ ticket.price }}</b>
        <p>Ticket ID <span class="identifier">{{ ticket.id }}</span></p>
      </div>
      <ArrowUpRight :size="22" aria-hidden="true" />
    </div>
  </article>
</template>

<style scoped>
.ticket-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--surface);
  border-radius: var(--card-radius);
  border-top: var(--space-1) solid var(--primary);
  font-size: var(--small);
  color: var(--muted);
  transition: box-shadow var(--duration), transform var(--duration);
}
.body { flex: 1; padding: var(--space-5); }
.type, time, .venue, .stub { display: flex; align-items: center; gap: var(--space-2); }
.type { color: var(--secondary); font-weight: 600; text-transform: capitalize; }
h2 { font-size: var(--section-title); margin: var(--space-4) 0; line-height: 1.25; }
a { text-decoration: none; color: var(--text); }
a::after { content: ""; position: absolute; inset: 0; border-radius: var(--card-radius); }
a:focus-visible { outline: none; }
a:focus-visible::after { outline: 3px solid var(--focus); outline-offset: 3px; }
p { margin: var(--space-1) 0 0; }
svg { flex-shrink: 0; }
.venue svg { align-self: flex-start; margin-top: .2em; }
.stub {
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  border-top: 1px dashed var(--control-border);
  background:
    radial-gradient(circle at top left, var(--background) .6rem, transparent .65rem),
    radial-gradient(circle at top right, var(--background) .6rem, transparent .65rem),
    var(--elevated);
  border-radius: 0 0 var(--card-radius) var(--card-radius);
  font-size: var(--caption);
}
.stub svg { color: var(--accent); }
.stub b { display: block; font: 700 var(--section-title)/1.3 var(--font-display); color: var(--text); }
.identifier { white-space: pre-wrap; }
@media (hover: hover) {
  .ticket-card:hover { box-shadow: var(--shadow); transform: translateY(-3px); }
  a:hover { color: var(--accent); }
}
</style>
