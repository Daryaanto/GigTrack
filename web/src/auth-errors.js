export function authMessage(code) {
  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a stronger password with at least six characters.'
    case 'auth/network-request-failed':
      return 'Check your connection and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.'
    case 'auth-unavailable':
      return 'Sign-in is unavailable. Try again later.'
    case 'role-unavailable':
      return 'Could not verify administrator access. Try again later.'
    case 'token-unavailable':
      return 'Could not verify your session. Sign in again.'
    default:
      return 'Check your email and password and try again.'
  }
}
