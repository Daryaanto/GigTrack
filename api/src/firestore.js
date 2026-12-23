import { deleteApp, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

export function requireEmulator(env) {
  if (env.GCLOUD_PROJECT !== 'demo-gigtrack' ||
      env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') {
    throw new Error('Expected the local GigTrack Firestore emulator')
  }
  return { projectId: env.GCLOUD_PROJECT, host: '127.0.0.1', port: 8080 }
}

export async function openFirestore() {
  const { projectId } = requireEmulator(process.env)
  const app = initializeApp({ projectId }, 'gigtrack-emulator')
  const close = () => deleteApp(app)
  try {
    return { db: getFirestore(app), close }
  } catch (error) {
    await close()
    throw error
  }
}
