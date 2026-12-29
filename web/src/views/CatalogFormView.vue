<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useCatalogStore } from '../stores/catalog.js'
import { editable, fieldErrors, submission } from '../catalogForm.js'
import EventFields from '../components/EventFields.vue'
import TicketFields from '../components/TicketFields.vue'
import { useRead } from '../useRead.js'
import { useMutation } from '../useMutation.js'

const props = defineProps({ resource: { type: String, required: true }, id: String })
const { resource, id } = props
const editing = id !== undefined
const title = { artists: 'Artist', events: 'Event', tickets: 'Ticket' }[resource]
const refresh = ref(0)
const parent = { events: 'artists', tickets: 'events' }[resource]
const options = parent ? useRead({ resource: parent }, refresh) : null
const auth = useAuthStore()
const catalog = useCatalogStore()
const router = useRouter()
const { saving, confirmed, error, failureKind, uncertain, clearError, run } = useMutation()
const retry = ref(0)
const draft = ref(editing ? null : editable(resource))
const form = ref()
const summary = ref()
const submitted = ref(false)
const touched = ref({})
const badInput = ref({})
const noChanges = ref(false)
const errors = computed(() => {
  if (!draft.value) return {}
  const issues = fieldErrors(resource, draft.value, options?.value)
  if (badInput.value.price) issues.price = 'Enter a complete number for the price.'
  if (badInput.value.date) issues.date = 'Enter a complete calendar date.'
  return Object.fromEntries(Object.entries(issues).filter(([key]) =>
    submitted.value || touched.value[key]))
})
const choicesMissing = computed(() => parent && !options.value.rows?.some(row => row.id.trim()))

function touch(field) {
  touched.value[field] = true
}

function checkInput(event) {
  // Let the control's v-model listener commit the value before validity changes trigger a render.
  const { name, validity } = event.target
  if (name === 'price' || name === 'date') badInput.value[name] = validity.badInput
}

watch(draft, () => {
  noChanges.value = false
  if (failureKind.value === 'invalid') clearError()
}, { deep: true, flush: 'sync' })
const state = editing ? useRead(props, retry) : null
const unresolved = computed(() => editing &&
  (state.value.kind !== 'detail' || state.value.revision !== catalog.revision[resource]))
const locked = computed(() => saving.value || catalog.pending || unresolved.value)
let baseline

if (editing) watch(state, result => {
  if (result.kind !== 'detail' || unresolved.value || saving.value || Object.values(badInput.value).some(Boolean)) return
  if (!baseline || JSON.stringify(draft.value) === JSON.stringify(baseline)) {
    touched.value = {}
    submitted.value = false
    badInput.value = {}
    baseline = editable(resource, result.record)
    draft.value = editable(resource, baseline)
  }
})

function detail(id) {
  return { name: resource + '-detail', params: { id } }
}

function cancel() {
  if (!saving.value) router.replace(editing ? detail(id) : { name: resource })
}

async function save() {
  if (locked.value || !draft.value || failureKind.value === 'missing') return
  submitted.value = true
  noChanges.value = false
  if (Object.keys(errors.value).length) {
    await nextTick()
    const first = form.value?.querySelector('[aria-invalid="true"]')
    const target = first ?? summary.value
    target?.focus()
    return
  }
  const result = submission(resource, draft.value, baseline, options?.value)
  if (result.error) {
    noChanges.value = true
    return
  }
  const write = active => editing
    ? catalog.update(resource, id, result.body, active)
    : catalog.create(resource, result.body, active)
  const failure = await run(write, record => detail(record.id), title + (editing ? ' updated.' : ' created.'))
  if (failure === 'invalid' && options) refresh.value++
}
</script>

