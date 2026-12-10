import { useState } from 'react'
import { useI18n } from '../../i18n'
import { saveSettings } from '../../db/hooks'
import { Button, cx, inputCls } from '../../components/ui'
import { inviteStatus, normalizeInvite } from '../../lib/invites'
import type { Settings } from '../../domain/types'

/**
 * "Recebi um convite": the code is checked here, before the quiz, so nobody fills
 * three screens to learn at the end that the code was wrong. Signup checks it again.
 */
export default function InviteGate({ settings, onValid, onBack, onNoCode }: { settings: Settings; onValid: () => void; onBack: () => void; onNoCode: () => void }) {
  const { t } = useI18n()
  const [code, setCode] = useState(settings.inviteCode ?? '')
  const [state, setState] = useState<'idle' | 'checking' | 'bad' | 'unknown'>('idle')
  const clean = normalizeInvite(code)

  async function check(e: React.FormEvent) {
    e.preventDefault()
    if (!clean || state === 'checking') return
    setState('checking')
    const r = await inviteStatus(clean)
    if (r === 'bad') return setState('bad')
    await saveSettings({ inviteCode: clean, inviteOk: r === 'ok' })
    if (r === 'ok') return onValid()
    setState('unknown')
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-8">
      <button type="button" onClick={onBack} aria-label={t('common.back')} className="grid h-9 w-9 place-items-center rounded-full bg-white text-lg ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">‹</button>
      <form onSubmit={check} className="animate-fade-up flex flex-1 flex-col pt-8">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-4xl ring-1 ring-brand-100 dark:bg-brand-700/20 dark:ring-brand-700/40">🎟️</div>
        <h1 className="font-display mt-5 text-center text-[1.75rem] leading-tight font-semibold text-balance">{t('invite.title')}</h1>
        <p className="mt-1.5 text-center text-sm text-stone-500 dark:text-stone-400">{t('invite.hint')}</p>

        <label className="mt-7 block text-sm font-medium text-stone-700 dark:text-stone-300" htmlFor="invite-code">{t('auth.invite')}</label>
        <input id="invite-code" className={cx(inputCls, 'mt-1.5 py-3.5 text-base tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal', state === 'bad' && 'ring-2 ring-red-400')}
          autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} autoFocus
          aria-invalid={state === 'bad'} aria-describedby="invite-msg"
          value={code} onChange={(e) => { setCode(e.target.value); if (state !== 'checking') setState('idle') }} placeholder={t('auth.invitePh')} />
        <p id="invite-msg" role={state === 'bad' || state === 'unknown' ? 'alert' : undefined} className={cx('mt-2 text-sm', state === 'bad' ? 'font-medium text-red-600 dark:text-red-400' : state === 'unknown' ? 'text-amber-700 dark:text-amber-300' : 'text-stone-500')}>
          {state === 'bad' ? t('invite.bad') : state === 'unknown' ? t('invite.unknown') : t('auth.inviteHint')}
        </p>

        <div className="mt-auto grid gap-2 pt-8">
          {state === 'unknown'
            ? <Button type="button" className="w-full py-3.5 text-base" onClick={onValid}>{t('invite.continueAnyway')}</Button>
            : <Button className="w-full py-3.5 text-base" disabled={!clean || state === 'checking'}>{state === 'checking' ? t('invite.checking') : t('invite.validate')}</Button>}
          <button type="button" onClick={onNoCode} className="py-2 text-sm font-medium text-stone-500">{t('invite.noCode')}</button>
        </div>
      </form>
    </div>
  )
}
