import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { saveSettings } from '../../db/hooks'
import { Button, Chip, Field, inputCls, Sheet, Stepper } from '../../components/ui'
import { IconCamera, IconSparkle } from '../../components/icons'
import { CATALOG, CATEGORY_BY_ID } from '../../domain/catalog'
import { currentSize, ageInMonths, parseSizeTag, SIZES, sizeLabel } from '../../domain/sizes'
import { babyRef } from '../../domain/stock'
import { entitlementsFor, MONETIZATION_ENABLED } from '../../domain/plans'
import { blobToBase64, COLOR_KEYS, dominantColor, nearestColorName, resizeImage } from '../../lib/image'
import { recognizeGarment } from '../../lib/api'
import { monthKey } from '../../lib/format'
import { uid } from '../../lib/id'
import type { Baby, GarmentCondition, Settings, SizeCode } from '../../domain/types'

const RECOG = CATALOG.filter((c) => c.recognizable)

interface Draft {
  photo?: Blob
  categoryId: string
  size: SizeCode
  colorName?: string
  colorHex?: string
  pattern?: string
  brand?: string
  qty: number
  condition: GarmentCondition
  aiConfidence?: number
}

export default function AddGarmentSheet({ open, onClose, baby, settings, garmentCount, startWithCamera, onSaved }: {
  open: boolean; onClose: () => void; onSaved?: (size: SizeCode) => void; baby: Baby; settings: Settings; garmentCount: number; startWithCamera: boolean
}) {
  const { t, locale } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const ent = entitlementsFor(settings.plan)
  const scansUsed = settings.photoScansMonth === monthKey() ? settings.photoScansThisMonth : 0
  const scansLeft = Math.max(0, ent.aiScansPerMonth - scansUsed)
  const fresh = (): Draft => ({ categoryId: 'body_short', size: currentSize(ageInMonths(babyRef(baby))), qty: 1, condition: 'new' })
  const [d, setD] = useState<Draft>(fresh)
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'ok' | 'failed' | 'offline'>('idle')
  const atLimit = garmentCount >= ent.maxGarments

  useEffect(() => {
    if (open) { setD(fresh()); setStatus('idle'); if (startWithCamera) setTimeout(() => fileRef.current?.click(), 50) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function onFile(file?: File) {
    if (!file) return
    const small = await resizeImage(file)
    const hex = await dominantColor(small)
    setD((x) => ({ ...x, photo: small, colorHex: hex, colorName: nearestColorName(hex) }))
    if (!navigator.onLine) return setStatus('offline')
    if (scansLeft <= 0) return setStatus('failed')
    setStatus('analyzing')
    try {
      const r = await recognizeGarment(await blobToBase64(small), locale)
      await saveSettings({ photoScansMonth: monthKey(), photoScansThisMonth: scansUsed + 1 })
      const size = (SIZES.some((s) => s.code === r.size) ? (r.size as SizeCode) : parseSizeTag((r as { sizeTagText?: string }).sizeTagText)) ?? undefined
      setD((x) => ({
        ...x,
        categoryId: CATEGORY_BY_ID[r.categoryId] ? r.categoryId : x.categoryId,
        size: size ?? x.size,
        colorName: r.colorName && (COLOR_KEYS.includes(r.colorName) || r.colorName === 'multicolor') ? r.colorName : x.colorName,
        colorHex: r.colorHex && /^#[0-9a-f]{6}$/i.test(r.colorHex) ? r.colorHex : x.colorHex,
        pattern: r.pattern ?? undefined,
        brand: r.brand ?? undefined,
        aiConfidence: r.confidence,
      }))
      setStatus('ok')
    } catch {
      setStatus('failed')
    }
  }

  async function save(next: boolean) {
    if (atLimit) return
    const now = Date.now()
    await db.garments.put({ id: uid(), babyId: baby.id, ...d, useCount: 0, inLaundry: 0, createdAt: now, updatedAt: now })
    onSaved?.(d.size)
    if (next) { setD((x) => ({ ...fresh(), size: x.size })); setStatus('idle'); fileRef.current?.click() } else onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('wardrobe.addPhoto')}>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <div className="space-y-4">
        <button type="button" onClick={() => fileRef.current?.click()}
          className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl bg-sand-100 ring-1 ring-sand-200 dark:bg-stone-800 dark:ring-stone-700">
          {d.photo ? <PhotoPreview blob={d.photo} /> : (
            <span className="flex flex-col items-center gap-2 text-stone-500"><IconCamera width={36} height={36} />{t('wardrobe.addPhoto')}</span>
          )}
          {status === 'analyzing' && <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/50 py-2 text-sm text-white"><IconSparkle className="animate-pulse" width={18} />{t('wardrobe.analyzing')}</span>}
        </button>
        {status === 'ok' && <p className="text-sm text-sage-700 dark:text-sage-100">✨ {t('wardrobe.aiOk', { pct: Math.round((d.aiConfidence ?? 0) * 100) })}</p>}
        {status === 'failed' && <p className="text-sm text-amber-700 dark:text-amber-300">{scansLeft <= 0 ? t('wardrobe.limitReached') + ' ' : ''}{t('wardrobe.aiFailed')}</p>}
        {status === 'offline' && <p className="text-sm text-amber-700 dark:text-amber-300">{t('wardrobe.offlineHint')}</p>}
        {status === 'idle' && MONETIZATION_ENABLED && <p className="text-xs text-stone-500">{t('wardrobe.scansLeft', { n: scansLeft })}</p>}

        <Field label={t('wardrobe.category')}>
          <div className="flex flex-wrap gap-2">
            {RECOG.map((c) => <Chip key={c.id} active={d.categoryId === c.id} onClick={() => setD({ ...d, categoryId: c.id })}>{c.icon} {c.name[locale]}</Chip>)}
          </div>
        </Field>
        <Field label={t('common.size')}>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => <Chip key={s.code} active={d.size === s.code} onClick={() => setD({ ...d, size: s.code })}>{sizeLabel(s.code, locale)}</Chip>)}
          </div>
        </Field>
        <Field label={t('wardrobe.color')}>
          <div className="flex flex-wrap gap-2">
            {[...COLOR_KEYS, 'multicolor'].map((c) => (
              <Chip key={c} active={d.colorName === c} onClick={() => setD({ ...d, colorName: c, colorHex: c === d.colorName ? d.colorHex : undefined })}>{t(`color.${c}` as 'color.white')}</Chip>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('common.qty')}><Stepper value={d.qty} min={1} onChange={(qty) => setD({ ...d, qty })} /></Field>
          <Field label={t('wardrobe.brand')}><input className={inputCls} value={d.brand ?? ''} onChange={(e) => setD({ ...d, brand: e.target.value || undefined })} /></Field>
        </div>
        {atLimit && <p className="text-sm text-amber-700">{t('wardrobe.limitReached')}</p>}
        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          <Button variant="secondary" className="flex-1" onClick={() => save(true)} disabled={atLimit || status === 'analyzing'}><IconCamera width={18} /> {t('wardrobe.saveAndNext')}</Button>
          <Button className="flex-1" onClick={() => save(false)} disabled={atLimit || status === 'analyzing'}>{t('common.save')}</Button>
        </div>
      </div>
    </Sheet>
  )
}

function PhotoPreview({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u) }, [blob])
  return url ? <img src={url} alt="" className="h-full w-full object-cover" /> : null
}
