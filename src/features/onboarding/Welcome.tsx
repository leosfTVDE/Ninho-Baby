import { useEffect, useState } from 'react'
import { oauthLogin } from '@netlify/identity'
import { identitySettings } from '../../lib/auth'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { Button } from '../../components/ui'
import { fetusImage } from '../../components/fetusArt'
import { sizeAtWeek } from '../../domain/pregnancy'
import type { Locale, Settings } from '../../domain/types'

const WEEKS = [12, 24, 36]
const LOCALES: Locale[] = ['pt-BR', 'pt-PT', 'en']
const FLAG: Record<Locale, string> = { 'pt-BR': '🇧🇷 BR', 'pt-PT': '🇵🇹 PT', en: '🌍 EN' }

/** Warm gradient that follows the time of day. */
function skyFor(h: number) {
  if (h >= 5 && h < 11) return 'radial-gradient(120% 80% at 80% 0%,#fbd3b5 0%,#f0a07f 45%,#d06a4c 100%)'
  if (h >= 11 && h < 17) return 'radial-gradient(120% 80% at 80% 0%,#f4b39c 0%,#e07a5f 45%,#b9553a 100%)'
  if (h >= 17 && h < 20) return 'radial-gradient(120% 80% at 80% 0%,#f6a37f 0%,#d4664c 45%,#8f3d3a 100%)'
  return 'radial-gradient(120% 80% at 80% 0%,#d08a8f 0%,#9a5674 45%,#4f3156 100%)'
}

