import { fetusImage } from './fetusArt'

/** The baby at its current stage of development, inside the amniotic sac. */
export function FetusArt({ week, className }: { week: number; className?: string }) {
  return <img src={fetusImage(week)} alt="" width={256} height={256} loading="lazy" decoding="async" className={className} />
}
