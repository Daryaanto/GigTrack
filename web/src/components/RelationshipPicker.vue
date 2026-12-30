<script setup>
import { computed, ref, watch } from 'vue'
import { Plus, Search, X } from 'lucide-vue-next'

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
  <div class="picker" role="group" aria-labelledby="picker-title">
    <strong id="picker-title">{{ events ? 'Ticket event' : multiple ? 'Festival lineup' : 'Concert artist' }}</strong>
    <p v-if="options.kind === 'loading'" role="status">Loading {{ entity }}s…</p>
    <template v-else-if="options.kind !== 'list'">
      <p v-if="options.kind === 'session'" role="alert">Sign out and sign in again.</p>
      <p v-else role="alert">Could not load {{ entity }}s.</p>
      <button class="button" type="button" @click="$emit('retry')">Retry</button>
    </template>
    <template v-else>
      <p v-if="!labels.size" role="status">No {{ entity }}s available. Add an {{ entity }} first.</p>
      <small v-if="multiple" class="muted" id="lineup-hint">Add at least two different artists, one at a time.</small>
      <label for="relationship-search">Search {{ entity }}s</label>
      <div class="search">
        <Search :size="18" aria-hidden="true" />
        <input id="relationship-search" v-model="search" type="search" @keydown.enter.prevent
          :placeholder="events ? 'Name, date or venue' : 'Artist name'">
      </div>
      <label for="relationship">{{ events ? 'Event' : 'Artist' }}</label>
      <select id="relationship" :value="current || ''" :required="!multiple" @change="select"
        :aria-invalid="!!error" :aria-describedby="error ? 'relationship-error' : multiple ? 'lineup-hint' : undefined"
        @blur="!multiple && emit('touch')">
        <option value="">Choose an {{ entity }}</option>
        <option v-if="!multiple && current && !matches.some(([id]) => id === current)" :value="current">
          {{ labels.get(current) || 'Unavailable ' + entity }}
        </option>
        <option v-for="[id, label] in matches" :key="id" :value="id">{{ label }}</option>
      </select>
      <p v-if="error" id="relationship-error" class="field-error">{{ error }}</p>
      <p v-if="current" class="selection" :class="{ missing: !labels.has(current) }" role="status">
        <small>{{ multiple ? 'Ready to add' : 'Selected ' + entity }}</small>
        <strong>{{ labels.get(current) || 'Unavailable ' + entity }}</strong>
      </p>
      <button v-if="!labels.size || ids.some(id => !labels.has(id))" class="button" type="button" @click="emit('retry')">Retry</button>
      <p v-if="labels.size && !matches.length" role="status">No matching {{ entity }}s available.</p>
      <button v-if="multiple" class="button" type="button" :disabled="!candidate" @click="add">
        <Plus :size="18" aria-hidden="true" /><span>Add artist</span>
      </button>
      <small v-if="multiple" role="status">{{ ids.length }} {{ ids.length === 1 ? 'artist' : 'artists' }} in lineup</small>
      <ul v-if="multiple && ids.length" aria-label="Selected artists">
        <li v-for="(id, index) in ids" :key="index">
          <strong :class="{ missing: !labels.has(id) }">{{ labels.get(id) || 'Unavailable artist' }}</strong>
          <button class="button" type="button" :aria-label="'Remove ' + (labels.get(id) || 'unavailable artist')"
            @click="remove(index)"><X :size="16" aria-hidden="true" /><span>Remove</span></button>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--border);
}
#picker-title { font: 700 var(--card-title)/1.4 var(--font-display); }
.search { position: relative; }
.search svg {
  position: absolute;
  left: var(--space-3);
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}
.search input { padding-left: 2.5rem; }
select { min-width: 0; text-overflow: ellipsis; }
button { justify-self: start; }
p, ul { padding: 0; margin: 0; }
.selection, li {
  background: var(--background);
  padding: var(--space-3);
  border-radius: var(--radius);
  overflow-wrap: anywhere;
}
.selection, ul { display: grid; gap: var(--space-2); }
.selection small { color: var(--accent); }
.missing { color: var(--error); }
li { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
li strong { flex: 1 1 10rem; min-width: 0; }
li button { font-size: var(--small); }
</style>
