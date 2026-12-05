/**
 * Stage-by-stage fetal images (AI-generated for Ninho Baby, cropped into
 * transparent circles, served from /public/fetus). Weeks are gestational.
 */
export interface FetusStage {
  id: string
  /** First gestational week this image applies to. */
  from: number
}

export const FETUS_STAGES: FetusStage[] = [
  { id: 'zygote', from: 0 },
  { id: 'blastocyst', from: 3 },
  { id: 'embryo', from: 5 },
  { id: 'limbs', from: 7 },
  { id: 'fetus', from: 9 },
  { id: 'growing', from: 14 },
  { id: 'chubby', from: 22 },
  { id: 'headdown', from: 30 },
]

export function stageForWeek(week: number): FetusStage {
  let s = FETUS_STAGES[0]
  for (const st of FETUS_STAGES) if (st.from <= week) s = st
  return s
}

export const fetusImage = (week: number) => `/fetus/${stageForWeek(week).id}.webp`
