<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useCatalogStore } from '../stores/catalog.js'
import { editable, submission } from '../catalogForm.js'
import { useRead } from '../useRead.js'
import { useMutation } from '../useMutation.js'

const props = defineProps({ resource: { type: String, required: true }, id: String })
const { resource, id } = props
const editing = id !== undefined
const auth = useAuthStore()
const catalog = useCatalogStore()
const router = useRouter()
const { saving, error, run } = useMutation()
const retry = ref(0)
const draft = ref(editing ? null : editable(resource))
const state = editing ? useRead(props, retry) : null
let baseline

if (editing) watch(state, result => {
  if (!baseline && result.kind === 'detail') {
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
  if (saving.value || catalog.pending || !draft.value) return
  const result = submission(resource, draft.value, baseline)
  if (result.error) {
    error.value = result.error
    return
  }
  const write = active => editing
    ? catalog.update(resource, id, result.body, active)
    : catalog.create(resource, result.body, active)
  const failure = await run(write, record => detail(record.id), editing ? 'Artist updated.' : 'Artist created.')
  if (failure === 'missing') retry.value++
}
</script>

<template>
  <section v-if="auth.ready && auth.signedIn && auth.admin && !auth.rolePending">
    <h1>{{ editing ? 'Edit' : 'Add' }} Artist</h1>
    <template v-if="!draft || state?.kind === 'missing'">
      <p v-if="state.kind === 'loading'" role="status">Loading artist…</p>
      <p v-else-if="state.kind === 'missing'" role="alert">Record not found.</p>
      <template v-else>
        <p role="alert">{{ state.kind === 'session' ? 'Sign out and sign in again.' : 'Could not load artist.' }}</p>
        <button type="button" @click="retry++">Retry</button>
      </template>
      <RouterLink :to="{ name: resource }">Back to Artists</RouterLink>
    </template>
    <form v-else @submit.prevent="save">
      <fieldset :disabled="saving || catalog.pending">
        <label for="catalog-name">Name</label>
        <input id="catalog-name" v-model="draft.name" name="name" type="text" required>
        <div class="actions">
          <button type="submit">Save</button>
          <button type="button" @click="cancel">Cancel</button>
        </div>
      </fieldset>
      <p v-if="saving" role="status">Saving…</p>
      <p v-if="error" role="alert">{{ error }}</p>
    </form>
  </section>
</template>

<style scoped>
section { max-width: 36rem; overflow-wrap: anywhere; }
fieldset { display: grid; gap: .75rem; min-width: 0; border: 0; margin: 0; padding: 0; }
fieldset:disabled { opacity: .7; }
.actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: .5rem; }
a, button { color: inherit; }
button { font: inherit; padding: .55rem 1rem; border: 1px solid; border-radius: .3rem; background: transparent; cursor: pointer; }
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
</style>
