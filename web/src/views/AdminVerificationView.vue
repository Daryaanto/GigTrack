<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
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
  <section>
    <h1>Administrator verification</h1>
    <p v-if="status === 'checking'" role="status">Checking administrator access…</p>
    <p v-else-if="status === 'verified'" role="status">The server confirmed administrator access.</p>
    <p v-else-if="status === 'forbidden'" role="alert">The server denied administrator access.</p>
    <p v-else-if="status === 'session'" role="alert">Sign out and sign in again to verify your session.</p>
    <p v-else role="alert">Could not verify administrator access. Try again later.</p>
    <RouterLink to="/">Return home</RouterLink>
  </section>
</template>

<style scoped>
a {
  color: inherit;
}
</style>
