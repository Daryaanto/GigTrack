<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({ resource: String, record: Object, pending: Boolean, error: String, uncertain: Boolean })
const emit = defineEmits(['confirm', 'clear', 'interrupted'])
const dialog = ref()
const trigger = ref()
const cancel = ref()
const description = computed(() => {
  const row = props.record
  if (props.resource === 'tickets') return 'ticket ' + row.id + ' (price ' + row.price + ')'
  const name = row.name.trim() || row.id
  return props.resource === 'events' ? name + ' · ' + row.date + ' · ' + row.venue : name
})

function open() {
  if (dialog.value.open) return
  dialog.value.showModal()
  focusFeedback()
}

function dismiss() {
  if (props.pending) return
  dialog.value.close()
  emit('clear')
  trigger.value.focus()
}

function focusFeedback() {
  const panel = dialog.value
  if (!panel?.open) return
  const target = panel.querySelector('[role=alert], [role=status]') ?? cancel.value
  target.focus()
}

function contain(event) {
  const controls = dialog.value.querySelectorAll('button:enabled, a[href]')
  if (!controls.length) return event.preventDefault()
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (event.target === (event.shiftKey ? first : last)) {
    event.preventDefault()
    const target = event.shiftKey ? last : first
    target.focus()
  }
}

// A claim refresh can briefly unmount the dialog while its owner keeps the write.
onMounted(() => {
  if (props.pending || props.error) open()
})
watch(() => [props.pending, props.error], () => nextTick(focusFeedback))
onBeforeUnmount(() => {
  if (!dialog.value.open) return
  dialog.value.close()
  emit('interrupted')
})
</script>

<template>
  <div class="deletion">
    <button ref="trigger" class="button" type="button" aria-haspopup="dialog" :disabled="pending" @click="open">Delete</button>
    <dialog ref="dialog" aria-labelledby="delete-question" aria-describedby="delete-target delete-warning"
      @cancel.prevent="dismiss" @keydown.tab="contain">
      <div class="content">
        <h2 id="delete-question">Delete {{ resource.slice(0, -1) }}?</h2>
        <strong id="delete-target">{{ description }}</strong>
        <p id="delete-warning">This cannot be undone.</p>
        <p v-if="pending" tabindex="-1" role="status">Deleting {{ description }}…</p>
        <p v-if="error" class="feedback" tabindex="-1" role="alert">{{ error }}</p>
        <RouterLink v-if="uncertain" :to="{ name: resource }">Check {{ resource }} before retrying</RouterLink>
        <div class="actions" :aria-busy="pending">
          <button ref="cancel" class="button" autofocus :disabled="pending" type="button" @click="dismiss">Cancel</button>
          <button type="button" class="button danger" :disabled="pending"
            @click="dialog.open && !pending && emit('confirm', record.id)">Confirm delete</button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.deletion { max-width: 100%; }
.deletion > button { color: var(--error); }
dialog {
  width: min(30rem, calc(100% - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: clamp(var(--space-4), 4vw, var(--space-8));
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow);
  overflow-wrap: anywhere;
}
dialog::backdrop { background: var(--overlay); }
.content { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-3); }
h2, p { margin: 0; }
h2 { color: var(--error); }
strong { padding: var(--space-3); background: var(--background); border-radius: var(--radius); }
.actions { justify-content: flex-end; margin-top: var(--space-3); }
@media (max-width: 26rem) {
  .actions button { width: 100%; }
}
</style>
