<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({ options: Object, multiple: Boolean, events: Boolean, error: String })
const entity = props.events ? 'event' : 'artist'
const ids = defineModel({ type: Array, required: true })
const emit = defineEmits(['retry', 'touch'])
const search = ref('')
const candidate = ref('')

const labels = computed(() => {
  const rows = props.options.rows ?? []
  const names = new Map()
  for (const row of rows) {
    const title = row.name.trim() || 'Unnamed ' + entity
    const name = props.events ? [title, row.date, row.venue].join(' · ') : title
    if (!names.has(name)) names.set(name, [])
    names.get(name).push(row.id)
  }
  const result = new Map()
  for (const [name, group] of names) {
    for (const id of group) {
      if (!id.trim()) continue
      let length = 4
      while (length < id.length && group.some(other =>
        other !== id && other.slice(-length) === id.slice(-length))) length++
      result.set(id, group.length === 1 ? name : name + ' · ' + id.slice(-length))
    }
  }
  return result
})
const matches = computed(() => {
  const query = search.value.trim().toLowerCase()
  return [...labels.value].filter(([id, label]) =>
    (!props.multiple || !ids.value.includes(id)) && label.toLowerCase().includes(query))
})
const current = computed(() => props.multiple ? candidate.value : ids.value[0])
watch(matches, rows => {
  if (!rows.some(([id]) => id === candidate.value)) candidate.value = ''
})

function select(event) {
  const id = event.target.value
  if (props.multiple) candidate.value = id
  else {
    ids.value = id ? [id] : []
    emit('touch')
  }
}

function add() {
  if (!candidate.value || !matches.value.some(([id]) => id === candidate.value)) return
  ids.value = [...ids.value, candidate.value]
  emit('touch')
  candidate.value = ''
  search.value = ''
}

function remove(index) {
  ids.value = ids.value.filter((_, i) => i !== index)
  emit('touch')
}
</script>

<template>
  <p v-if="options.kind === 'loading'" role="status">Loading {{ entity }}s…</p>
  <template v-else-if="options.kind !== 'list' || !labels.size">
    <p v-if="options.kind === 'list'" role="status">No {{ entity }}s available. Add an {{ entity }} first.</p>
    <p v-else-if="options.kind === 'session'" role="alert">Sign out and sign in again.</p>
    <p v-else role="alert">Could not load {{ entity }}s.</p>
    <button type="button" @click="$emit('retry')">Retry</button>
  </template>
  <template v-else>
    <label for="relationship-search">Search {{ entity }}s</label>
    <input id="relationship-search" v-model="search" type="search" @keydown.enter.prevent>
    <label for="relationship">{{ events ? 'Event' : 'Artist' }}</label>
    <select id="relationship" :value="current || ''" :required="!multiple" @change="select"
      :aria-invalid="!!error" :aria-describedby="error ? 'relationship-error' : undefined"
      @blur="!multiple && emit('touch')">
      <option value="">Choose an {{ entity }}</option>
      <option v-if="!multiple && current && !matches.some(([id]) => id === current)" :value="current">
        {{ labels.get(current) || 'Unavailable ' + entity }}
      </option>
      <option v-for="[id, label] in matches" :key="id" :value="id">{{ label }}</option>
    </select>
    <p v-if="error" id="relationship-error" class="field-error">{{ error }}</p>
    <button v-if="ids.some(id => !labels.has(id))" type="button" @click="emit('retry')">Retry</button>
    <p v-if="!matches.length" role="status">No matching {{ entity }}s available.</p>
    <button v-if="multiple" type="button" :disabled="!candidate" @click="add">Add artist</button>
    <ul v-if="multiple && ids.length" aria-label="Selected artists">
      <li v-for="(id, index) in ids" :key="index">
        {{ labels.get(id) || 'Unavailable artist' }}
        <button type="button" :aria-label="'Remove ' + (labels.get(id) || 'unavailable artist')"
          @click="remove(index)">Remove</button>
      </li>
    </ul>
  </template>
</template>

<style scoped>
ul { padding: 0; margin: 0; }
li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; padding: .3rem 0; }
</style>
