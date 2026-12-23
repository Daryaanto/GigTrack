<script setup>
import { useThemeStore } from './stores/theme.js'

const store = useThemeStore()
</script>

<template>
  <div :data-theme="store.theme">
    <nav>
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/about">About</RouterLink>
      <RouterLink to="/artists">Artists</RouterLink>
      <RouterLink to="/events">Events</RouterLink>
      <RouterLink to="/tickets">Tickets</RouterLink>
    </nav>
    <button type="button" @click="store.toggleTheme()">
      Switch to {{ store.theme === 'light' ? 'dark' : 'light' }}
    </button>
    <main>
      <RouterView />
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

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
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
