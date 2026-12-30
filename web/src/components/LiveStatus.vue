<script setup>
import { Radio, RadioTower, WifiOff } from 'lucide-vue-next'
import { useCatalogStore } from '../stores/catalog.js'

const catalog = useCatalogStore()
</script>

<template>
  <div v-if="catalog.liveStatus !== 'stopped'" class="live" :class="catalog.liveStatus" role="status">
    <template v-if="catalog.unavailable">
      <WifiOff :size="18" aria-hidden="true" />
      <span>Live updates unavailable.</span>
      <button class="button" type="button" @click="catalog.startRealtime">Retry live updates</button>
    </template>
    <template v-else-if="catalog.liveStatus === 'confirmed'">
      <Radio :size="18" aria-hidden="true" />
      Live updates connected
    </template>
    <template v-else>
      <RadioTower :size="18" aria-hidden="true" />
      Connecting to live updates…
    </template>
  </div>
</template>

<style scoped>
.live {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--muted);
  font-size: var(--small);
  font-weight: 600;
}
.confirmed { color: var(--success); }
.unavailable {
  padding: var(--space-3) var(--space-4);
  background: var(--surface);
  border-inline-start: var(--space-1) solid currentColor;
  border-radius: var(--radius);
  color: var(--warning);
}
.unavailable button { margin-left: auto; }
</style>
