import { writeSync } from 'node:fs'
import { generateData, parseOptions } from './seed-data.js'
import { newProgress, runSeed } from './seed-store.js'

const progress = newProgress()

function fail() {
  if (progress.stage.startsWith('commit') || progress.stage.endsWith('-timeout')) {
    progress.recovery = 'Rerun with identical options to reconcile unconfirmed writes.'
  }
  // Synchronous output survives immediate exit even if SDK retries are still pending.
  writeSync(2, JSON.stringify(progress) + '\n')
  process.exit(1)
}

try {
  const options = parseOptions(process.argv.slice(2))
  const { artists, events, tickets, seed, referenceDate } = options
  progress.requested = { artists, events, tickets }
  progress.seed = seed
  progress.referenceDate = referenceDate
  progress.stage = 'generation'
  const rows = generateData(options)
  await runSeed(options, rows, progress, { onTimeout: fail })
  writeSync(1, JSON.stringify(progress) + '\n')
} catch {
  fail()
}
