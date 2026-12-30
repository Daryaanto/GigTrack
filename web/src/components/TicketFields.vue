<script setup>
import RelationshipPicker from './RelationshipPicker.vue'

defineProps({ draft: Object, options: Object, errors: Object })
const emit = defineEmits(['retry', 'touch'])
</script>

<template>
  <RelationshipPicker :error="errors.eventId" @touch="emit('touch', 'eventId')"
    events :options="options" :model-value="draft.eventId ? [draft.eventId] : []"
    @update:model-value="draft.eventId = $event[0] ?? ''" @retry="$emit('retry')" />
  <label for="ticket-price">Price</label>
  <input id="ticket-price" v-model="draft.price" name="price" type="number" step="any"
    min="0" inputmode="decimal" required
    :aria-invalid="!!errors.price" :aria-describedby="errors.price ? 'price-error' : 'price-hint'"
    @blur="emit('touch', 'price')">
  <p v-if="errors.price" id="price-error" class="field-error">{{ errors.price }}</p>
  <small v-else id="price-hint" class="muted">Enter a number greater than zero. Decimals are allowed.</small>
</template>
