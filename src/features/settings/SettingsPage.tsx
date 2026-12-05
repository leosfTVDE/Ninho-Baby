import { HelpButton } from '../../components/HelpButton'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { saveSettings, touch } from '../../db/hooks'
import { recalcEnxoval } from '../../db/enxovalOps'
import { Badge, Button, Card, Field, inputCls, PageHeader, Segmented, Stepper } from '../../components/ui'
import { entitlementsFor, MONETIZATION_ENABLED, PRICING } from '../../domain/plans'
import { money } from '../../lib/format'
import { ft } from '../family/strings'
import type { Baby, ClimateZone, Currency, Locale, Settings } from '../../domain/types'

type BIPEvent = Event & { prompt: () => Promise<void> }

import { logout } from '../../lib/auth'
import InvitesCard from './InvitesCard'

export default function SettingsPage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const [install, setInstall] = useState<BIPEvent | null>(null)
  const [b, setB] = useState(baby)
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setInstall(e as BIPEvent) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  const price = PRICING[settings.currency]

  async function exportData() {
    const [babies, items, garments] = await Promise.all([db.babies.toArray(), db.items.toArray(), db.garments.toArray()])
    const data = { exportedAt: new Date().toISOString(), babies, items, garments: garments.map(({ photo, ...g }) => ({ ...g, hasPhoto: !!photo })) }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = `ninho-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  return (
    <div className="space-y-4">
      <PageHeader help={<HelpButton topic="settings" locale={locale} />} title={t('settings.title')} />

      <Card className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">{(localStorage.getItem('ninho.auth.email') ?? '?')[0].toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-stone-500">{t('auth.account')}</p>
          <p className="truncate font-medium">{localStorage.getItem('ninho.auth.email')}</p>
        </div>
        <Button variant="secondary" onClick={() => { if (confirm(t('auth.logoutConfirm'))) logout() }}>{t('auth.logout')}</Button>
      </Card>

      <InvitesCard locale={settings.locale} />

      <Link to="/familia" className="flex items-center gap-3 rounded-2xl bg-sage-50 p-4 ring-1 ring-sage-200 dark:bg-sage-700/20 dark:ring-sage-700">
        <span className="text-2xl">👨‍👩‍👧</span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">{ft(settings.locale, 'settingsCard')}</span><span className="block text-xs text-stone-500">{ft(settings.locale, 'settingsCardHint')}</span></span>
        <span className="text-stone-400">›</span>
      </Link>

      <Card className="space-y-4">
        <h2 className="font-semibold">{t('settings.baby')}</h2>
        <Field label={t('onboarding.babyName')}><input className={inputCls} value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} /></Field>
        <Field label={b.birthDate ? t('onboarding.birthDate') : t('onboarding.dueDate')}>
          <input type="date" className={inputCls} value={b.birthDate ?? b.dueDate} onChange={(e) => setB(b.birthDate ? { ...b, birthDate: e.target.value } : { ...b, dueDate: e.target.value })} />
        </Field>
        {!b.birthDate && (
          <Button variant="secondary" onClick={() => setB({ ...b, birthDate: new Date().toISOString().slice(0, 10) })}>👶 {t('onboarding.born')} → {t('onboarding.yes')}</Button>
        )}
        <Button onClick={async () => { await db.babies.put(touch(b)); await recalcEnxoval(b.id) }} disabled={JSON.stringify(b) === JSON.stringify(baby)}>{t('common.save')}</Button>
      </Card>

      <Card className="space-y-4">
        <Field label={t('settings.language')}>
          <Segmented value={settings.locale} onChange={(l: Locale) => saveSettings({ locale: l })} options={[{ value: 'pt-BR', label: 'PT-BR' }, { value: 'pt-PT', label: 'PT-PT' }, { value: 'en', label: 'EN' }]} />
        </Field>
        <Field label={t('settings.currency')}>
          <select className={inputCls} value={settings.currency} onChange={(e) => saveSettings({ currency: e.target.value as Currency })}>
            {(['BRL', 'EUR', 'USD', 'GBP'] as Currency[]).map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={t('settings.theme')}>
          <Segmented value={settings.theme} onChange={(theme) => saveSettings({ theme })} options={[{ value: 'system', label: t('settings.themeSystem') }, { value: 'light', label: t('settings.themeLight') }, { value: 'dark', label: t('settings.themeDark') }]} />
        </Field>
        <Field label={t('onboarding.climate')}>
          <select className={inputCls} value={settings.climate} onChange={async (e) => { await saveSettings({ climate: e.target.value as ClimateZone }); await recalcEnxoval(baby.id) }}>
            {(['tropical', 'temperate', 'cold'] as ClimateZone[]).map((c) => <option key={c} value={c}>{t(`climate.${c}`)}</option>)}
          </select>
        </Field>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{t('settings.laundry')}</span>
          <span className="flex items-center gap-2"><Stepper value={settings.laundryEveryDays} min={1} onChange={async (n) => { await saveSettings({ laundryEveryDays: n }); await recalcEnxoval(baby.id) }} /> <span className="text-sm">{t('settings.days')}</span></span>
        </div>
      </Card>

      {MONETIZATION_ENABLED && <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t('settings.plan')}</h2>
          <Badge tone={settings.plan === 'pro' ? 'sage' : 'neutral'}>{settings.plan === 'pro' ? t('settings.pro') : t('settings.free')}</Badge>
        </div>
        {settings.plan === 'free' && (
          <>
            <p className="text-sm text-stone-600 dark:text-stone-400">{t('settings.proPitch')}</p>
            <p className="text-sm font-semibold">{money(price.monthly, settings.currency, locale)}{t('settings.perMonth')} · {money(price.yearly, settings.currency, locale)}{t('settings.perYear')}</p>
            <Button className="w-full" onClick={() => { saveSettings({ plan: 'pro' }); alert(t('settings.proSoon')) }}>{t('settings.upgrade')}</Button>
          </>
        )}
        <p className="text-xs text-stone-500">{t('settings.aiScans')}: {entitlementsFor(settings.plan).aiScansPerMonth} {t('settings.perMonthLong')} · {entitlementsFor(settings.plan).maxGarments === Infinity ? '∞' : entitlementsFor(settings.plan).maxGarments} {t('common.pieces')}</p>
      </Card>}

      <Card className="space-y-2">
        <Link to="?tour=1" className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold ring-1 ring-sand-200 hover:bg-sand-100 dark:bg-stone-800 dark:ring-stone-700">❓ {t('settings.howItWorks')}</Link>
        {settings.firstStepsDismissed && <Button variant="secondary" className="w-full" onClick={() => saveSettings({ firstStepsDismissed: false })}>✅ {t('firstSteps.show')}</Button>}
        {install && <Button variant="secondary" className="w-full" onClick={() => install.prompt()}>📲 {t('settings.install')}</Button>}
        <Button variant="secondary" className="w-full" onClick={exportData} disabled={!entitlementsFor(settings.plan).exportData}>{t('settings.export')}</Button>
        <Button variant="ghost" className="w-full text-red-600" onClick={async () => { if (confirm(t('settings.resetConfirm'))) { await db.delete(); location.href = '/' } }}>{t('settings.reset')}</Button>
        <p className="pt-2 text-center text-xs text-stone-500">{t('settings.privacy')}</p>
      </Card>
    </div>
  )
}
