export function localDay(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function summarizeEvents(rows, today) {
  const concerts = rows.filter(row => row.type === 'concert').length
  const upcoming = rows.filter(row => row.date >= today)
  upcoming.sort((a, b) => compare(a.date, b.date) || compare(a.id, b.id))

  return {
    events: rows.length,
    concerts,
    festivals: rows.length - concerts,
    upcoming: upcoming.length,
    past: rows.length - upcoming.length,
    preview: upcoming.slice(0, 5),
  }
}
