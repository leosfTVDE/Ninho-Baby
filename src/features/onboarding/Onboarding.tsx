import { useState } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n'
import { Button, Card, Field, inputCls, Segmented } from '../../components/ui'
import { generateEnxoval } from '../../domain/enxoval'
import { uid } from '../../lib/id'
import { StylePicker } from '../enxoval/EnxovalPage'
import type { ClimateZone, EnxovalStyle, Hemisphere, Locale, Settings } from '../../domain/types'

export default function Onboarding({ settings }: { settings: Settings }) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [born, setBorn] = useState<'yes' | 'no'>('no')
  const [date, setDate] = useState('')
  const [climate, setClimate] = useState<ClimateZone>(settings.climate)
  const [hemisphere, setHemisphere] = useState<Hemisphere>(settings.hemisphere)
  const [style, setStyle] = useState<EnxovalStyle>(settings.enxovalStyle ?? 'standard')
  const [busy, setBusy] = useState(false)

  async function setLocale(locale: Locale) {
    await db.settings.put({
      ...settings,
      locale,
      currency: locale === 'pt-BR' ? 'BRL' : locale === 'pt-PT' ? 'EUR' : settings.currency === 'BRL' ? 'USD' : settings.currency,
    })
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !date) return
    setBusy(true)
    const now = Date.now()
    const babyId = uid()
    await db.transaction('rw', db.babies, db.items, db.settings, async () => {
      await db.babies.put({ id: babyId, name: name.trim(), dueDate: date, birthDate: born === 'yes' ? date : undefined, createdAt: now, updatedAt: now })
      await db.items.bulkPut(generateEnxoval({ babyId, dueOrBirth: date, climate, hemisphere, style, laundryEveryDays: settings.laundryEveryDays }))
      await db.settings.put({ ...settings, climate, hemisphere, enxovalStyle: style, activeBabyId: babyId, onboarded: true })
    })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 text-center">
        <img src="/favicon.svg" alt="" className="mx-auto mb-4 h-16 w-16" />
        <h1 className="text-3xl font-bold tracking-tight">{t('onboarding.welcome')}</h1>
        <p className="mt-2 text-stone-500 dark:text-stone-400">{t('onboarding.intro')}</p>
      </div>
      <div className="mb-4 flex justify-center gap-2 text-sm">
        {(['pt-BR', 'pt-PT', 'en'] as Locale[]).map((l) => (
          <button key={l} onClick={() => setLocale(l)} className={settings.locale === l ? 'font-bold text-brand-600' : 'text-stone-500'}>
            {l === 'pt-BR' ? '🇧🇷 PT-BR' : l === 'pt-PT' ? '🇵🇹 PT-PT' : '🌍 EN'}
          </button>
        ))}
      </div>
      <Card>
        <form onSubmit={create} className="space-y-4">
          <Field label={t('onboarding.babyName')}>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.babyNamePh')} required autoFocus />
          </Field>
          <Field label={t('onboarding.born')}>
            <Segmented value={born} onChange={setBorn} options={[{ value: 'no', label: t('onboarding.no') }, { value: 'yes', label: t('onboarding.yes') }]} />
          </Field>
          <Field label={born === 'yes' ? t('onboarding.birthDate') : t('onboarding.dueDate')}>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label={t('onboarding.climate')}>
            <div className="grid gap-2">
              {(['tropical', 'temperate', 'cold'] as ClimateZone[]).map((c) => (
                <button type="button" key={c} onClick={() => setClimate(c)}
                  className={`rounded-xl px-3 py-2.5 text-left text-sm ring-1 ${climate === c ? 'bg-brand-50 ring-brand-400 dark:bg-stone-800' : 'ring-sand-200 dark:ring-stone-700'}`}>
                  {c === 'tropical' ? '☀️' : c === 'temperate' ? '🍂' : '❄️'} {t(`climate.${c}`)}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('onboarding.hemisphere')}>
            <Segmented value={hemisphere} onChange={setHemisphere} options={[{ value: 'south', label: t('onboarding.south') }, { value: 'north', label: t('onboarding.north') }]} />
          </Field>
          <Field label={t('onboarding.style')}>
            <StylePicker value={style} onChange={setStyle} />
          </Field>
          <Button className="w-full py-3 text-base" disabled={busy}>{t('onboarding.create')}</Button>
        </form>
      </Card>
    </div>
  )
}