<template>
  <section v-if="auth.ready && auth.signedIn && auth.admin && !auth.rolePending">
    <h1>{{ editing ? 'Edit' : 'Add' }} {{ title }}</h1>
    <template v-if="confirmed">
      <p role="status">{{ confirmed }}</p>
      <RouterLink :to="{ name: resource }">Back to {{ title }}s</RouterLink>
    </template>
    <template v-else-if="!draft || failureKind === 'missing'">
      <p v-if="failureKind === 'missing'" role="alert">{{ error }}</p>
      <p v-else-if="state.kind === 'loading'" role="status">Loading {{ title.toLowerCase() }}…</p>
      <p v-else-if="state.kind === 'missing'" role="alert">Record not found.</p>
      <template v-else>
        <p role="alert">{{ state.kind === 'session' ? 'Sign out and sign in again.' : 'Could not load record.' }}</p>
        <button type="button" @click="retry++">Retry</button>
      </template>
      <RouterLink :to="{ name: resource }">Back to {{ title }}s</RouterLink>
    </template>
    <form v-else ref="form" novalidate @input="checkInput" @submit.prevent="save">
      <p v-if="submitted && Object.keys(errors).length" ref="summary" tabindex="-1" role="alert">
        Check the highlighted fields. {{ Object.values(errors)[0] }}
      </p>
      <template v-if="unresolved">
        <p v-if="state.kind === 'missing'" role="alert">Record not found. Your draft is read-only.</p>
        <p v-else-if="state.refreshing || state.kind === 'loading'" role="status">Refreshing record…</p>
        <template v-else>
          <p role="alert">{{ state.kind === 'session' ? 'Sign out and sign in again.' : 'Could not load record.' }}</p>
          <button type="button" @click="retry++">Retry</button>
        </template>
        <RouterLink :to="{ name: resource }">Back to {{ title }}s</RouterLink>
      </template>
      <fieldset :aria-busy="locked" :disabled="locked">
        <TicketFields v-if="resource === 'tickets'" :draft="draft" :options="options"
            :errors="errors" @touch="touch" @retry="refresh++" />
        <template v-else>
          <label for="catalog-name">Name</label>
          <input id="catalog-name" v-model="draft.name" name="name" type="text" required
            :aria-invalid="!!errors.name" :aria-describedby="errors.name ? 'name-error' : undefined"
            @blur="touch('name')">
          <p v-if="errors.name" id="name-error" class="field-error">{{ errors.name }}</p>
          <EventFields v-if="resource === 'events'" :draft="draft" :options="options"
            :errors="errors" @touch="touch" @retry="refresh++" />
        </template>
        <p v-if="noChanges" role="alert">No changes to save.</p>
        <div class="actions">
          <!-- Keep focus on the field until click so blur feedback cannot move the pointer target. -->
          <button type="submit" :disabled="choicesMissing" @mousedown.left.prevent>Save</button>
          <button type="button" @mousedown.left.prevent @click="cancel">Cancel</button>
        </div>
      </fieldset>
      <p v-if="saving" role="status">Saving…</p>
      <p v-else-if="catalog.pending" role="status">Waiting for the previous change to finish...</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="uncertain">
        <RouterLink :to="{ name: resource }" target="_blank" rel="noopener">Check {{ resource }} in a new tab</RouterLink>.
        Sign in there if prompted. Keep this tab open to retain your draft.
      </p>
    </form>
  </section>
</template>

<style scoped>
section { max-width: 36rem; overflow-wrap: anywhere; }
/* Allow the last row to scroll above the fixed, wrapping Firebase Auth notice. */
body:has(> .firebase-emulator-warning) section {
  padding-bottom: 4rem;
}
body:has(> .firebase-emulator-warning) .actions button { scroll-margin-bottom: 4rem; }
fieldset { display: grid; gap: .75rem; min-width: 0; border: 0; margin: 0; padding: 0; }
fieldset:disabled { opacity: .7; }
.actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: .5rem; }
a, button { color: inherit; }
section :deep(button) { font: inherit; color: inherit; padding: .55rem 1rem; border: 1px solid; border-radius: .3rem; background: transparent; cursor: pointer; }
section :deep(button:disabled) { opacity: .65; cursor: default; }
button[type="submit"] { background: #2453af; color: white; border-color: #709aff; }
form :deep(input), form :deep(select) {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: .6rem;
  border: 1px solid;
  border-radius: .3rem;
  font: inherit;
  color: inherit;
  background: transparent;
}
[data-theme="dark"] section { color-scheme: dark; }
form :deep(.field-error) { margin: -.4rem 0 0; font-weight: 600; }
form :deep([aria-invalid="true"]) { border: 2px solid #ad2539; }
[data-theme="dark"] form :deep([aria-invalid="true"]) { border-color: #ff9aab; }
form :deep(:focus-visible) { outline: 3px solid currentColor; outline-offset: 3px; }
</style>
