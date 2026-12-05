import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetusImage } from '../../components/fetusArt'
import { cx } from '../../components/ui'
import { HelpButton } from '../../components/HelpButton'
import { monthsBetween, monthsLabel, newsAt, type FamilySnapshot } from '../../domain/family'
import { gestationAt, sizeAtWeek } from '../../domain/pregnancy'
import type { Locale } from '../../domain/types'
import { fetchFamily, isIOS, isStandalone, isSubscribedHere, prefetchPushKey, prefetchPushRegistration, pushSupported, subscribeFamily, unsubscribeFamily } from '../../lib/familyApi'
import { ft, type FKey } from './strings'

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const guessLocale = (): Locale => (navigator.language.startsWith('en') ? 'en' : navigator.language === 'pt-PT' ? 'pt-PT' : 'pt-BR')

/** Public "follow the baby" page for relatives: no account, view only. */
export default function PublicFamily() {
  const { slug = '' } = useParams()
  const [snap, setSnap] = useState<FamilySnapshot | null | 'gone'>(null)

  useEffect(() => {
    // Per-link manifest so "Add to Home Screen" on iPhone opens this link (and can receive notices).
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]') ?? Object.assign(document.createElement('link'), { rel: 'manifest' })
    link.href = `/api/family/${slug}/manifest`
    document.head.appendChild(link)
    document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches)
    fetchFamily(slug).then((r) => { setSnap(r.snap); localStorage.setItem('ninho.family.last', slug) }).catch(() => setSnap('gone'))
  }, [slug])

  useEffect(() => {
    if (!snap || snap === 'gone') return
    document.documentElement.lang = snap.locale
    document.title = `${snap.babyName} · Ninho Baby`
    let m = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
    if (!m) { m = document.createElement('meta'); m.name = 'apple-mobile-web-app-title'; document.head.appendChild(m) }
    m.content = snap.babyName
  }, [snap])

  if (snap === null) return <div className="grid min-h-screen place-items-center text-stone-400">…</div>
  if (snap === 'gone') return <div className="grid min-h-screen place-items-center p-6 text-center text-stone-500">{ft(guessLocale(), 'notFound')}</div>
  return <View s={snap} />
}

function View({ s }: { s: FamilySnapshot }) {
  const loc = s.locale
  const f = (k: FKey, v?: Record<string, string | number>) => ft(loc, k, v)
  const g = gestationAt(s.dueDate)
  const size = sizeAtWeek(g.weeks)
  const weeksLeft = Math.ceil(g.daysLeft / 7)
  const today = todayIso()
  const upcoming = s.show.dates ? [...s.dates].filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4) : []
  const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'long' })

  let age = ''
  if (s.birthDate) {
    const n = monthsBetween(s.birthDate, today)
    const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(s.birthDate)) / 86400000))
    age = n >= 1 ? monthsLabel(n, loc) : f('pubDays', { n: days })
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-sand-50 px-4 pb-10 pt-6 text-stone-800 dark:bg-stone-950 dark:text-stone-100">
      <div className="flex items-center justify-center gap-2"><p className="text-sm font-semibold text-brand-600 dark:text-brand-400">{s.emoji} {s.linkName}</p><HelpButton topic="publicFamily" locale={loc} /></div>
      <h1 className="mt-1 text-center font-display text-3xl font-semibold">{f('pubOf', { nome: s.babyName })}</h1>

      <section className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 p-6 text-center text-white shadow-lg">
        {s.birthDate ? (
          <>
            <div className="text-6xl">👶</div>
            <h2 className="mt-3 font-display text-3xl font-semibold">{f('pubBorn', { nome: s.babyName })}</h2>
            <p className="mt-1 text-white/90">{f('pubAge', { idade: age })}</p>
          </>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">{f('pubWeek', { n: g.weeks })}</p>
            {s.show.fetus && <img src={fetusImage(g.weeks)} alt="" className="mx-auto my-3 h-44 w-44 drop-shadow-xl" />}
            {s.show.size && <h2 className="font-display text-2xl font-semibold">{size.emoji} {f('pubSize', { fruta: size.name[loc] })}</h2>}
            {s.show.size && <p className="mt-2 text-sm italic text-white/90">{newsAt(g.weeks, loc)}</p>}
            <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-white/30"><div className="h-full rounded-full bg-white" style={{ width: `${Math.round(g.progress * 100)}%` }} /></div>
            <p className="mt-2 text-sm font-semibold">{weeksLeft > 0 ? f('pubLeft', { n: weeksLeft }) : f('pubAnyDay')}</p>
          </>
        )}
      </section>

      {s.message?.trim() && <p className="mt-4 rounded-2xl bg-white p-4 text-center text-[15px] italic shadow-sm ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">“{s.message.trim()}”</p>}

      <NotifyBox slug={s.slug} loc={loc} />

      {upcoming.length > 0 && (
        <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
          <h3 className="mb-2 font-semibold">📅 {f('upcoming')}</h3>
          <ul className="space-y-1.5 text-sm">
            {upcoming.map((d) => <li key={d.id} className="flex justify-between gap-2"><span>{d.emoji} {d.title}</span><span className="shrink-0 text-stone-500">{fmt(d.date)}</span></li>)}
          </ul>
        </section>
      )}

      {s.show.gifts && s.giftListSlug && (
        <a href={`/l/${s.giftListSlug}`} className="mt-4 block rounded-2xl bg-white p-4 text-center font-semibold text-brand-700 shadow-sm ring-1 ring-sand-200 dark:bg-stone-900 dark:text-brand-200 dark:ring-stone-800">{f('seeGifts')} ›</a>
      )}

      {!s.birthDate && <p className="mt-6 text-center text-xs text-stone-400">{f('disclaimer')}</p>}
      <a href="/sobre/" className="mt-2 block text-center text-xs text-stone-400 underline">{f('madeWith')}</a>
    </div>
  )
}

