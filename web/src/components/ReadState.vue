<script setup>
import { AlertCircle, Disc3, RotateCw } from 'lucide-vue-next'

defineProps({
  kind: { type: String, required: true, validator: value => ['loading', 'empty', 'error'].includes(value) },
  message: { type: String, required: true },
  variant: { type: String, default: 'grid', validator: value => ['grid', 'detail', 'compact'].includes(value) },
  retry: Function,
})
</script>

<template>
  <div class="read-state" :class="[kind, variant]">
    <div v-if="kind === 'loading'" class="skeletons" aria-hidden="true">
      <div v-for="i in variant === 'grid' ? 4 : 1" :key="i" class="skeleton">
        <div class="preview"></div>
        <div class="lines"></div>
      </div>
    </div>
    <AlertCircle v-else-if="kind === 'error'" aria-hidden="true" :size="32" />
    <Disc3 v-else aria-hidden="true" :size="32" />
    <p :role="kind === 'error' ? 'alert' : 'status'">{{ message }}</p>
    <button v-if="kind === 'error' && retry" type="button" class="button" @click="retry()">
      <RotateCw aria-hidden="true" :size="16" /><span>Retry</span>
    </button>
    <slot v-if="kind !== 'loading'" />
  </div>
</template>

<style scoped>
.read-state {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-4);
  border-radius: var(--card-radius);
  background: var(--surface);
  text-align: center;
}
.read-state > svg { color: var(--accent); }
.error > svg { color: var(--error); }
p { margin: 0; }
.loading { padding: 0; background: transparent; color: var(--muted); }
.skeletons {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--space-5);
}
.skeleton {
  overflow: hidden;
  background: var(--surface);
  border-radius: var(--card-radius);
}
.preview, .lines, .lines::after { background: var(--elevated); }
.preview { aspect-ratio: 16 / 10; }
.lines {
  margin: var(--space-4) var(--space-4) var(--space-12);
  width: 70%;
  height: 1rem;
  border-radius: var(--radius);
}
.lines::after {
  content: "";
  display: block;
  width: 60%;
  height: .75rem;
  transform: translateY(1.5rem);
  border-radius: inherit;
}
.detail .preview { aspect-ratio: 16 / 9; }
.compact { padding: var(--space-3); gap: var(--space-2); }
.compact .preview { display: none; }
.compact .lines { margin-block: var(--space-3) var(--space-10); }
@media (prefers-reduced-motion: no-preference) {
  .skeleton { animation: pulse 1.5s ease-in-out infinite alternate; }
  @keyframes pulse { to { opacity: .58; } }
}
</style>
