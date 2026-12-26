const fields = { artists: ['name'] }
export const enabledResources = Object.keys(fields)

export function editable(resource, record = { name: '' }) {
  return Object.fromEntries(fields[resource].map(key => {
    const value = record[key]
    return [key, Array.isArray(value) ? [...value] : value]
  }))
}

export function submission(resource, draft, baseline) {
  const values = editable(resource, draft)
  if (!values.name.trim()) return { error: 'Enter a name.' }
  const body = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
    !baseline || JSON.stringify(value) !== JSON.stringify(baseline[key])))
  if (!Object.keys(body).length) return { error: 'No changes to save.' }
  return { body }
}
