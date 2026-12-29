<script setup>
import { useThemeStore } from './stores/theme.js'
import { computed, onUnmounted, watch } from 'vue'
import { useCatalogStore } from './stores/catalog.js'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { accessRedirect } from './router.js'
import AppNavbar from './components/AppNavbar.vue'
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

</script>

<template>
  <div :data-theme="store.theme">
    <a class="skip" href="#main">Skip to content</a>
    <AppNavbar />
    <div v-if="auth.signedIn" class="feedback container">
      <span v-if="auth.error === 'auth-failed'" role="alert">Could not sign out. Try again.</span>
      <span v-if="catalog.unavailable" role="status">
        Live updates unavailable.
        <button class="button" type="button" @click="catalog.startRealtime">Retry live updates</button>
      </span>
    </div>
    <main class="container" id="main" tabindex="-1">
      <RouterView v-if="visible" :key="formKey ?? (route.meta.requiresAuth ? auth.generation : undefined)" />
    </main>
    <footer class="container">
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
  align-items: center;
  box-sizing: border-box;
  min-height: 100vh;
  gap: var(--space-6);
}

.feedback:empty { display: none; }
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
