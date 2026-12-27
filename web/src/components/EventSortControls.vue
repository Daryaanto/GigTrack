<script setup>
import { computed, nextTick, ref } from 'vue'
import { eventSortFields } from '../eventSort.js'
import { useCatalogStore } from '../stores/catalog.js'

const catalog = useCatalogStore()
const panel = ref(null)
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

function remove(index) {
  const criteria = catalog.eventSort.filter((_, position) => position !== index)
  catalog.setEventSort(criteria)
  focus(Math.min(index, criteria.length - 1))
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
  <fieldset ref="panel" class="sort-panel">
    <legend>Sort events</legend>
    <fieldset v-for="({ field, direction }, index) in catalog.eventSort" :key="index"
      class="sort-row" data-sort-row>
      <legend>{{ index === 0 ? '1. Sort by' : (index + 1) + '. Then by' }}</legend>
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
        <button type="button" data-sort-control="up" :disabled="index === 0"
          :aria-label="'Move up criterion ' + (index + 1)" @click="move(index, -1, 'up')">Move up</button>
        <button type="button" data-sort-control="down" :disabled="index === catalog.eventSort.length - 1"
          :aria-label="'Move down criterion ' + (index + 1)" @click="move(index, 1, 'down')">Move down</button>
        <button type="button" :disabled="catalog.eventSort.length === 1"
          :aria-label="'Remove criterion ' + (index + 1)" @click="remove(index)">Remove</button>
      </div>
    </fieldset>
    <div class="sort-actions">
      <button type="button" :disabled="!unusedFields.length" @click="add">Add criterion</button>
      <button type="button" @click="catalog.resetEventSort()">Reset sorting</button>
    </div>
  </fieldset>
</template>

<style scoped>
.sort-panel, .sort-row {
  min-inline-size: 0;
  margin: 0;
  border: 1px solid currentColor;
  border-radius: .4rem;
  padding: .5rem .75rem .75rem;
}

.sort-panel {
  margin-block: 1rem;
}

legend {
  padding-inline: .25rem;
  font-weight: bold;
}

.sort-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: .5rem;
  margin-block-end: .75rem;
}

label {
  display: grid;
  gap: .2rem;
}

.sort-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
}

select, button {
  max-inline-size: 100%;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: .3rem;
  padding: .45rem .6rem;
}

select { color-scheme: light; }
[data-theme="dark"] select { color-scheme: dark; }
option { background: Canvas; color: CanvasText; }
select, button:enabled { cursor: pointer; }
button:disabled { opacity: .6; }
</style>
