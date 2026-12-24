import { pathToFileURL } from 'node:url'
import { closeServerFirebase, firebaseSettings, serverAuth } from '../src/firebase-admin.js'

export function parseRoleCommand(args, env) {
  const { mode, projectId } = firebaseSettings(env)
  const [operation, uidFlag, uid, projectFlag, project, confirmation, target] = args
  const validTarget = mode === 'cloud'
    ? args.length === 7 && confirmation === '--confirm-cloud' && target === projectId
    : args.length === 5
  if (!validTarget || projectFlag !== '--project' || project !== projectId ||
      uidFlag !== '--uid' || !uid || uid.length > 128 || uid.startsWith('--') ||
      uid.trim() !== uid || /[\x00-\x1f\x7f]/.test(uid) ||
      !['grant', 'revoke'].includes(operation)) {
    throw new Error('Invalid role command or project confirmation')
  }
  return { operation, uid }
}

// Firebase replaces the entire map. Operators must serialize changes for each UID.
export async function updateRole(auth, { operation, uid }) {
  const user = await auth.getUser(uid)
  const claims = { ...user.customClaims }
  if (operation === 'grant') claims.admin = true
  else if (operation === 'revoke') delete claims.admin
  else throw new Error('Invalid role operation')
  await auth.setCustomUserClaims(uid, claims)
}

async function main() {
  let command
  try {
    command = parseRoleCommand(process.argv.slice(2), process.env)
  } catch {
    console.error('Check Firebase settings and arguments: grant|revoke --uid UID --project PROJECT [--confirm-cloud PROJECT]')
    process.exitCode = 1
    return
  }
  try {
    try {
      await updateRole(serverAuth(), command)
    } finally {
      await closeServerFirebase()
    }
    console.log(command.operation === 'grant' ? 'Administrator granted' : 'Administrator revoked')
  } catch {
    console.error('Administrator update could not be confirmed')
    process.exitCode = 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
