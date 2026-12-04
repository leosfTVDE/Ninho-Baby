import { fetusSvgInner } from './fetusArt'

/** Stage-accurate fetus inside the amniotic sac. Static, trusted markup. */
export function FetusArt({ week, className }: { week: number; className?: string }) {
  return <svg viewBox="0 0 120 120" className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: fetusSvgInner(week) }} />
}
