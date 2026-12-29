<script setup>
import { useThemeStore } from './stores/theme.js'
import { computed, onUnmounted, watch } from 'vue'
import { useCatalogStore } from './stores/catalog.js'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { accessRedirect } from './router.js'
import BrandMark from './components/BrandMark.vue'

const store = useThemeStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const titles = {
  '/': 'Home', '/about': 'About', '/dashboard': 'Dashboard', '/admin': 'Admin',
  '/login': 'Login', '/register': 'Register', '/access-denied': 'Access denied',
}
for (const resource of ['Artist', 'Event', 'Ticket']) {
  const path = '/' + resource.toLowerCase() + 's'
  titles[path] = resource + 's'
  titles[path + '/:id'] = resource + ' details'
  titles[path + '/actions/new'] = 'Add ' + resource.toLowerCase()
  titles[path + '/:id/edit'] = 'Edit ' + resource.toLowerCase()
}
watch(() => route.matched.at(-1)?.path, path => {
  document.title = (titles[path] ?? 'Page not found') + ' | GigTrack'
}, { immediate: true })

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
    <a class="skip" href="#main">Skip to content</a>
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
    <main id="main" tabindex="-1">
      <RouterView v-if="visible" :key="formKey ?? (route.meta.requiresAuth ? auth.generation : undefined)" />
    </main>
    <footer>
      <RouterLink class="home" to="/" aria-label="GigTrack home"><BrandMark /></RouterLink>
      <RouterLink to="/about">About GigTrack</RouterLink>
    </footer>
  </div>
</template>

<style scoped>
:global(body) {
  margin: 0;
}

[data-theme] {
  display: flex;
  flex-direction: column;
  align-items: start;
  box-sizing: border-box;
  min-height: 100vh;
  padding: 1rem;
}

main, footer { width: 100%; }
main { flex: 1; }
.skip {
  position: absolute;
  inset: var(--space-2) auto auto var(--space-2);
  z-index: 20;
  padding: var(--space-3);
  background: var(--surface);
}
.skip:not(:focus) { transform: translateY(-150%); }
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-top: var(--space-12);
  padding-block: var(--space-6);
  border-top: 1px solid var(--border);
  font-size: var(--small);
}
.home { text-decoration: none; }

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

<style>
.recovery {
  display: grid;
  justify-items: center;
  gap: var(--space-5);
  margin: var(--space-12) auto;
  padding: var(--space-12) var(--gutter);
  max-width: 40rem;
  border-radius: var(--card-radius);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--primary) 16%, transparent), transparent 70%), var(--surface);
  text-align: center;
}
.recovery :is(h1, p) { margin: 0; }
.recovery .code {
  color: var(--secondary);
  font: 700 var(--hero)/1 var(--font-display);
}
</style>