/** First screen for new users: what the app does, then "start". */
export default function Welcome({ settings, onStart, onInvite, onLogin }: { settings: Settings; onStart: () => void; onInvite: () => void; onLogin: () => void }) {
  const { t, locale } = useI18n()
  const [k, setK] = useState(1)
  const [google, setGoogle] = useState(false)
  useEffect(() => { identitySettings().then((s) => setGoogle(!!s?.providers?.google)) }, [])

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setK((x) => (x + 1) % WEEKS.length), 3200)
    return () => clearInterval(id)
  }, [])

  const week = WEEKS[k]
  const size = sizeAtWeek(week)
  const nextLocale = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]

  async function cycleLocale() {
    await db.settings.put({
      ...settings,
      locale: nextLocale,
      currency: nextLocale === 'pt-BR' ? 'BRL' : nextLocale === 'pt-PT' ? 'EUR' : settings.currency === 'BRL' ? 'USD' : settings.currency,
    })
  }

  const chip = 'absolute flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-2 text-[12.5px] font-semibold text-ink-900 shadow-[0_8px_24px_rgba(120,40,20,.18)] animate-chip'

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-sand-50 dark:bg-stone-950">
      <div className="relative shrink-0 overflow-hidden rounded-b-[40px] px-[26px] pt-[max(3.5rem,env(safe-area-inset-top))] pb-12 text-white" style={{ background: skyFor(new Date().getHours()) }}>
        <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-[34px] w-[34px] rounded-[9px]" />
            <span className="text-[17px] font-bold">Ninho Baby</span>
          </div>
          <button type="button" onClick={cycleLocale} className="rounded-full bg-white/20 px-2.5 py-1.5 text-xs font-semibold" aria-label="language">{FLAG[locale]}</button>
        </div>
        <h1 className="font-display animate-fade-up mt-6 text-[31px] leading-[1.06] font-semibold tracking-tight text-balance">{t('welcome.painTitle')}</h1>
        <p className="animate-fade-up mt-2.5 max-w-[320px] text-[14.5px] leading-snug opacity-95">{t('welcome.painSub')}</p>

        {/* In the page flow (not pinned to a fixed height), so a long subtitle on a narrow phone pushes it down instead of overlapping. */}
        <div className="relative mx-auto mt-5 h-[250px] w-[250px] max-[359px]:h-[220px] max-[359px]:w-[220px]">
          <div className="absolute -inset-6 rounded-full bg-[radial-gradient(rgba(255,255,255,.28),rgba(255,255,255,0)_68%)]" />
          <div className="animate-bob absolute inset-[18px]">
            {/* All stages stay loaded and cross-fade: no blank circle while the next picture downloads. */}
            {WEEKS.map((w) => (
              <img key={w} src={fetusImage(w)} alt="" width={256} height={256} decoding="async"
                className={`absolute inset-0 h-full w-full drop-shadow-[0_18px_30px_rgba(90,20,5,.35)] transition-[opacity,transform] duration-700 ease-out ${w === week ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`} />
            ))}
          </div>
          <div key={`c${week}`} className={`${chip} -left-8 top-10 max-[359px]:-left-4`} style={{ animationDelay: '.1s' }}>
            {size.emoji} <span>{t('welcome.week', { n: week })}<small className="block text-[11px] font-medium text-stone-500">{t('welcome.sizeOf', { fruit: size.name[locale] })}</small></span>
          </div>
          <div className={`${chip} -right-10 top-[132px] max-[359px]:top-[104px] max-[359px]:-right-4`} style={{ animationDelay: '.6s' }}>
            ✨ <span>{t('welcome.chip2')}<small className="block text-[11px] font-medium text-stone-500">{t('welcome.chip2b')}</small></span>
          </div>
          <div className={`${chip} -left-6 bottom-6 max-[359px]:-bottom-3 max-[359px]:-left-3`} style={{ animationDelay: '1.1s' }}>🎁 <span>{t('welcome.chip3')}</span></div>
        </div>
      </div>

      {/* The three questions every first-time parent has — and what the app answers. */}
      <ul className="mx-5 -mt-7 relative divide-y divide-sand-100 rounded-2xl bg-white shadow-[0_10px_30px_rgba(120,40,20,.12)] ring-1 ring-sand-200 dark:divide-stone-800 dark:bg-stone-900 dark:ring-stone-800">
        {([['🤔', 1], ['🌡️', 2], ['🎁', 3]] as const).map(([icon, n]) => (
          <li key={n} className="flex items-start gap-3 px-4 py-3">
            <span className="text-xl leading-6">{icon}</span>
            <span className="text-[14px] leading-snug"><b className="block text-ink-900 dark:text-stone-100">{t(`welcome.pain${n}q`)}</b><span className="text-stone-600 dark:text-stone-400">{t(`welcome.pain${n}a`)}</span></span>
          </li>
        ))}
      </ul>

      <div className="grid gap-2.5 px-6 pt-5 pb-8">
        <Button className="w-full py-3.5 text-base shadow-[0_10px_24px_rgba(224,122,95,.35)]" onClick={onStart}>{t('welcome.startPain')}</Button>
        <p className="-mt-0.5 text-center text-xs font-medium text-stone-500">{t('welcome.beta')}</p>
        <p className="-mt-1.5 text-center text-xs text-stone-500">{t('welcome.privacy')}</p>
        {google && <button type="button" onClick={() => oauthLogin('google')} className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white py-3.5 font-semibold text-ink-900 ring-1 ring-sand-200 dark:bg-stone-900 dark:text-stone-100 dark:ring-stone-700">
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          {t('welcome.google')}
        </button>}
        <div className="flex justify-between px-1.5 pt-1 text-sm font-medium text-stone-500">
          <button type="button" onClick={onLogin}>✉️ {t('welcome.email')}</button>
          <button type="button" onClick={onInvite}>🎟️ {t('welcome.invite')}</button>
        </div>
      </div>

      <footer className="mt-auto border-t border-sand-200 px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-stone-500 dark:border-stone-800">
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2 font-medium" aria-label={t('welcome.footer')}>
          <a href="https://instagram.com/ninhobaby.app" target="_blank" rel="noopener noreferrer">{t('welcome.contact')}</a>
          <a href={`/termos/?l=${locale === 'pt-PT' ? 'pt-PT' : 'pt-BR'}`}>{t('welcome.terms')}</a>
          <a href={`/privacidade/?l=${locale === 'pt-PT' ? 'pt-PT' : 'pt-BR'}`}>{t('welcome.privacyPolicy')}</a>
          <a href="/sobre/">{t('welcome.about')}</a>
        </nav>
        <p className="mt-3">© {new Date().getFullYear()} Ninho Baby</p>
      </footer>
    </div>
  )
}
