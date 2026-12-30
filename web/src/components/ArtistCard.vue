<script setup>
import { ArrowUpRight } from 'lucide-vue-next'
import EntityImage from './EntityImage.vue'

defineProps({ artist: { type: Object, required: true } })
</script>

<template>
  <RouterLink class="artist-card" :to="{ name: 'artists-detail', params: { id: artist.id } }">
    <EntityImage entity="artist" :id="artist.id" />
    <h2>
      <span>{{ artist.name.trim() ? artist.name : artist.id.trim() || encodeURIComponent(artist.id) }}</span>
      <ArrowUpRight aria-hidden="true" :size="18" />
    </h2>
  </RouterLink>
</template>

<style scoped>
.artist-card {
  display: block;
  height: 100%;
  overflow: hidden;
  border-radius: var(--card-radius);
  color: var(--text);
  background: var(--surface);
  text-decoration: none;
  transition: transform var(--duration), box-shadow var(--duration);
}
h2 {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-4);
  font-size: var(--card-title);
  line-height: 1.3;
  overflow-wrap: anywhere;
}
svg { color: var(--accent); flex: none; }
.artist-card:focus-visible { color: var(--accent); }
@media (hover: hover) {
  .artist-card:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow);
    color: var(--accent);
  }
}
</style>
