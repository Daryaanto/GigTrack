import { computed, onScopeDispose, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

const errors = {
  invalid: 'The request was rejected. Check the entered values and selected records, then try again.',
  network: 'Connection lost. We could not confirm the change. Check the catalog before retrying.',
  service: 'The service could not confirm the change. Check the catalog before retrying later.',
  session: 'Could not verify your session. Sign out and sign in again.',
  forbidden: 'Administrator access is required. You do not have permission to make this change.',
  missing: 'Record not found. Return to the catalog.',
  busy: 'Wait for the current change to finish.'
}

export function useMutation() {
  const router = useRouter()
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const saving = ref(false)
  const confirmed = ref('')
  const error = ref('')
  const failureKind = ref('')
  const uncertain = computed(() => ['network', 'service', 'error'].includes(failureKind.value))

  function clearError() {
    confirmed.value = ''
    error.value = ''
    failureKind.value = ''
  }
  let mounted = true
  onScopeDispose(() => { mounted = false })

  async function run(write, destination, message) {
    if (saving.value || confirmed.value || !auth.admin || auth.rolePending || !auth.signedIn) return
    const origin = router.currentRoute.value
    const generation = auth.generation
    const active = () => mounted && router.currentRoute.value === origin && generation === auth.generation
    saving.value = true
    clearError()
    try {
      const result = await write(active).catch(() => ({ kind: 'error' }))
      if (auth.rolePending && active()) await auth.initialize()
      if (!active() || !auth.admin || result.kind === 'cancelled') return
      if (result.kind !== 'success') {
        failureKind.value = result.kind
        error.value = errors[result.kind] ?? 'Could not confirm the change. Check the catalog before retrying.'
        return result.kind
      }
      const target = destination(result.data)
      const path = router.resolve(target).fullPath
      const owner = catalog.announce(path, message)
      const failure = await router.replace(target).catch(() => true)
      if (failure || router.currentRoute.value.fullPath !== path) {
        catalog.discardNotice(owner)
        if (active() && auth.admin && !auth.rolePending) confirmed.value = message
      }
    } finally {
      saving.value = false
    }
  }
  return { saving, confirmed, error, failureKind, uncertain, clearError, run }
}
