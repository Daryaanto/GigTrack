<template>
  <span class="brand">
    <img :src="'/gigtrack.svg'" alt="" width="40" height="40">
    <span>Gig<span>Track</span></span>
  </span>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text);
  font: 700 1.5rem/1 var(--font-display);
  letter-spacing: -.055em;
  vertical-align: middle;
}
.brand span span { color: var(--accent); }
</style>
