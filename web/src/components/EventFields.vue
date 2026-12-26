<script setup>
import { ref } from 'vue'
import RelationshipPicker from './RelationshipPicker.vue'

const props = defineProps({ draft: Object, options: Object })
defineEmits(['retry'])
const reset = ref(false)

function changeType(event) {
  const draft = props.draft
  draft.type = event.target.value
  reset.value = draft.type === 'concert' && draft.artistIds.length > 1
  if (reset.value) draft.artistIds = []
}
</script>

<template>
  <label for="venue">Venue</label>
  <input id="venue" v-model="draft.venue" name="venue" type="text" required>
  <label for="event-type">Event type</label>
  <select id="event-type" name="type" :value="draft.type" required @change="changeType">
    <option value="concert">Concert</option>
    <option value="festival">Festival</option>
  </select>
  <label for="event-date">Date</label>
  <input id="event-date" v-model="draft.date" name="date" type="date" required max="9999-12-31">
  <p v-if="reset && !draft.artistIds.length" role="status">Festival lineup cleared. Choose the concert artist.</p>
  <RelationshipPicker :key="draft.type" v-model="draft.artistIds" :options="options"
    :multiple="draft.type === 'festival'" @retry="$emit('retry')" />
</template>
