import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')
export { cx }

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-sm',
    secondary: 'bg-white text-ink-900 ring-1 ring-sand-200 hover:bg-sand-100 dark:bg-stone-800 dark:text-stone-100 dark:ring-stone-700 dark:hover:bg-stone-700',
    ghost: 'text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-stone-800',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return (
    <button
      {...p}
      className={cx('inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:pointer-events-none', v[variant], className)}
    />
  )
}

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={cx('rounded-2xl bg-white p-4 ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800', className)}>{children}</div>
}

export function Chip({ active, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      {...p}
      className={cx(
        'shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ring-1',
        active ? 'bg-brand-500 text-white ring-brand-500' : 'bg-white text-stone-700 ring-sand-200 hover:bg-sand-100 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-700',
        className,
      )}
    />
  )
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-sage-500 transition-all" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'brand' | 'sage' | 'warn'; children: ReactNode }) {
  const t = {
    neutral: 'bg-sand-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
    brand: 'bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-200',
    sage: 'bg-sage-100 text-sage-700 dark:bg-sage-700/30 dark:text-sage-100',
    warn: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  }
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', t[tone])}>{children}</span>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
      {children}
      {hint && <span className="block text-xs text-stone-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl bg-white px-3 py-2.5 text-base ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-brand-400 dark:bg-stone-800 dark:ring-stone-700'

export function Stepper({ value, onChange, min = 0 }: { value: number; onChange: (v: number) => void; min?: number }) {
  return (
    <div className="inline-flex items-center rounded-xl ring-1 ring-sand-200 dark:ring-stone-700">
      <button type="button" aria-label="-" className="px-3 py-1.5 text-lg" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="min-w-8 text-center font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="+" className="px-3 py-1.5 text-lg" onClick={() => onChange(value + 1)}>+</button>
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        className="animate-sheet safe-bottom max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-sand-50 p-5 sm:max-w-lg sm:rounded-3xl dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand-200 sm:hidden dark:bg-stone-700" />
        <h2 className="mb-4 text-lg font-bold">{title}</h2>
        {children}
        {/* Room for the host's floating badge so it never covers the sheet's buttons. */}
        <div className="h-14 sm:hidden" aria-hidden />
      </div>
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-sand-100 p-1 dark:bg-stone-800">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx('flex-1 rounded-lg px-3 py-2 text-sm font-medium transition', value === o.value ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
