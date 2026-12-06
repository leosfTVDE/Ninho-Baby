import { HelpButton } from '../../components/HelpButton'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Button, Card, Chip, Field, inputCls, PageHeader, Segmented, Sheet, cx } from '../../components/ui'
import { fetusImage } from '../../components/fetusArt'
import { templateFor, weeklyText, weekVars, type FamilyLink, type FamilyMode, type FamilyPrefs, type FamilyTone, type SpecialDate } from '../../domain/family'
import { gestationAt } from '../../domain/pregnancy'
import { slug as makeSlug, uid } from '../../lib/id'
import { disableFamily, fetchFamilyOwner, isIOS, isStandalone, parentReminderOn, prefetchPushKey, prefetchPushRegistration, pushSupported, subscribeParent, unsubscribeParent } from '../../lib/familyApi'
import { weekShare } from './FamilyWeekCard'
import { ft, type FKey } from './strings'
import { familyUrl, parentInfo, prefsOf, saveFamily, syncFamilyLinks } from './sync'
import type { Baby, Locale, Settings } from '../../domain/types'
import { PageTip } from '../../components/PageTip'

export default function FamilyPage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { locale } = useI18n()
  const p = prefsOf(settings)
  const save = (patch: Partial<FamilyPrefs>) => saveFamily(patch, settings)
  const [help, setHelp] = useState(!p.seenHelp)
  const f = (k: FKey, v?: Record<string, string | number>) => ft(locale, k, v)

  return (
    <div className="space-y-4">
      <Link to="/ajustes" className="text-sm font-semibold text-brand-600 dark:text-brand-400">‹ {locale === 'en' ? 'Settings' : locale === 'pt-PT' ? 'Definições' : 'Ajustes'}</Link>
      <PageHeader title={f('title')} subtitle={f('subtitle')} />
      <PageTip id="family" settings={settings} />

      <button onClick={() => setHelp(true)} className="w-full rounded-2xl bg-amber-50 px-4 py-3 text-left text-sm font-medium text-amber-900 ring-1 ring-amber-200 dark:bg-amber-900/20 dark:text-amber-100 dark:ring-amber-800">
        💡 {f('helpOpen')} ›
      </button>

      <Card className="space-y-2">
        <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{f('modeTitle')}</h2><HelpButton topic="familyMode" locale={locale} /></div>
        {([['both', 'modeBoth', 'modeBothHint'], ['whatsapp', 'modeWa', 'modeWaHint'], ['link', 'modeLink', 'modeLinkHint']] as [FamilyMode, FKey, FKey][]).map(([m, t, h]) => (
          <button key={m} onClick={() => save({ mode: m })} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-2', p.mode === m ? 'bg-sage-50 ring-sage-500 dark:bg-sage-700/20' : 'ring-sand-200 dark:ring-stone-700')}>
            <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2', p.mode === m ? 'ring-sage-600' : 'ring-stone-300')}>{p.mode === m && <span className="h-2.5 w-2.5 rounded-full bg-sage-600" />}</span>
            <span><span className="block text-sm font-semibold">{f(t)}</span><span className="block text-xs text-stone-500">{f(h)}</span></span>
          </button>
        ))}
      </Card>

      <ReminderCard baby={baby} settings={settings} />
      <MessageCard baby={baby} settings={settings} p={p} save={save} />
      {p.mode !== 'whatsapp' && <LinksCard baby={baby} settings={settings} p={p} save={save} />}
      <DatesCard p={p} save={save} />

      <Sheet open={help} onClose={() => { setHelp(false); if (!p.seenHelp) save({ seenHelp: true }) }} title={f('helpTitle')}>
        <ol className="space-y-4">
          {([['help1t', 'help1', '💬'], ['help2t', 'help2', '🔗'], ['help3t', 'help3', '🔔']] as [FKey, FKey, string][]).map(([t, b, e], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-600 font-bold text-white">{i + 1}</span>
              <span><span className="block font-semibold">{e} {f(t)}</span><span className="block text-sm text-stone-600 dark:text-stone-400">{f(b)}</span></span>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-xl bg-sage-50 p-3 text-sm dark:bg-sage-700/20">{f('helpSafe')}</p>
        <Button className="mt-4 w-full" onClick={() => { setHelp(false); save({ seenHelp: true }) }}>{f('gotIt')}</Button>
      </Sheet>
    </div>
  )
}

function ReminderCard({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { locale } = useI18n()
  const f = (k: FKey) => ft(locale, k)
  const [on, setOn] = useState(parentReminderOn)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const needInstall = isIOS() && !isStandalone()
  useEffect(() => { if (pushSupported() && !needInstall) { prefetchPushKey().catch(() => {}); prefetchPushRegistration().catch(() => {}) } }, [needInstall])
  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{f('remTitle')}</h2><HelpButton topic="familyReminder" locale={locale} /></div>
      <p className="text-sm text-stone-500">{f('remHint')}</p>
      {needInstall || !pushSupported() ? (
        <p className="rounded-xl bg-amber-50 p-2.5 text-sm text-amber-900 dark:bg-amber-900/20 dark:text-amber-100">{needInstall ? f('remIos') : f('notifyUnsupported')}</p>
      ) : (
        <Toggle on={on || busy} label={busy ? f('remBusy') : on ? f('remOn') : f('remToggle')} onChange={async (v) => {
          if (busy) return
          setMsg(null); setDone(false)
          if (!v) { await unsubscribeParent(); setOn(false); return }
          setBusy(true)
          const r = await subscribeParent(parentInfo(baby, settings))
          setBusy(false)
          if (r === 'ok') { setOn(true); setDone(true) }
          else setMsg(r === 'denied' ? f('notifyDenied') : f('notifyError'))
        }} />
      )}
      {done && on && <p role="status" className="rounded-xl bg-sage-50 p-3 text-sm text-sage-700 dark:bg-sage-700/20 dark:text-sage-100">{f('remDone')}</p>}
      {msg && <p className="text-xs text-red-600">{msg}</p>}
    </Card>
  )
}

function MessageCard({ baby, settings, p, save }: { baby: Baby; settings: Settings; p: FamilyPrefs; save: (x: Partial<FamilyPrefs>) => void }) {
  const { locale } = useI18n()
  const cardRef = useRef<HTMLDivElement>(null)
  const [flash, setFlash] = useState(false)
  // Opened from the parents' reminder ("Modificar"): jump straight here.
  useEffect(() => {
    if (location.hash !== '#mensagem') return
    setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
    setFlash(true); setTimeout(() => setFlash(false), 2500)
    history.replaceState(null, '', location.pathname)
  }, [])
  const share = weekShare(baby, settings, locale)
  const f = (k: FKey, v?: Record<string, string | number>) => ft(locale, k, v)
  const ref = useRef<HTMLTextAreaElement>(null)
  const born = !!baby.birthDate
  const v = weekVars(baby.name, baby.dueDate, locale)
  const tpl = templateFor(p, locale)
  const oneOffOn = p.oneOff?.week === v.semana
  const vars: [string, FKey][] = [['nome', 'varName'], ['semana', 'varWeek'], ['fruta', 'varFruit'], ['novidade', 'varNews'], ['faltam', 'varLeft']]

  function insert(name: string) {
    const el = ref.current
    const cur = oneOffOn ? p.oneOff!.text : tpl
    const at = el?.selectionStart ?? cur.length
    const next = `${cur.slice(0, at)}{${name}}${cur.slice(at)}`
    if (oneOffOn) save({ oneOff: { week: v.semana, text: next } })
    else save({ tone: 'custom', template: next })
  }

  return (
    <div ref={cardRef} id="mensagem" className={cx('scroll-mt-4 rounded-2xl transition-shadow', flash && 'ring-4 ring-brand-400')}>
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{f('msgTitle')}</h2><HelpButton topic="familyMessage" locale={locale} /></div>
      <div>
        <p className="mb-1.5 text-sm font-medium">{f('tone')}</p>
        <div className="flex flex-wrap gap-2">
          {([['neutral', 'toneNeutral'], ['faith', 'toneFaith'], ['fun', 'toneFun'], ['custom', 'toneCustom']] as [FamilyTone, FKey][]).map(([t, k]) => (
            <Chip key={t} active={p.tone === t} onClick={() => save(t === 'custom' ? { tone: t, template: p.template || tpl } : { tone: t })}>{f(k)}</Chip>
          ))}
        </div>
      </div>
      {!born && (
        <>
          <Field label={oneOffOn ? f('oneOffOn', { n: v.semana }) : f('text')}>
            <textarea ref={ref} rows={4} className={cx(inputCls, 'leading-snug')} value={oneOffOn ? p.oneOff!.text : tpl}
              onChange={(e) => (oneOffOn ? save({ oneOff: { week: v.semana, text: e.target.value } }) : save({ tone: 'custom', template: e.target.value }))} />
          </Field>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-stone-500">{f('insert')}</span>
            {vars.map(([n, k]) => <button key={n} onClick={() => insert(n)} className="rounded-md bg-brand-50 px-2 py-1 font-semibold text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">{f(k)}</button>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {oneOffOn
              ? <Button variant="secondary" onClick={() => save({ oneOff: undefined })}>{f('oneOffClear')}</Button>
              : <Button variant="secondary" onClick={() => save({ oneOff: { week: v.semana, text: weeklyText(p, v, locale) } })}>{f('oneOff')}</Button>}
            {p.tone === 'custom' && !oneOffOn && <Button variant="ghost" onClick={() => save({ tone: 'neutral', template: undefined })}>{f('restore')}</Button>}
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">{f('preview')}</p>
            <div className="flex gap-3 rounded-xl bg-[#dcf8c6] p-3 text-sm leading-snug text-stone-800 dark:bg-sage-700/30 dark:text-stone-100">
              <img src={fetusImage(gestationAt(baby.dueDate).weeks)} alt="" className="h-14 w-14 shrink-0" />
              <span>{weeklyText(p, v, locale)}</span>
            </div>
          </div>
        </>
      )}
      {p.mode !== 'link' && (
        <Button className="w-full bg-[#25d366]! py-3 hover:bg-[#1ebe5b]! active:bg-[#1aa851]!" onClick={share.send}>{f('sendNow')}</Button>
      )}
      {p.mode !== 'link' && share.sent && <p className="text-center text-xs font-medium text-sage-700 dark:text-sage-100">{f('sent')}</p>}
    </Card>
    </div>
  )
}

const SUGGESTIONS: [string, FKey][] = [['👩', 'sugMom'], ['👨', 'sugDad'], ['🥂', 'sugFriends'], ['⛪', 'sugChurch'], ['💼', 'sugWork'], ['🌎', 'sugAbroad']]
const EMOJIS = ['👩', '👨', '👵', '👴', '🥂', '⛪', '💼', '🌎', '🏡', '💚', '⭐', '🐣']

function LinksCard({ baby, settings, p, save }: { baby: Baby; settings: Settings; p: FamilyPrefs; save: (x: Partial<FamilyPrefs>) => Promise<void> | void }) {
  const { locale } = useI18n()
  const f = (k: FKey, v?: Record<string, string | number>) => ft(locale, k, v)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [editing, setEditing] = useState<FamilyLink | null>(null)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let alive = true
    syncFamilyLinks(baby, settings).then((ok) => alive && setOffline(!ok)).then(() =>
      Promise.all(p.links.map((l) => fetchFamilyOwner(l.slug, l.token).then((r) => [l.slug, r.subscribers] as const).catch(() => [l.slug, 0] as const))),
    ).then((r) => alive && r && setCounts(Object.fromEntries(r)))
    return () => { alive = false }
  }, [p.links.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const shareText = (l: FamilyLink) => `${l.message?.trim() ? l.message.trim() + '\n\n' : ''}${ft(l.locale, 'linkShareText', { nome: baby.name })} ${familyUrl(l.slug)}`

  async function create(emoji: string, name: string) {
    const l: FamilyLink = { id: uid(), slug: makeSlug(), token: makeSlug(32), name, emoji, locale, show: { fetus: true, size: true, dates: true, gifts: false }, createdAt: Date.now() }
    await save({ links: [...p.links, l] })
    setCreating(false)
    setEditing(l)
  }

  return (
    <Card className="space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{f('linksTitle')}</h2><HelpButton topic="familyLinks" locale={locale} /></div>
        <p className="text-sm text-stone-500">{f('linksHint')}</p>
      </div>
      {offline && <p className="rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-900/20 dark:text-amber-100">{f('offline')}</p>}
      {p.links.map((l) => (
        <div key={l.id} className="rounded-2xl p-3 ring-1 ring-sand-200 dark:ring-stone-700">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{l.emoji} {l.name}</span>
            <span className="shrink-0 text-xs text-stone-500">{f('people', { n: counts[l.slug] ?? 0 })}</span>
          </div>
          <p className="truncate text-xs text-stone-500">{familyUrl(l.slug).replace(/^https?:\/\//, '')} · {l.locale}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText(l))}`} target="_blank" rel="noreferrer" className="rounded-lg bg-[#25d366] py-2 text-center text-xs font-semibold text-white">{f('send')}</a>
            <button className="rounded-lg bg-sand-100 py-2 text-xs font-semibold dark:bg-stone-800" onClick={async () => { await navigator.clipboard.writeText(shareText(l)); setCopied(l.id); setTimeout(() => setCopied(null), 1500) }}>{copied === l.id ? f('copied') : f('copy')}</button>
            <button className="rounded-lg bg-sand-100 py-2 text-xs font-semibold dark:bg-stone-800" onClick={() => setEditing(l)}>{f('edit')}</button>
          </div>
        </div>
      ))}
      <Button className="w-full bg-sage-600 hover:bg-sage-700 active:bg-sage-700" onClick={() => setCreating(true)}>{f('newLink')}</Button>

      <Sheet open={creating} onClose={() => setCreating(false)} title={f('newLink').replace('＋ ', '')}>
        <p className="mb-3 text-sm text-stone-500">{f('suggestions')}</p>
        <div className="grid grid-cols-2 gap-2">
          {SUGGESTIONS.map(([e, k]) => (
            <button key={k} onClick={() => create(e, f(k))} className="rounded-xl bg-white p-3 text-left text-sm font-semibold ring-1 ring-sand-200 dark:bg-stone-800 dark:ring-stone-700">{e} {f(k)}</button>
          ))}
        </div>
      </Sheet>

      {editing && <LinkEditor key={editing.id} link={editing} settings={settings} onClose={() => setEditing(null)}
        onSave={async (l) => { await save({ links: p.links.map((x) => (x.id === l.id ? l : x)) }); setEditing(null) }}
        onDisable={async (l) => { await disableFamily(l.slug, l.token).catch(() => {}); await save({ links: p.links.filter((x) => x.id !== l.id) }); setEditing(null) }}
        onRegen={async (l) => {
          await disableFamily(l.slug, l.token).catch(() => {})
          await save({ links: p.links.map((x) => (x.id === l.id ? { ...l, slug: makeSlug(), token: makeSlug(32) } : x)) })
          setEditing(null)
        }} />}
    </Card>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm ring-1 ring-sand-200 dark:ring-stone-700">
      <span>{label}</span>
      <span className={cx('relative h-6 w-10 shrink-0 rounded-full transition', on ? 'bg-sage-600' : 'bg-stone-300 dark:bg-stone-600')}>
        <span className={cx('absolute top-1 h-4 w-4 rounded-full bg-white transition-all', on ? 'left-5' : 'left-1')} />
      </span>
    </button>
  )
}

function LinkEditor({ link, settings, onClose, onSave, onDisable, onRegen }: {
  link: FamilyLink; settings: Settings; onClose: () => void
  onSave: (l: FamilyLink) => void; onDisable: (l: FamilyLink) => void; onRegen: (l: FamilyLink) => void
}) {
  const { locale } = useI18n()
  const f = (k: FKey, v?: Record<string, string | number>) => ft(locale, k, v)
  const [l, setL] = useState(link)
  const show = (k: keyof FamilyLink['show'], v: boolean) => setL({ ...l, show: { ...l.show, [k]: v } })
  return (
    <Sheet open onClose={onClose} title={`${l.emoji} ${l.name}`}>
      <div className="space-y-4">
        <Field label={f('linkName')}>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => <button key={e} onClick={() => setL({ ...l, emoji: e })} className={cx('h-9 w-9 rounded-lg text-lg', l.emoji === e ? 'bg-brand-100 ring-2 ring-brand-400' : 'bg-sand-100 dark:bg-stone-800')}>{e}</button>)}
          </div>
          <input className={inputCls} value={l.name} maxLength={40} onChange={(e) => setL({ ...l, name: e.target.value })} />
        </Field>
        <Field label={f('linkMsg')}>
          <textarea rows={2} className={inputCls} value={l.message ?? ''} maxLength={500} placeholder={f('linkMsgPh')} onChange={(e) => setL({ ...l, message: e.target.value })} />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-medium">{f('linkShows')}</p>
          <Toggle on={l.show.fetus} onChange={(v) => show('fetus', v)} label={f('showFetus')} />
          <Toggle on={l.show.size} onChange={(v) => show('size', v)} label={f('showSize')} />
          <Toggle on={l.show.dates} onChange={(v) => show('dates', v)} label={f('showDates')} />
          <Toggle on={l.show.gifts && !!settings.giftListSlug} onChange={(v) => settings.giftListSlug && show('gifts', v)} label={f('showGifts')} />
          {!settings.giftListSlug && <p className="text-xs text-stone-500">{f('showGiftsNone')}</p>}
        </div>
        <Field label={f('linkLang')} hint={f('linkTz')}>
          <Segmented value={l.locale} onChange={(v: Locale) => setL({ ...l, locale: v })} options={[{ value: 'pt-BR', label: '🇧🇷 PT-BR' }, { value: 'pt-PT', label: '🇵🇹 PT-PT' }, { value: 'en', label: 'EN' }]} />
        </Field>
        <Button className="w-full py-3" disabled={!l.name.trim()} onClick={() => onSave({ ...l, name: l.name.trim() })}>{f('save')}</Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => confirm(f('regenConfirm')) && onRegen(l)}>{f('regen')}</Button>
          <Button variant="secondary" className="text-red-600" onClick={() => confirm(f('disableConfirm')) && onDisable(l)}>{f('disable')}</Button>
        </div>
      </div>
    </Sheet>
  )
}

const DATE_EMOJIS = ['🎀', '🩻', '💧', '🕯️', '🎂', '⛪', '🏡', '✈️', '💚', '⭐']

function DatesCard({ p, save }: { p: FamilyPrefs; save: (x: Partial<FamilyPrefs>) => void }) {
  const { locale } = useI18n()
  const f = (k: FKey, v?: Record<string, string | number>) => ft(locale, k, v)
  const [adding, setAdding] = useState<SpecialDate | null>(null)
  const b = p.builtins
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{f('datesTitle')}</h2><HelpButton topic="familyDates" locale={locale} /></div>
      <p className="text-sm font-medium text-stone-500">{f('builtIn')}</p>
      <Toggle on={b.birth} onChange={(v) => save({ builtins: { ...b, birth: v } })} label={f('bBirth')} />
      <Toggle on={b.months} onChange={(v) => save({ builtins: { ...b, months: v } })} label={f('bMonths')} />
      <Toggle on={b.countdown} onChange={(v) => save({ builtins: { ...b, countdown: v } })} label={f('bCountdown')} />
      <p className="pt-1 text-sm font-medium text-stone-500">{f('mine')}</p>
      {[...p.dates].sort((a, c) => a.date.localeCompare(c.date)).map((d) => (
        <div key={d.id} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm ring-1 ring-sand-200 dark:ring-stone-700">
          <button className="min-w-0 flex-1 truncate text-left" onClick={() => setAdding(d)}>{d.emoji} {d.title} · {new Date(d.date + 'T12:00:00').toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })}</button>
          <button className="shrink-0 text-xs font-semibold text-red-600" onClick={() => save({ dates: p.dates.filter((x) => x.id !== d.id) })}>{f('remove')}</button>
        </div>
      ))}
      <Button className="w-full bg-sage-600 hover:bg-sage-700 active:bg-sage-700" onClick={() => setAdding({ id: uid(), emoji: '🎀', title: '', date: new Date().toISOString().slice(0, 10) })}>{f('addDate')}</Button>
      <p className="text-xs text-stone-500">{f('dateSug')}</p>

      {adding && (
        <Sheet open onClose={() => setAdding(null)} title={f('datesTitle')}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {DATE_EMOJIS.map((e) => <button key={e} onClick={() => setAdding({ ...adding, emoji: e })} className={cx('h-9 w-9 rounded-lg text-lg', adding.emoji === e ? 'bg-brand-100 ring-2 ring-brand-400' : 'bg-sand-100 dark:bg-stone-800')}>{e}</button>)}
            </div>
            <Field label={f('dateTitle')}><input className={inputCls} maxLength={60} placeholder={f('dateTitlePh')} value={adding.title} onChange={(e) => setAdding({ ...adding, title: e.target.value })} /></Field>
            <Field label={f('dateWhen')}><input type="date" className={inputCls} value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value })} /></Field>
            <Field label={f('dateMsg')} hint={f('dateHint')}><textarea rows={2} className={inputCls} maxLength={280} placeholder={f('dateMsgPh')} value={adding.message ?? ''} onChange={(e) => setAdding({ ...adding, message: e.target.value })} /></Field>
            <Button className="w-full py-3" disabled={!adding.title.trim() || !adding.date} onClick={() => {
              const d = { ...adding, title: adding.title.trim() }
              save({ dates: p.dates.some((x) => x.id === d.id) ? p.dates.map((x) => (x.id === d.id ? d : x)) : [...p.dates, d] })
              setAdding(null)
            }}>{f('save')}</Button>
          </div>
        </Sheet>
      )}
    </Card>
  )
}
