<script setup>
import { ArrowRight, Radio } from 'lucide-vue-next'
import EntityImage from '../components/EntityImage.vue'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
</script>

<template>
  <article class="about">
    <div class="story">
      <h1>About GigTrack</h1>
      <p class="lead">A shared guide to live music, from the first name on the poster to the price on the ticket.</p>
      <EntityImage entity="artist" id="c" />
    </div>
    <div class="guide">
      <section>
        <h2>Discover the lineup</h2>
        <p>Browse artists by name. Open a concert to see the featured act, or explore a festival lineup and follow each artist to their record.</p>
      </section>
      <section>
        <h2>Find a night that fits</h2>
        <p>Check upcoming dates on your dashboard. Sort the full events catalog by date, venue, type or name, and choose which matters most.</p>
      </section>
      <section>
        <h2>Check the ticket details</h2>
        <p>Browse ticket records and their listed prices. GigTrack organizes this information without selling or reserving tickets.</p>
      </section>
      <section>
        <h2><Radio :size="24" aria-hidden="true" /> Follow catalog changes</h2>
        <p>Administrators maintain the shared records. When live updates are connected, open views refresh as the catalog changes.</p>
      </section>
      <RouterLink class="button primary" :to="auth.signedIn ? '/dashboard' : '/register'">
        {{ auth.signedIn ? 'Open dashboard' : 'Create account' }}
        <ArrowRight :size="18" aria-hidden="true" />
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.about {
  display: grid;
  grid-template-columns: 4fr 5fr;
  gap: clamp(var(--space-8), 7vw, 7rem);
  max-width: 72rem;
  margin: var(--space-8) auto;
}
h1, h2, p { margin: 0; }
.lead {
  margin: var(--space-5) 0 var(--space-8);
  color: var(--accent);
  font: 500 var(--section-title)/1.35 var(--font-display);
  text-wrap: balance;
}
.artwork { border-radius: var(--card-radius); }
.guide { display: grid; justify-items: start; gap: var(--space-6); }
section { width: 100%; padding-bottom: var(--space-6); border-bottom: 1px solid var(--border); }
h2 { display: flex; align-items: center; gap: var(--space-3); }
svg { flex-shrink: 0; }
h2 svg { color: var(--secondary); }
section p { margin-top: var(--space-3); color: var(--muted); }
@media (max-width: 48rem) {
  .about { grid-template-columns: 1fr; margin-top: 0; }
  .artwork { aspect-ratio: 2 / 1; }
}
</style>
