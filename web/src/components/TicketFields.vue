<script setup>
import RelationshipPicker from './RelationshipPicker.vue'

defineProps({ draft: Object, options: Object })
defineEmits(['retry'])
</script>

<template>
  <RelationshipPicker events :options="options" :model-value="draft.eventId ? [draft.eventId] : []"
    @update:model-value="draft.eventId = $event[0] ?? ''" @retry="$emit('retry')" />
  <label for="ticket-price">Price</label>
  <input id="ticket-price" v-model="draft.price" name="price" type="number" step="any"
    min="0" inputmode="decimal" required>
</template>
