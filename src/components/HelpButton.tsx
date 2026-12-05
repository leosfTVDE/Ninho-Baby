import { useState } from 'react'
import { Button, Sheet, cx } from './ui'
import { HELP_LABELS, helpTopic, type HelpKey } from '../features/help/topics'
import type { Locale } from '../domain/types'

/** Small "Como funciona?" chip that opens a short explainer: how it works / what you do / what the app does on its own. */
export function HelpButton({ topic, locale, compact, className }: { topic: HelpKey; locale: Locale; compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false)
  const L = HELP_LABELS[locale]
  const h = helpTopic(topic, locale)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`${L.open} ${h.title}`}
        className={cx('relative inline-flex shrink-0 items-center gap-1 after:absolute after:-inset-2 after:content-[""] rounded-full bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-100 dark:bg-stone-800 dark:text-brand-200 dark:ring-stone-700',
          compact ? 'h-7 w-7 justify-center text-sm' : 'px-2.5 py-1 text-xs', className)}>
        <span className={cx('grid place-items-center rounded-full bg-brand-500 font-bold text-white', compact ? 'h-5 w-5 text-[11px]' : 'h-4 w-4 text-[10px]')}>?</span>
        {!compact && L.open}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`${L.how}: ${h.title}`}>
        <div className="space-y-4 text-sm leading-relaxed">
          <p className="text-[15px]">{h.how}</p>
          <section>
            <h3 className="mb-1.5 font-semibold">{L.you}</h3>
            <ul className="space-y-1.5">{h.you.map((x) => <li key={x} className="flex gap-2"><span className="text-brand-500">•</span><span>{x}</span></li>)}</ul>
          </section>
          <section className="rounded-2xl bg-sage-50 p-3 dark:bg-sage-700/20">
            <h3 className="mb-1.5 font-semibold text-sage-700 dark:text-sage-100">{L.app}</h3>
            <ul className="space-y-1.5">{h.app.map((x) => <li key={x} className="flex gap-2"><span className="text-sage-600">✓</span><span>{x}</span></li>)}</ul>
          </section>
          {h.tip && <p className="rounded-2xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-900/20 dark:text-amber-100"><b>{L.tip}:</b> {h.tip}</p>}
          <Button className="w-full" onClick={() => setOpen(false)}>{L.ok}</Button>
        </div>
      </Sheet>
    </>
  )
}
