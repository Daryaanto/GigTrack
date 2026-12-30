<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { ArrowLeft, Shield, ShieldAlert, ShieldCheck } from 'lucide-vue-next'
import ReadState from '../components/ReadState.vue'
import { apiGet } from '../api.js'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const controller = new AbortController()
const status = ref('checking')

onMounted(async () => {
  const result = await apiGet(auth, 'admin', { signal: controller.signal })
  if (controller.signal.aborted || !auth.admin || result.kind === 'cancelled') return
  if (result.kind === 'success') {
    status.value = result.data?.admin === true ? 'verified' : 'error'
  } else {
    status.value = result.kind
  }
})

onUnmounted(() => controller.abort())
</script>

<template>
  <section class="verification" :class="status">
    <component :is="status === 'checking' ? Shield : status === 'verified' ? ShieldCheck : ShieldAlert"
      class="shield" :size="48" aria-hidden="true" />
    <h1>Administrator verification</h1>
    <ReadState v-if="status === 'checking'" variant="compact" kind="loading" message="Checking administrator access…" />
    <template v-else-if="status === 'verified'">
      <p role="status">The server confirmed administrator access.</p>
      <p class="muted">You can add, edit and delete catalog records from the Artists, Events and Tickets pages.</p>
    </template>
    <p v-else-if="status === 'forbidden'" role="alert">The server denied administrator access.</p>
    <p v-else-if="status === 'session'" role="alert">Sign out and sign in again to verify your session.</p>
    <p v-else role="alert">Could not verify administrator access. Try again later.</p>
    <RouterLink class="button" to="/"><ArrowLeft :size="18" aria-hidden="true" /><span>Return home</span></RouterLink>
  </section>
</template>

<style scoped>
.verification {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  max-width: 39rem;
  margin: var(--space-8) auto;
  padding: clamp(var(--space-5), 5vw, var(--space-12));
  background: var(--surface);
  border-radius: var(--card-radius);
  text-align: center;
}
.shield, [role="alert"] { color: var(--error); }
.checking .shield { color: var(--accent); }
.verified .shield, .verified [role="status"] { color: var(--success); }
h1, p { margin: 0; }
.button { margin-top: var(--space-3); }
.read-state { width: 100%; }
</style>
