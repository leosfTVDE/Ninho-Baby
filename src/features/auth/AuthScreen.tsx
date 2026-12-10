import { useState } from 'react'
import { login, requestPasswordRecovery, signup, updateUser } from '@netlify/identity'
import { useI18n } from '../../i18n'
import { Button, cx, inputCls } from '../../components/ui'
import { authErrorKey } from '../../lib/auth'
import { checkInviteCode, normalizeInvite } from '../../lib/invites'

export type AuthMode = 'signup' | 'login' | 'forgot' | 'newPassword'

/** E-mail + password account screen (sign up, log in, reset password). */
export default function AuthScreen({ mode: initial, onBack, existing, lastEmail, saveFor, inviteCode, inviteOk }: { mode: AuthMode; onBack?: () => void; existing?: boolean; lastEmail?: string; saveFor?: string; inviteCode?: string; inviteOk?: boolean }) {
  const { t } = useI18n()
  const [mode, setMode] = useState<AuthMode>(initial)
  const [email, setEmail] = useState(lastEmail ?? '')
  const [password, setPassword] = useState('')
  const [invite, setInvite] = useState(inviteCode ?? '')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<'' | 'confirm' | 'recovery' | 'updated'>('')

  const go = (m: AuthMode) => { setMode(m); setError(''); setSent('') }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    if (mode !== 'forgot' && password.length < 6) return setError(t('auth.errShort'))
    setBusy(true)
    try {
      if (mode === 'signup') {
        const code = normalizeInvite(invite)
        if (!(await checkInviteCode(code))) { setError(t('auth.errInvite')); return }
        const u = await signup(email.trim(), password, { invite: code })
        // Without autoconfirm the account waits for the e-mail link.
        if (!u.confirmedAt) setSent('confirm')
        else await login(email.trim(), password)
      } else if (mode === 'login') {
        await login(email.trim(), password)
      } else if (mode === 'forgot') {
        await requestPasswordRecovery(email.trim())
        setSent('recovery')
      } else {
        await updateUser({ password })
        setSent('updated')
        setTimeout(() => location.assign('/'), 1200)
      }
    } catch (err) {
      const k = authErrorKey(err)
      setError(t((mode === 'signup' && (k === 'auth.errGeneric' || k === 'auth.errInvalid') ? 'auth.errInvite' : k) as never))
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <Frame onBack={sent === 'updated' ? undefined : () => go('login')} t={t}>
        <div className="animate-fade-up pt-10 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sage-100 text-4xl dark:bg-sage-700/30">{sent === 'updated' ? '✅' : '📬'}</div>
          <h1 className="font-display mt-6 text-[1.75rem] leading-tight font-semibold">{t(sent === 'confirm' ? 'auth.sentTitle' : sent === 'recovery' ? 'auth.recoverSentTitle' : 'auth.updated')}</h1>
          {sent !== 'updated' && <p className="mt-3 text-stone-600 dark:text-stone-400">{t(sent === 'confirm' ? 'auth.sentText' : 'auth.recoverSentText', { email: email.trim() })}</p>}
          {sent === 'confirm' && <p className="mt-4 text-sm text-stone-500">{t('auth.sentSpam')}</p>}
        </div>
      </Frame>
    )
  }

  const title = { signup: 'auth.signupTitle', login: 'auth.loginTitle', forgot: 'auth.forgotTitle', newPassword: 'auth.newPwTitle' }[mode]
  const hint = { signup: 'auth.signupHint', login: 'auth.loginHint', forgot: 'auth.forgotHint', newPassword: 'auth.newPwHint' }[mode]
  const cta = { signup: 'auth.signupCta', login: 'auth.loginCta', forgot: 'auth.forgotCta', newPassword: 'auth.newPwCta' }[mode]

  return (
    <Frame onBack={mode === 'forgot' ? () => go('login') : onBack} t={t}>
      <form onSubmit={submit} className="animate-fade-up flex flex-1 flex-col pt-6" key={mode}>
        {existing && mode === 'login' && <p className="mb-5 rounded-2xl bg-brand-50 p-3.5 text-sm text-brand-700 dark:bg-brand-700/20 dark:text-brand-100">{t('auth.existingNotice')}</p>}
        {saveFor && mode === 'signup' ? (
          <>
            <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-balance">{t(saveFor === t('onboarding.defaultName') ? 'auth.saveTitleN' : 'auth.saveTitle', { name: saveFor })}</h1>
            <p className="mt-1.5 mb-6 text-sm text-stone-500 dark:text-stone-400">{t('auth.saveHint')}</p>
          </>
        ) : (
          <>
            <h1 className="font-display text-[1.75rem] leading-tight font-semibold">{t(title as never)}</h1>
            <p className="mt-1.5 mb-6 text-sm text-stone-500 dark:text-stone-400">{t(hint as never)}</p>
          </>
        )}

        {mode !== 'newPassword' && (
          <label className="block">
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{t('auth.email')}</span>
            <input className={cx(inputCls, 'mt-1.5 py-3.5 text-base')} type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoFocus={!email} />
          </label>
        )}
        {mode === 'signup' && (
          <label className="mt-4 block">
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">🎟️ {t('auth.invite')}</span>
            <input className={cx(inputCls, 'mt-1.5 py-3.5 text-base tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal')} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} required value={invite} onChange={(e) => setInvite(e.target.value)} placeholder={t('auth.invitePh')} />
            {inviteOk && inviteCode && normalizeInvite(invite) === inviteCode
              ? <span className="mt-1.5 block text-xs font-medium text-sage-700 dark:text-sage-100">✓ {t('invite.validated')}</span>
              : <span className="mt-1.5 block text-xs text-stone-500">{t('auth.inviteHint')}</span>}
          </label>
        )}
        {mode !== 'forgot' && (
          <label className="mt-4 block">
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{mode === 'newPassword' ? t('auth.newPassword') : t('auth.password')}</span>
            <div className="relative mt-1.5">
              <input className={cx(inputCls, 'py-3.5 pr-20 text-base')} type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoFocus={mode === 'newPassword' || (mode === 'login' && !!lastEmail)} />
              <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-3 text-sm font-medium text-stone-500">{show ? t('auth.hide') : t('auth.show')}</button>
            </div>
            {mode !== 'login' && <span className="mt-1.5 block text-xs text-stone-500">{t('auth.pwRule')}</span>}
          </label>
        )}
        {mode === 'login' && (
          <button type="button" onClick={() => go('forgot')} className="mt-3 self-end text-sm font-medium text-brand-600 dark:text-brand-400">{t('auth.forgot')}</button>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">{error}</p>}

        <div className="mt-auto space-y-3 pt-8">
          <Button className="w-full py-3.5 text-base" disabled={busy}>{busy ? '…' : saveFor && mode === 'signup' ? t('auth.saveCta') : t(cta as never)}</Button>
          {mode === 'signup' && <p className="text-center text-sm text-stone-500">{t('auth.haveAccount')} <button type="button" className="font-semibold text-brand-600 dark:text-brand-400" onClick={() => go('login')}>{t('auth.loginLink')}</button></p>}
          {mode === 'login' && <p className="text-center text-sm text-stone-500">{t('auth.noAccount')} <button type="button" className="font-semibold text-brand-600 dark:text-brand-400" onClick={() => go('signup')}>{t('auth.signupLink')}</button></p>}
        </div>
      </form>
    </Frame>
  )
}

function Frame({ children, onBack, t }: { children: React.ReactNode; onBack?: () => void; t: ReturnType<typeof useI18n>['t'] }) {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-6 pb-8">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className={cx('grid h-9 w-9 place-items-center rounded-full bg-white text-lg ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800', !onBack && 'invisible')} aria-label={t('common.back')}>‹</button>
        <div className="flex flex-1 items-center justify-center gap-2 pr-12 font-bold"><img src="/favicon.svg" alt="" className="h-7 w-7 rounded-lg" /> Ninho Baby</div>
      </div>
      {children}
    </div>
  )
}
