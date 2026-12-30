<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CircleUserRound, Menu, Moon, Sun, X } from 'lucide-vue-next'
import BrandMark from './BrandMark.vue'
import { useAuthStore } from '../stores/auth.js'
import { useThemeStore } from '../stores/theme.js'

const auth = useAuthStore()
const theme = useThemeStore()
const route = useRoute()
const bar = ref(null)
const menu = ref(null)
const narrow = window.matchMedia?.('(max-width: 64rem)')
const mobileLinks = ref(null)
const compact = ref(false)

// Move the same links after the top row so visual and keyboard order agree.
async function arrange() {
  const focused = document.activeElement
  const onMenu = focused === menu.value
  const onLink = focused?.closest('#primary')
  compact.value = narrow.matches
  if (open.value === 'menu') open.value = ''
  await nextTick()
  if (!bar.value || !(onMenu || onLink)) return
  if (compact.value) menu.value.focus()
  else (onLink ? focused : bar.value.querySelector('nav a')).focus()
}
const account = ref(null)
const open = ref('')
const admin = computed(() => auth.admin && !auth.rolePending)
const themeLabel = computed(() => theme.theme === 'dark' ? 'Switch to light' : 'Switch to dark')
const links = computed(() => {
  const items = ['Home', 'About']
  if (auth.signedIn) {
    items.push('Dashboard', 'Artists', 'Events', 'Tickets')
    if (admin.value) items.push('Admin')
  } else if (auth.ready) items.push('Login', 'Register')
  return items
})

function dismiss() {
  if (!open.value) return
  const trigger = open.value === 'account' ? account : menu
  open.value = ''
  trigger.value?.focus()
}
function outside(event) {
  if (!bar.value.contains(event.target)) open.value = ''
}
function navigate() {
  open.value = ''
  document.getElementById('main')?.focus()
}
function select(event) {
  const link = event.target.closest('a')
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (link.getAttribute('href') === route.fullPath) navigate()
  else open.value = ''
}
watch(() => route.fullPath, navigate, { flush: 'post' })
watch(() => auth.user?.uid, () => { open.value = '' })
onMounted(() => {
  if (narrow) {
    arrange()
    narrow.addEventListener('change', arrange)
  }
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
})
onUnmounted(() => {
  narrow?.removeEventListener('change', arrange)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
})
</script>

<template>
  <header ref="bar" @keydown.esc="dismiss" @click="select">
    <div class="container bar">
      <RouterLink class="logo" to="/" aria-label="GigTrack home"><BrandMark /></RouterLink>
      <Teleport :to="mobileLinks" :disabled="!compact">
        <button ref="menu" type="button" class="menu" aria-label="Navigation"
          aria-controls="primary" :aria-expanded="open === 'menu'"
          @click="open = open === 'menu' ? '' : 'menu'">
          <component :is="open === 'menu' ? X : Menu" aria-hidden="true" />
        </button>
        <nav id="primary" aria-label="Main" :class="{ expanded: open === 'menu' }">
          <RouterLink v-for="label in links" :key="label" :to="label === 'Home' ? '/' : '/' + label.toLowerCase()"
            :class="{ section: route.name?.startsWith(label.toLowerCase() + '-'),
              'button primary': label === 'Register' }">{{ label }}</RouterLink>
        </nav>
      </Teleport>
      <button type="button" class="theme" :title="themeLabel" @click="theme.toggleTheme()">
        <component :is="theme.theme === 'dark' ? Sun : Moon" :size="20" aria-hidden="true" />
        <span class="sr-only">{{ themeLabel }}</span>
      </button>
      <template v-if="auth.signedIn">
        <button ref="account" type="button" aria-label="Account" aria-controls="account"
          :aria-expanded="open === 'account'" @click="open = open === 'account' ? '' : 'account'">
          <CircleUserRound aria-hidden="true" />
        </button>
        <div v-show="open === 'account'" class="account" id="account">
          <strong>{{ auth.user.email }}</strong>
          <span class="muted">{{ auth.rolePending ? 'Checking role…' : admin ? 'Administrator' : 'Regular user' }}</span>
          <RouterLink v-if="admin" to="/admin">Admin</RouterLink>
          <button type="button" @click="theme.toggleTheme()">{{ themeLabel }}</button>
          <button type="button" class="logout" :disabled="auth.pending" @click="dismiss(); auth.logout()">Sign out</button>
        </div>
      </template>
      <div ref="mobileLinks" class="mobile-links"></div>
    </div>
  </header>
</template>

<style scoped>
header { width: 100%; border-bottom: 1px solid var(--border); background: var(--surface); }
.bar, nav, nav a, button, .account a {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.bar { position: relative; min-height: 4.75rem; }
.logo { text-decoration: none; margin-right: var(--space-6); }
nav { flex: 1; }
nav a, button, .account a {
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-radius: var(--radius);
  color: var(--muted);
  background: transparent;
  text-decoration: none;
  font-size: var(--small);
  font-weight: 600;
  cursor: pointer;
  transition: color var(--duration), background-color var(--duration);
}
nav a[href="/login"] { margin-left: auto; }
nav a:hover, button:hover, .account a:hover { background: var(--elevated); color: var(--text); }
nav a:is([aria-current], .section):not(.primary), button[aria-expanded="true"] {
  color: var(--accent);
  background: var(--elevated);
}
nav a:is([aria-current], .section) { box-shadow: inset 0 -3px var(--secondary); }
nav a.primary { color: var(--on-action); background: var(--action); }
nav a.primary:hover { background: var(--action-hover); }
.mobile-links { display: contents; }
.bar > button, .mobile-links > button { justify-content: center; padding: 0; width: 2.75rem; }
.account {
  position: absolute;
  top: calc(100% + var(--space-2));
  right: var(--gutter);
  z-index: 10;
  display: grid;
  width: min(19rem, 100% - 2 * var(--gutter));
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--card-radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  font-size: var(--small);
}
.account span { margin-bottom: var(--space-3); }
.logout { color: var(--error); }
.menu { display: none; }
@media (max-width: 64rem) {
  .bar { flex-wrap: wrap; min-height: 4rem; padding-block: var(--space-2); }
  .logo { margin-right: auto; }
  .menu { display: flex; }
  nav { display: none; flex: 0 0 100%; }
  nav.expanded { display: grid; margin-top: var(--space-2); }
  nav a[href="/login"] { margin-left: 0; }
}
@media (max-width: 23rem) {
  .logo :deep(.brand) { font-size: 1.125rem; gap: var(--space-1); }
  .logo :deep(img) { width: 32px; height: 32px; }
}
</style>