function NotifyBox({ slug, loc }: { slug: string; loc: Locale }) {
  const f = (k: FKey) => ft(loc, k)
  const [on, setOn] = useState(() => isSubscribedHere(slug))
  const [state, setState] = useState<'idle' | 'busy' | 'denied' | 'error'>('idle')
  useEffect(() => { if (pushSupported() && !(isIOS() && !isStandalone())) { prefetchPushKey().catch(() => {}); prefetchPushRegistration().catch(() => {}) } }, [])
  const box = 'mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800'

  if (isIOS() && !isStandalone()) {
    return (
      <section className={box}>
        <p className="font-semibold">🔔 {ft(loc, 'iosTitle')}</p>
        {/FBAN|FBAV|Instagram|Line\/|GSA\//.test(navigator.userAgent) && <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-sm text-amber-900 dark:bg-amber-900/20 dark:text-amber-100">{f('inApp')}</p>}
        <ol className="mt-2 space-y-2 text-sm">
          {(['ios1', 'ios2', 'ios3'] as FKey[]).map((k, i) => (
            <li key={k} className="flex gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage-600 text-xs font-bold text-white">{i + 1}</span><span>{f(k)}</span></li>
          ))}
        </ol>
        <p className="mt-3 rounded-xl bg-sage-50 p-2.5 text-sm text-sage-700 dark:bg-sage-700/20 dark:text-sage-100">{f('noAccount')}</p>
      </section>
    )
  }
  if (!pushSupported()) return <p className={cx(box, 'text-sm text-stone-600 dark:text-stone-300')}>{f('notifyUnsupported')}</p>

  if (on) {
    return (
      <section className={cx(box, 'flex items-center justify-between gap-3')}>
        <span className="text-sm font-semibold text-sage-700 dark:text-sage-300">{f('notifyOn')}</span>
        <button className="shrink-0 text-xs text-stone-500 underline" onClick={async () => { await unsubscribeFamily(slug); setOn(false) }}>{f('notifyOff')}</button>
      </section>
    )
  }
  return (
    <section className="mt-4">
      <button disabled={state === 'busy'} className="w-full rounded-2xl bg-sage-600 py-4 text-lg font-semibold text-white shadow-md active:bg-sage-700 disabled:opacity-60"
        onClick={async () => {
          setState('busy')
          const r = await subscribeFamily(slug)
          if (r === 'ok') { setOn(true); setState('idle') } else setState(r)
        }}>
        {state === 'busy' ? '…' : f('notify')}
      </button>
      <p className="mt-2 text-center text-xs text-stone-500">{state === 'denied' ? f('notifyDenied') : state === 'error' ? f('notifyError') : f('notifyHint')}</p>
    </section>
  )
}
