<script setup>
import { ArrowRight, AudioLines, CalendarDays, MicVocal, Ticket } from 'lucide-vue-next'
import EntityImage from '../components/EntityImage.vue'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const features = [
  { title: 'Artists', icon: MicVocal, copy: 'Explore the artists behind the shows, from solo acts to festival lineups.' },
  { title: 'Events', icon: CalendarDays, copy: 'Compare dates and venues, then open a show to see who’s playing.' },
  { title: 'Tickets', icon: Ticket, copy: 'Browse recorded prices and follow each ticket back to its event.' },
]
</script>

<template>
  <div class="landing">
    <section class="hero">
      <EntityImage entity="event" id="c" variant="panorama" />
      <div class="intro">
        <span class="eyebrow"><AudioLines aria-hidden="true" /> GigTrack</span>
        <h1>Your next <em>unforgettable</em> night.</h1>
        <p>Track concerts, festivals, artists and tickets.</p>
        <div class="actions">
          <RouterLink class="button primary" :to="auth.signedIn ? '/events' : '/register'">
            {{ auth.signedIn ? 'Explore events' : 'Create account' }}
            <ArrowRight :size="18" aria-hidden="true" />
          </RouterLink>
          <RouterLink class="button learn" :to="auth.signedIn ? '/dashboard' : '/about'">
            {{ auth.signedIn ? 'Dashboard' : 'How it works' }}
          </RouterLink>
        </div>
      </div>
    </section>
    <section class="features">
      <h2>Explore the catalog</h2>
      <div class="cards">
        <article v-for="feature in features" :key="feature.title">
          <component :is="feature.icon" aria-hidden="true" :size="26" />
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.copy }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.landing { display: grid; gap: var(--space-10); }
.hero {
  --stage: #080e1c;
  --stage-text: #f8fafc;
  --stage-accent: #a5b4fc;
  --stage-light: #22d3ee;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: var(--card-radius);
  color: var(--stage-text);
  background: var(--stage);
}
.hero .artwork {
  position: absolute;
  z-index: -2;
  inset: 0 0 0 auto;
  width: 75%;
  height: 100%;
}
.hero::after {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0;
  background: linear-gradient(90deg, var(--stage) 25%, rgb(8 14 28 / 86%) 37%, transparent 75%);
}
.intro { padding: clamp(var(--space-6), 5vw, 4.5rem); }
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--stage-light);
  font-size: var(--caption);
  font-weight: 700;
  letter-spacing: .16em;
  text-transform: uppercase;
}
h1 {
  margin: var(--space-4) 0;
  font-size: var(--hero);
  line-height: 1.03;
  letter-spacing: -.05em;
}
em { display: block; color: var(--stage-accent); font-style: normal; }
p, h2, h3 { margin: 0; }
.intro p { max-width: 24rem; text-wrap: balance; }
.actions { margin-top: var(--space-8); }
.learn { background: var(--stage); color: var(--stage-text); border-color: var(--stage-accent); }
.learn:hover { color: var(--stage); background: var(--stage-accent); }
.hero a:focus-visible { outline-color: var(--stage-light); }
.cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
  margin-top: var(--space-5);
}
article {
  padding: var(--space-6);
  background: var(--surface);
  border-radius: var(--card-radius);
}
article svg { color: var(--accent); }
article:nth-child(2) svg { color: var(--secondary); }
h3 { margin-block: var(--space-4) var(--space-2); }
article p { color: var(--muted); font-size: var(--small); }
@media (max-width: 46rem) {
  .cards { grid-template-columns: 1fr; gap: var(--space-3); }
  .hero .artwork { width: 100%; height: 15rem; }
  .hero::after { background: linear-gradient(transparent 6rem, var(--stage) 15rem); }
  .intro { padding: 12rem var(--space-5) var(--space-6); }
  .actions { margin-top: var(--space-5); }
  .actions a { flex: 1 1 max-content; }
}
</style>
