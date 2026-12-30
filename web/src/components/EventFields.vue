<script setup>
import { ref } from 'vue'
import RelationshipPicker from './RelationshipPicker.vue'

const props = defineProps({ draft: Object, options: Object, errors: Object })
const emit = defineEmits(['retry', 'touch'])
const reset = ref(false)
const pickerKey = ref(0)

function changeType(event) {
  // Only an explicit switch of selection mode should clear the user's search.
  pickerKey.value++
  const draft = props.draft
  draft.type = event.target.value
  reset.value = draft.type === 'concert' && draft.artistIds.length > 1
  if (reset.value) draft.artistIds = []
  emit('touch', 'type')
  emit('touch', 'artistIds')
}
</script>

<template>
  <label for="venue">Venue</label>
  <input id="venue" v-model="draft.venue" name="venue" type="text" required
    :aria-invalid="!!errors.venue" :aria-describedby="errors.venue ? 'venue-error' : undefined"
    @blur="emit('touch', 'venue')">
  <p v-if="errors.venue" id="venue-error" class="field-error">{{ errors.venue }}</p>
  <label for="event-type">Event type</label>
  <select id="event-type" name="type" :value="draft.type" required @change="changeType"
    :aria-invalid="!!errors.type" :aria-describedby="errors.type ? 'type-error' : undefined"
    @blur="emit('touch', 'type')">
    <option value="concert">Concert</option>
    <option value="festival">Festival</option>
  </select>
  <p v-if="errors.type" id="type-error" class="field-error">{{ errors.type }}</p>
  <label for="event-date">Date</label>
  <input id="event-date" v-model="draft.date" name="date" type="date" required max="9999-12-31"
    :aria-invalid="!!errors.date" :aria-describedby="errors.date ? 'date-error' : undefined"
    @blur="emit('touch', 'date')">
  <p v-if="errors.date" id="date-error" class="field-error">{{ errors.date }}</p>
  <p v-if="reset && !draft.artistIds.length" class="reset" role="status">Festival lineup cleared. Choose the concert artist.</p>
  <RelationshipPicker :error="errors.artistIds" @touch="emit('touch', 'artistIds')"
    :key="pickerKey" v-model="draft.artistIds" :options="options"
    :multiple="draft.type === 'festival'" @retry="$emit('retry')" />
</template>

<style scoped>
.reset {
  margin: var(--space-2) 0 0;
  padding-inline-start: var(--space-3);
  border-inline-start: var(--space-1) solid var(--secondary);
}
</style>
