<script setup>
import { useThemeStore } from './stores/theme.js'
import { computed, onUnmounted, watch } from 'vue'
import { useCatalogStore } from './stores/catalog.js'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { accessRedirect } from './router.js'

const store = useThemeStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
void auth.initialize()
const catalog = useCatalogStore()
watch([() => auth.ready, () => auth.generation, () => auth.user?.uid], () => {
  if (auth.ready && auth.signedIn) catalog.startRealtime()
  else catalog.stopRealtime()
}, { immediate: true })
onUnmounted(catalog.stopRealtime)

const formKey = computed(() => route.meta.catalogForm ? JSON.stringify([
  auth.generation, route.name, route.params.id
]) : undefined)
const authorizedForm = computed(previous => {
  if (!formKey.value || !auth.signedIn) return
  if (auth.rolePending) return previous === formKey.value ? previous : undefined
  if (auth.admin) return formKey.value
})
const visible = computed(() => route.meta.catalogForm ? !!authorizedForm.value :
  (!route.meta.requiresAuth || auth.signedIn) &&
  (!route.meta.requiresAdmin || (auth.admin && !auth.rolePending)))

watch(() => [route.fullPath, auth.ready, auth.signedIn, auth.rolePending, auth.admin], () => {
  if (!auth.ready || auth.rolePending) return
  const destination = accessRedirect(router, route, auth)
  if (destination) void router.replace(destination)
}, { immediate: true })

async function logout() {
  await auth.logout()
}
</script>

<template>
  <div :data-theme="store.theme">
    <nav>
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/about">About</RouterLink>
      <template v-if="auth.signedIn">
        <RouterLink to="/dashboard">Dashboard</RouterLink>
        <RouterLink to="/artists">Artists</RouterLink>
        <RouterLink to="/events">Events</RouterLink>
        <RouterLink to="/tickets">Tickets</RouterLink>
        <RouterLink v-if="auth.admin && !auth.rolePending" to="/admin">Admin</RouterLink>
      </template>
      <template v-else-if="auth.ready">
        <RouterLink to="/login">Login</RouterLink>
        <RouterLink to="/register">Register</RouterLink>
      </template>
    </nav>
    <button type="button" @click="store.toggleTheme()">
      Switch to {{ store.theme === 'light' ? 'dark' : 'light' }}
    </button>
    <div v-if="auth.signedIn" class="account">
      <span>{{ auth.user.email }}</span>
      <button type="button" :disabled="auth.pending" @click="logout">Sign out</button>
      <span v-if="auth.error === 'auth-failed'" role="alert">Could not sign out. Try again.</span>
      <span v-if="catalog.unavailable" role="status">
        Live updates unavailable.
        <button type="button" @click="catalog.startRealtime">Retry live updates</button>
      </span>
    </div>
    <main>
      <RouterView v-if="visible" :key="formKey ?? (route.meta.requiresAuth ? auth.generation : undefined)" />
    </main>
  </div>
</template>

<style scoped>
:global(body) {
  margin: 0;
}

[data-theme] {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 1rem;
  color: #172033;
  background: #fff;
}

[data-theme="dark"] {
  color: #f1f5f9;
  background: #172033;
}

nav, .account {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
  align-items: center;
  overflow-wrap: anywhere;
}

.account {
  margin-top: 1rem;
}

nav a,
button {
  color: inherit;
}

nav a[aria-current="page"] {
  font-weight: bold;
}

button {
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
  padding: 0.4rem 0.75rem;
  cursor: pointer;
}

:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
</style>
