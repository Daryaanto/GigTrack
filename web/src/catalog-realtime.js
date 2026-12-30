import { subscribeCatalog } from './firebase-catalog.js'

export function catalogRealtime(active, invalidate, setStatus) {
  const dispatched = { artists: 0, events: 0, tickets: 0 }
  const queued = new Map()
  const earlyReads = new Set()
  const gate = Promise.withResolvers()
  let baseline = false
  let subscription
  let timer
  const deadline = setTimeout(gate.resolve, 250)

  function release() {
    clearTimeout(deadline)
    gate.resolve()
  }

  function flush(resource) {
    const version = queued.get(resource)
    queued.delete(resource)
    if (active() && version > dispatched[resource]) {
      dispatched[resource] = version
      invalidate(resource)
    }
  }

  function observe(versions) {
    for (const resource of Object.keys(dispatched)) {
      const version = versions[resource]
      if (version <= (queued.get(resource) ?? dispatched[resource])) continue
      // The first GET after a timely baseline already includes this version.
      if (!baseline && !earlyReads.has(resource)) dispatched[resource] = version
      else queued.set(resource, version)
    }
    baseline = true
    release()
    if (queued.size && !timer) {
      timer = setTimeout(() => {
        timer = undefined
        for (const resource of queued.keys()) flush(resource)
      }, 100)
    }
  }

  function attach() {
    if (!active() || subscription) return
    const owner = {}
    subscription = owner
    const current = () => active() && subscription === owner
    setStatus('connecting')
    function failed() {
      if (!current()) return
      subscription = undefined
      owner.stop?.()
      release()
      setStatus('unavailable')
    }
    try {
      owner.stop = subscribeCatalog(versions => {
        if (!current()) return
        observe(versions)
        setStatus('confirmed')
      }, failed, () => {
        // Metadata alone must neither release the startup gate nor advance counters.
        if (current()) setStatus('connecting')
      })
      if (!current()) owner.stop()
    } catch {
      failed()
    }
  }

  return {
    attach,
    ready: gate.promise,
    reading(resource) {
      if (!baseline) earlyReads.add(resource)
    },
    acknowledge(resource, version) {
      if (!active()) return
      if (!version) return invalidate(resource)
      if (version > (queued.get(resource) ?? dispatched[resource])) queued.set(resource, version)
      flush(resource)
    },
    dispose() {
      const previous = subscription
      subscription = undefined
      previous?.stop()
      clearTimeout(timer)
      release()
    },
  }
}
