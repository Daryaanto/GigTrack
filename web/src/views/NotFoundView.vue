<script setup>
import { ArrowLeft } from 'lucide-vue-next'
import BrandMark from '../components/BrandMark.vue'
</script>

<template>
  <section class="recovery">
    <BrandMark />
    <span class="code">404</span>
    <h1>Page not found</h1>
    <p class="muted">Check the address or head back to the home page.</p>
    <RouterLink class="button primary" to="/">
      <ArrowLeft :size="18" aria-hidden="true" /> Return home
    </RouterLink>
  </section>
</template>
