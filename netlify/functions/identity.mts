import type { UserSignupEvent, UserValidateEvent } from '@netlify/functions'
import { claimInvite, emailHasInvite } from '../lib/invites'

/**
 * Tester phase: new accounts need an invite code (sent as user_metadata.invite on signup).
 * Existing accounts are untouched (these events only fire on signup).
 */
export default {
  async userValidate(event: UserValidateEvent) {
    const email = event.user.email ?? ''
    const code = event.user.userMetadata?.invite
    if (!email || !(await claimInvite(String(code ?? ''), email))) {
      console.log('[invite] signup denied', email ? email.replace(/^(.).*@/, '$1***@') : '-')
      return event.deny()
    }
  },
  async userSignup(event: UserSignupEvent) {
    // Google & co. skip the form: only allowed if this e-mail already used a code.
    const email = event.user.email ?? ''
    const code = event.user.userMetadata?.invite
    if (code && (await claimInvite(String(code), email))) return
    if (!email || !(await emailHasInvite(email))) return event.deny()
  },
}
