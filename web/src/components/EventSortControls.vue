<script setup>
import { computed, nextTick, ref } from 'vue'
import { ArrowDown, ArrowUp, ChevronDown, ListOrdered, Plus, RotateCcw, X } from 'lucide-vue-next'
import { eventSortFields } from '../eventSort.js'
import { useCatalogStore } from '../stores/catalog.js'

const catalog = useCatalogStore()
const panel = ref(null)
const addButton = ref(null)
const summary = computed(() => catalog.eventSort.map(({ field, direction }) => {
  const option = eventSortFields[field]
  return option.label + ' · ' + option.directions[direction]
}).join(' → ') || 'Newest first')
const unusedFields = computed(() => Object.keys(eventSortFields).filter(field =>
  !catalog.eventSort.some(criterion => criterion.field === field)))

function change(index, criterion) {
  const criteria = [...catalog.eventSort]
  criteria[index] = criterion
  catalog.setEventSort(criteria)
}

async function focus(index, control = 'field') {
  await nextTick()
  const row = panel.value?.querySelectorAll('[data-sort-row]')[index]
  const next = row?.querySelector('[data-sort-control="' + control + '"]:enabled') ??
    row?.querySelector('select')
  next?.focus()
}

function add() {
  const [field] = unusedFields.value
  if (!field) return
  const index = catalog.eventSort.length
  catalog.setEventSort([...catalog.eventSort, { field, direction: 'asc' }])
  focus(index)
}

async function remove(index) {
  const criteria = catalog.eventSort.filter((_, position) => position !== index)
  catalog.setEventSort(criteria)
  if (criteria.length) return focus(Math.min(index, criteria.length - 1))
  await nextTick()
  addButton.value?.focus()
}

function move(index, offset, control) {
  const criteria = [...catalog.eventSort]
  const target = index + offset
  const [criterion] = criteria.splice(index, 1)
  criteria.splice(target, 0, criterion)
  catalog.setEventSort(criteria)
  focus(target, control)
}
</script>

<template>
  <details ref="panel" class="sort-panel" open>
    <summary>
      <ListOrdered aria-hidden="true" :size="20" />
      <span>Sort events</span>
      <span class="configuration">{{ summary }}</span>
      <ChevronDown class="chevron" aria-hidden="true" :size="18" />
    </summary>
    <fieldset v-for="({ field, direction }, index) in catalog.eventSort" :key="index"
      class="sort-row" data-sort-row>
      <legend>{{ index + 1 }}. {{ index === 0 ? 'Sort by' : 'Then by' }}</legend>
      <label>
        Field
        <select :id="'event-sort-field-' + index" :aria-label="'Field for criterion ' + (index + 1)"
          :value="field" data-sort-control="field"
          @change="change(index, { field: $event.target.value, direction: 'asc' })">
          <template v-for="(option, key) in eventSortFields" :key="key">
            <option v-if="key === field || unusedFields.includes(key)" :value="key">{{ option.label }}</option>
          </template>
        </select>
      </label>
      <label>
        Direction
        <select :id="'event-sort-direction-' + index" :aria-label="'Direction for criterion ' + (index + 1)"
          :value="direction" @change="change(index, { field, direction: $event.target.value })">
          <option v-for="(label, value) in eventSortFields[field].directions" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>
      <div class="sort-actions">
        <button type="button" class="button" data-sort-control="up" :disabled="index === 0"
          title="Move up" :aria-label="'Move up criterion ' + (index + 1)" @click="move(index, -1, 'up')">
          <ArrowUp aria-hidden="true" :size="18" />
        </button>
        <button type="button" class="button" data-sort-control="down" :disabled="index === catalog.eventSort.length - 1"
          title="Move down" :aria-label="'Move down criterion ' + (index + 1)" @click="move(index, 1, 'down')">
          <ArrowDown aria-hidden="true" :size="18" />
        </button>
        <button type="button" class="button remove"
          :aria-label="'Remove criterion ' + (index + 1)" @click="remove(index)">
          <X aria-hidden="true" :size="18" /><span>Remove</span>
        </button>
      </div>
    </fieldset>
    <div class="sort-actions footer">
      <button ref="addButton" type="button" class="button" :disabled="!unusedFields.length" @click="add">
        <Plus aria-hidden="true" :size="18" /><span>Add criterion</span>
      </button>
      <button type="button" class="button reset" @click="catalog.resetEventSort()">
        <RotateCcw aria-hidden="true" :size="16" /><span>Reset sorting</span>
      </button>
    </div>
  </details>
</template>

<style scoped>
.sort-panel {
  background: var(--surface);
  border-radius: var(--card-radius);
  padding-inline: var(--space-5);
  font-size: var(--small);
}
summary {
  display: grid;
  grid-template-columns: auto auto 1fr auto;
  align-items: center;
  gap: var(--space-3);
  padding-block: var(--space-4);
  cursor: pointer;
  list-style: none;
  font-weight: 700;
}
summary::-webkit-details-marker { display: none; }
summary svg, legend { color: var(--accent); }
.configuration {
  font-weight: 500;
  color: var(--muted);
  text-wrap: pretty;
}
.chevron { transition: transform var(--duration); }
[open] .chevron { transform: rotate(180deg); }
.sort-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: var(--space-3);
  margin: 0;
  border: 0;
  border-top: 1px solid var(--border);
  padding: var(--space-2) 0 var(--space-4);
}
legend {
  padding: 0 var(--space-3) 0 0;
  font-weight: 700;
}
label { display: grid; min-width: 0; gap: var(--space-1); color: var(--muted); }
select { width: 100%; background-color: var(--background); cursor: pointer; }
.sort-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.button { font-size: var(--small); }
[data-sort-control]:is(button) { width: 2.75rem; padding: 0; }
.remove:enabled:hover { color: var(--error); }
.footer { padding-bottom: var(--space-5); }
.reset { border-color: transparent; color: var(--accent); }
@media (max-width: 44rem) {
  .sort-panel { padding-inline: var(--space-4); }
  summary { grid-template-columns: auto 1fr auto; gap: var(--space-2); }
  .configuration { grid-area: 2 / 1 / 3 / -1; }
  .sort-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sort-row .sort-actions { grid-column: 1 / -1; }
  select { font-size: 1rem; }
}
@media (max-width: 28rem) {
  .sort-row { grid-template-columns: minmax(0, 1fr); }
  .remove, .footer button { flex: 1 1 auto; }
  .footer button { padding-inline: var(--space-2); }
}
</style>
