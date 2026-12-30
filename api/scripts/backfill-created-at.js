import {
  firebaseSettings,
  serverFirestore,
  closeServerFirebase,
} from '../src/firebase-admin.js';

const COLLECTIONS = ['artists', 'events', 'tickets'];
const BATCH_SIZE = 400;

async function main() {
  const settings = firebaseSettings(process.env);

  if (process.env.FIREBASE_MODE !== 'cloud') {
    throw new Error('Cloud mode is required.');
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const args = process.argv.slice(2);

  const dryRun =
    args.length === 1 && args[0] === '--dry-run';

  const confirmed =
    args.length === 2 &&
    args[0] === '--confirm-cloud' &&
    args[1] === projectId;

  if (!dryRun && !confirmed) {
    throw new Error(
      'Use --dry-run or --confirm-cloud <projectId>.'
    );
  }

  const db = serverFirestore();

  console.log(`Project: ${projectId}`);
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'WRITE'}`);

  let totalScanned = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;

  for (const collectionName of COLLECTIONS) {
    const snapshot = await db
      .collection(collectionName)
      .get();

    let batch = db.batch();
    let pending = 0;
    let updated = 0;
    let skipped = 0;

    for (const doc of snapshot.docs) {
      totalScanned++;

      if (
        Object.prototype.hasOwnProperty.call(
          doc.data(),
          'createdAt'
        )
      ) {
        skipped++;
        continue;
      }

      if (!doc.createTime || !doc.updateTime) {
        throw new Error(
          `Missing timestamp metadata: ${doc.ref.path}`
        );
      }

      if (!dryRun) {
        batch.update(
          doc.ref,
          { createdAt: doc.createTime },
          { lastUpdateTime: doc.updateTime }
        );

        pending++;

        if (pending >= BATCH_SIZE) {
          await batch.commit();
          batch = db.batch();
          pending = 0;
        }
      }

      updated++;
    }

    if (!dryRun && pending > 0) {
      await batch.commit();
    }

    totalUpdated += updated;
    totalSkipped += skipped;

    console.log({
      collection: collectionName,
      scanned: snapshot.size,
      [dryRun ? 'wouldUpdate' : 'updated']: updated,
      skipped,
    });
  }

  console.log({
    status: 'success',
    dryRun,
    totalScanned,
    [dryRun ? 'totalWouldUpdate' : 'totalUpdated']:
      totalUpdated,
    totalSkipped,
  });
}

try {
  await main();
} catch {
  console.error('Backfill failed. Check configuration, arguments and partial progress.');
  process.exitCode = 1;
} finally {
  try {
    await closeServerFirebase();
  } catch {
    console.error('Backfill cleanup failed.');
    process.exitCode = 1;
  }
}
