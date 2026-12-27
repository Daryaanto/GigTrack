import { serverFirestore } from './firebase-admin.js'
import { project, referencedRecords } from './read-records.js'

export async function readDashboard(today) {
  const db = serverFirestore()
  const events = db.collection('events')
  const upcoming = events.where('date', '>=', today)
  const preview = upcoming.orderBy('date').orderBy('orderIdFirst').orderBy('orderIdLast').limit(5)

  const [artists, tickets, summary] = await Promise.all([
    db.collection('artists').count().get(),
    db.collection('tickets').count().get(),
    db.runTransaction(async tx => {
      // The first read establishes the transaction snapshot for dependent totals.
      const total = (await tx.get(events.count())).data().count
      const concerts = (await tx.get(events.where('type', '==', 'concert').count())).data().count
      const remaining = (await tx.get(upcoming.count())).data().count
      const { docs } = await tx.get(preview)
      const rows = docs.map(doc => project('events', doc))
      await referencedRecords(db, 'artists', rows.flatMap(row => row.artistIds), tx)
      return {
        events: total, concerts, festivals: total - concerts,
        upcoming: remaining, past: total - remaining,
        preview: rows,
      }
    }, { readOnly: true }),
  ])
  return { artists: artists.data().count, tickets: tickets.data().count, ...summary }
}
