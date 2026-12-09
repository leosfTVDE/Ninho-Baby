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
import { recognizeGarment, sendAiFeedback, type RecognizeResult } from '../../lib/api'
import { monthKey } from '../../lib/format'
import { uid } from '../../lib/id'
import type { Baby, GarmentCondition, Settings, SizeCode } from '../../domain/types'

const RECOG = CATALOG.filter((c) => c.recognizable)

interface Draft {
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

export default function AddGarmentSheet({ open, onClose, baby, settings, garmentCount, onSaved }: {
  open: boolean; onClose: () => void; onSaved?: (size: SizeCode) => void; baby: Baby; settings: Settings; garmentCount: number
}) {
  const { t, locale } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const ent = entitlementsFor(settings.plan)
  const scansUsed = settings.photoScansMonth === monthKey() ? settings.photoScansThisMonth : 0
  const scansLeft = Math.max(0, ent.aiScansPerMonth - scansUsed)
  const fresh = (): Draft => ({ categoryId: 'body_short', size: currentSize(ageInMonths(babyRef(baby))), qty: 1, condition: 'new' })
  const [photo, setPhoto] = useState<Blob>()
  // One photo can hold several pieces (a top and shorts...): one draft per piece, edited one at a time.
  const [ds, setDs] = useState<Draft[]>(() => [fresh()])
  const [cur, setCur] = useState(0)
  const [ai, setAi] = useState<{ tokens: string[]; confidence: number }>()
  const d = ds[Math.min(cur, ds.length - 1)]
  const setD = (next: Draft) => setDs((xs) => xs.map((x, i) => (i === cur ? next : x)))
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'ok' | 'failed' | 'offline'>('idle')
  const atLimit = garmentCount >= ent.maxGarments

  useEffect(() => {
    if (open) reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function reset(size?: SizeCode) {
    setPhoto(undefined); setDs([{ ...fresh(), ...(size ? { size } : {}) }]); setCur(0); setAi(undefined); setStatus('idle')
  }

  function toDraft(r: Omit<RecognizeResult, 'items'>, base: Draft): Draft {
    const size = (SIZES.some((s) => s.code === r.size) ? (r.size as SizeCode) : parseSizeTag(r.sizeTagText ?? undefined)) ?? undefined
    return {
      ...base,
      categoryId: CATEGORY_BY_ID[r.categoryId] ? r.categoryId : base.categoryId,
      size: size ?? base.size,
      colorName: r.colorName && (COLOR_KEYS.includes(r.colorName) || r.colorName === 'multicolor') ? r.colorName : base.colorName,
      colorHex: r.colorHex && /^#[0-9a-f]{6}$/i.test(r.colorHex) ? r.colorHex : base.colorHex,
      pattern: r.pattern ?? undefined,
      brand: r.brand ?? undefined,
      aiConfidence: r.confidence,
    }
  }

  async function onFile(file?: File) {
    if (!file) return
    const small = await resizeImage(file)
    const hex = await dominantColor(small)
    const base: Draft = { ...ds[0], colorHex: hex, colorName: nearestColorName(hex) }
    setPhoto(small); setDs([base]); setCur(0); setAi(undefined)
    if (!navigator.onLine) return setStatus('offline')
    if (scansLeft <= 0) return setStatus('failed')
    setStatus('analyzing')
    try {
      const r = await recognizeGarment(await blobToBase64(small), locale, settings.aiLessons ?? [])
      await saveSettings({ photoScansMonth: monthKey(), photoScansThisMonth: scansUsed + 1 })
      const found = (r.items?.length ? r.items : [r]).slice(0, 4).map((x) => toDraft(x, base))
      setDs(found); setCur(0)
      setAi({ tokens: found.map(tokenOf), confidence: Math.min(...found.map((x) => x.aiConfidence ?? 0)) })
      setStatus('ok')
    } catch {
      setStatus('failed')
    }
  }

  async function save(next: boolean) {
    if (atLimit) return
    const now = Date.now()
    await db.garments.bulkPut(ds.map((x, i) => ({ id: uid(), babyId: baby.id, ...x, photo, useCount: 0, inLaundry: 0, createdAt: now + i, updatedAt: now + i })))
    if (ai) {
      const final = ds.map(tokenOf)
      // A correction becomes a lesson for this parent's next photos, and goes (anonymously) into the shared error report.
      if ([...final].sort().join() !== [...ai.tokens].sort().join()) {
        await saveSettings({ aiLessons: [...(settings.aiLessons ?? []), { ai: ai.tokens, final }].slice(-8) })
      }
      void sendAiFeedback({ ai: ai.tokens, final, confidence: ai.confidence })
    }
    onSaved?.(d.size)
    if (next) reset(d.size); else onClose()
  }

  function addPiece() {
    setDs((xs) => [...xs, { ...fresh(), size: d.size, brand: d.brand }]); setCur(ds.length)
  }
  function removePiece() {
    setDs((xs) => xs.filter((_, i) => i !== cur)); setCur((c) => Math.max(0, c - 1))
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('wardrobe.addTitle')}>
      {/* Two inputs: "capture" opens the camera directly; without it the phone offers the photo library. */}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <div className="space-y-4">
        <div className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl bg-sand-100 ring-1 ring-sand-200 dark:bg-stone-800 dark:ring-stone-700">
          {photo ? <PhotoPreview blob={photo} /> : (
            <div className="flex w-full flex-col items-center gap-3 px-6">
              <IconCamera width={34} height={34} className="text-stone-400" />
              <button type="button" onClick={() => fileRef.current?.click()} className="w-full max-w-xs rounded-xl bg-brand-600 py-3 font-semibold text-white">📷 {t('wardrobe.takePhoto')}</button>
              <button type="button" onClick={() => galleryRef.current?.click()} className="w-full max-w-xs rounded-xl bg-white py-3 font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-700">🖼️ {t('wardrobe.fromGallery')}</button>
            </div>
          )}
          {status === 'analyzing' && <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/50 py-2 text-sm text-white"><IconSparkle className="animate-pulse" width={18} />{t('wardrobe.analyzing')}</span>}
        </div>
        {photo && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="rounded-xl py-2.5 text-sm font-semibold ring-1 ring-sand-200 dark:ring-stone-700">📷 {t('wardrobe.retake')}</button>
            <button type="button" onClick={() => galleryRef.current?.click()} className="rounded-xl py-2.5 text-sm font-semibold ring-1 ring-sand-200 dark:ring-stone-700">🖼️ {t('wardrobe.fromGallery')}</button>
          </div>
        )}
        {status === 'ok' && <p className="text-sm text-sage-700 dark:text-sage-100">✨ {ds.length > 1 ? t('wardrobe.aiOkMany', { n: ds.length }) : t('wardrobe.aiOk', { pct: Math.round((d.aiConfidence ?? 0) * 100) })}</p>}
        {photo && status !== 'analyzing' && (
          <div className="rounded-2xl bg-sand-100 p-3 dark:bg-stone-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">{t('wardrobe.piecesInPhoto')}</p>
            <div className="flex flex-wrap gap-2">
              {ds.map((x, i) => (
                <Chip key={i} active={i === cur} onClick={() => setCur(i)}>{i + 1} · {CATEGORY_BY_ID[x.categoryId]?.icon} {CATEGORY_BY_ID[x.categoryId]?.name[locale]}</Chip>
              ))}
              {ds.length < 4 && <Chip active={false} onClick={addPiece}>＋ {t('wardrobe.addPiece')}</Chip>}
            </div>
            {ds.length > 1 && <button type="button" onClick={removePiece} className="mt-2 text-xs font-semibold text-stone-500 underline">{t('wardrobe.removePiece', { n: cur + 1 })}</button>}
          </div>
        )}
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
          <Button className="flex-1" onClick={() => save(false)} disabled={atLimit || status === 'analyzing'}>{ds.length > 1 ? t('wardrobe.saveMany', { n: ds.length }) : t('common.save')}</Button>
        </div>
      </div>
    </Sheet>
  )
}

function PhotoPreview({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u) }, [blob])
  return url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-contain" /> : null
}

/** "category:size": the only thing that leaves the phone about a correction. */
function tokenOf(x: Draft) { return `${x.categoryId}:${x.size}` }
