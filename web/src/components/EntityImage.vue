<script setup>
import { computed, ref, useId, watch } from 'vue'
import '../styles/artwork.css'

const props = defineProps({
  entity: { type: String, required: true, validator: value => ['artist', 'event'].includes(value) },
  id: { type: String, required: true },
  variant: { type: String, default: 'card', validator: value => ['card', 'detail', 'panorama', 'auth'].includes(value) },
  src: String,
  alt: { type: String, default: '' },
  loading: { type: String, default: 'lazy', validator: value => ['lazy', 'eager'].includes(value) },
})
const uid = useId()
const pattern = computed(() => {
  let hash = 0
  for (const char of props.id) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0
  return hash % 3
})
const identity = computed(() => JSON.stringify([props.entity, props.id, props.src]))
const image = ref(null)
const status = ref()
watch(identity, () => { status.value = props.src ? 'loading' : 'fallback' }, { immediate: true })
function settle(event) {
  if (event.target !== image.value || status.value !== 'loading') return
  status.value = event.type === 'load' ? 'loaded' : 'fallback'
}

function amplitude(i) {
  return 5 + Math.abs(Math.sin(i * 1.8) * Math.cos(i * .36)) * (110 - Math.abs(i - 25) * 4)
}
</script>

<template>
  <div class="artwork" :class="[entity, variant]" :data-pattern="pattern" :data-state="status"
    :role="alt ? 'img' : undefined" :aria-label="alt || undefined" :aria-hidden="!alt || undefined">
    <svg v-if="status !== 'loaded'" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice"
      aria-hidden="true" focusable="false">
      <defs>
        <linearGradient :id="uid + '-ink'" x2="1" y2="1">
          <stop stop-color="var(--ice)" />
          <stop offset=".52" stop-color="var(--beam)" />
          <stop offset="1" stop-color="var(--violet)" />
        </linearGradient>
        <linearGradient :id="uid + '-ray'" x2="0" y2="1">
          <stop stop-color="var(--ice)" stop-opacity=".85" />
          <stop offset="1" stop-color="var(--beam)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g v-if="entity === 'artist'" :stroke="'url(#' + uid + '-ink)'" fill="none">
        <g v-if="pattern === 0" transform="translate(240 180)">
          <circle r="144" fill="var(--night)" stroke-width="2" />
          <circle v-for="i in 26" :key="i" :r="44 + i * 3.7" :opacity="i % 6 ? .36 : .9" />
          <circle r="39" :fill="'url(#' + uid + '-ink)'" />
          <circle r="8" fill="var(--night)" />
          <ellipse rx="227" ry="64" transform="rotate(-36)" stroke-width="2" />
          <circle cx="92" cy="-106" r="7" fill="var(--ice)" />
        </g>
        <g v-else-if="pattern === 1" transform="translate(240 180) rotate(-16)">
          <ellipse v-for="i in 36" :key="i" :rx="154 - i * 2.3" :ry="104 - i * 2.4"
            :transform="'rotate(' + i * 4 + ') translate(' + i * 1.45 + ' 0)'" stroke-width="2" />
        </g>
        <g v-else transform="translate(240 180) rotate(-14)">
          <circle v-for="i in 5" :key="i" :r="110 + i * 16" opacity=".36" />
          <path v-for="i in 49" :key="i" :d="'M' + (i - 25) * 7 + ' ' + -amplitude(i) + 'v' + amplitude(i) * 2"
            stroke="var(--ice)" stroke-width="4" stroke-linecap="round" />
        </g>
      </g>
      <g v-else>
        <circle :cx="[300, 240, 178][pattern]" cy="173" :r="[75, 100, 58][pattern]"
          :fill="'url(#' + uid + '-ink)'" />
        <g :fill="'url(#' + uid + '-ray)'" style="mix-blend-mode: screen">
          <path v-for="i in 7" :key="i" d="M-2 0H2L58 360H-58Z"
            :transform="'translate(' + (i * 74 - 56) + ' 0) rotate(' + (i - 4) * [14, -8, 6][pattern] + ')'" />
        </g>
        <path v-for="i in 7" :key="i" :d="'M0 ' + (230 + i * i * 2.5) + 'h480'"
          stroke="var(--night)" :stroke-width="i * 1.5" />
        <g fill="var(--night)">
          <path d="M0 278Q240 246 480 278V360H0Z" />
          <path v-for="i in 34" :key="i" d="M-10 30Q-12 9 -4 7A7 7 0 1 1 4 7Q12 10 10 30Z"
            :transform="'translate(' + (i * 15 - 20) + ' ' + (263 + 10 * Math.sin(i * 4)) + ')'" />
          <path d="M102 283L75 233L77 219L82 220L85 234L118 276M341 283L367 240L368 224L374 224L376 244L360 287" />
        </g>
        <g stroke="var(--ice)" opacity=".6">
          <path v-for="i in 12" :key="i" :d="'M' + (i * 48 - 72) + ' 0L' + (pattern === 1 ? 240 : 570 - i * 48) + ' 255'" />
        </g>
      </g>
    </svg>
    <img v-if="status !== 'fallback'" :key="identity" ref="image" :src="src" alt="" :loading="loading"
      @load="settle" @error="settle">
  </div>
</template>
