<script setup>
import { computed, nextTick, ref } from 'vue'

const props = defineProps({ resource: String, record: Object, pending: Boolean, error: String, uncertain: Boolean })
const emit = defineEmits(['confirm', 'clear'])
const confirming = ref(false)
const trigger = ref()
const cancel = ref()
const description = computed(() => {
  const row = props.record
  if (props.resource === 'tickets') return 'ticket ' + row.id + ' (price ' + row.price + ')'
  const name = row.name.trim() || row.id
  return props.resource === 'events' ? name + ' · ' + row.date + ' · ' + row.venue : name
})

async function toggle(open) {
  if (props.pending) return
  emit('clear')
  confirming.value = open
  await nextTick()
  if (open) cancel.value?.focus()
  else trigger.value?.focus()
}
</script>

<template>
  <div class="deletion" @keydown.esc="toggle(false)">
    <button v-if="!confirming && !pending" ref="trigger" type="button" @click="toggle(true)">Delete</button>
    <div v-else role="group" :aria-busy="pending" aria-labelledby="delete-question">
      <p id="delete-question">Delete {{ description }}? This cannot be undone.</p>
      <button ref="cancel" :disabled="pending" type="button" @click="toggle(false)">Cancel</button>
      <button type="button" class="danger" :disabled="pending" @click="emit('confirm', record.id)">Confirm delete</button>
    </div>
    <p v-if="pending" role="status">Deleting {{ description }}...</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <RouterLink v-if="uncertain" :to="{ name: resource }">Check {{ resource }} before retrying</RouterLink>
  </div>
</template>

<style scoped>
.deletion { margin-block: 1rem; }
button {
  padding: .5rem .85rem;
  margin: .25rem .5rem .25rem 0;
  border: 1px solid;
  border-radius: .3rem;
  color: inherit;
  background: transparent;
  font: inherit;
  cursor: pointer;
}
.danger { color: white; background: #a12031; }
</style>
