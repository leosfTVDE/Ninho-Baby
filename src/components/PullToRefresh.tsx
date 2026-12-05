import { useEffect, useState } from 'react'
import { refreshApp } from '../lib/update'

const TRIGGER = 72

/** Pull down at the top of the page to reload (and fetch the newest version). Only in the installed app, which has no native pull-to-refresh. */
export function PullToRefresh() {
  const [pull, setPull] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!standalone) return
    let startY = -1, d = 0, busy = false
    const blocked = (t: EventTarget | null) => t instanceof Element && !!t.closest('[role="dialog"],textarea,input,select,[data-no-ptr]')
    const onStart = (e: TouchEvent) => {
      if (busy || e.touches.length !== 1 || window.scrollY > 0 || blocked(e.target)) { startY = -1; return }
      startY = e.touches[0].clientY; d = 0
    }
    const onMove = (e: TouchEvent) => {
      if (startY < 0) return
      const dy = e.touches[0].clientY - startY
      if (dy <= 0 || window.scrollY > 0) { if (d) { d = 0; setPull(0) } return }
      d = Math.min(120, dy * 0.5)
      setPull(d)
    }
    const onEnd = () => {
      if (startY < 0) return
      startY = -1
      if (d >= TRIGGER) { busy = true; setLoading(true); setPull(TRIGGER); refreshApp() } else setPull(0)
      d = 0
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
    return () => {
      window.removeEventListener('touchstart', onStart); window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd); window.removeEventListener('touchcancel', onEnd)
    }
  }, [])

  if (!pull && !loading) return null
  const ready = pull >= TRIGGER
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center" style={{ transform: `translateY(calc(env(safe-area-inset-top) + ${pull - 40}px))`, transition: pull === 0 || loading ? 'transform .2s' : undefined }}>
      <div className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-md ring-1 ring-sand-200 dark:bg-stone-800 dark:ring-stone-700">
        <svg viewBox="0 0 24 24" className={`h-5 w-5 text-brand-600 ${loading ? 'animate-spin' : ''}`} style={loading ? undefined : { transform: `rotate(${pull * 3}deg)`, opacity: ready ? 1 : 0.5 }} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v4h-4" />
        </svg>
      </div>
    </div>
  )
}
