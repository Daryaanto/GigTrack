import { onScopeDispose, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

const errors = {
  invalid: 'Check the entered values and selected records.',
  session: 'Could not verify your session. Sign out and sign in again.',
  forbidden: 'Administrator access is required.',
  missing: 'Record not found. Return to the catalog.',
  busy: 'Wait for the current change to finish.'
}

export function useMutation() {
  const router = useRouter()
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const saving = ref(false)
  const error = ref('')
  let mounted = true
  onScopeDispose(() => { mounted = false })

  async function run(write, destination, message) {
    if (saving.value || !auth.admin || auth.rolePending || !auth.signedIn) return
    const origin = router.currentRoute.value
    const generation = auth.generation
    const active = () => mounted && router.currentRoute.value === origin && generation === auth.generation
    saving.value = true
    error.value = ''
    try {
      const result = await write(active).catch(() => ({ kind: 'error' }))
      if (auth.rolePending && active()) await auth.initialize()
      if (!active() || !auth.admin || result.kind === 'cancelled') return
      if (result.kind !== 'success') {
        error.value = errors[result.kind] ?? 'Could not confirm the change. Check the catalog before retrying.'
        return result.kind
      }
      const target = destination(result.data)
      catalog.announce(router.resolve(target).fullPath, message)
      const failure = await router.replace(target).catch(() => true)
      if (failure) {
        catalog.takeNotice()
        if (active()) error.value = message + ' Open the catalog to see the change.'
      }
    } finally {
      saving.value = false
    }
  }
  return { saving, error, run }
}
