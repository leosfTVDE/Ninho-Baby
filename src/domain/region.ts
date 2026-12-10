import type { ClimateZone, Hemisphere, Locale } from './types'

export interface RegionGuess { place?: 'PT' | 'BR'; hemisphere?: Hemisphere; climate?: ClimateZone }

// Brazilian time zones where it is hot all year (North/Northeast); São Paulo's zone spans too many climates to guess.
const BR_HOT = ['Recife', 'Fortaleza', 'Belem', 'Maceio', 'Bahia', 'Manaus', 'Araguaina', 'Porto_Velho', 'Boa_Vista', 'Rio_Branco', 'Santarem', 'Noronha', 'Cuiaba']
const BR_ALL = [...BR_HOT, 'Sao_Paulo', 'Campo_Grande', 'Eirunepe']
const SOUTH = /^(Australia\/|Pacific\/(Auckland|Fiji|Chatham)|America\/(Argentina\/|Santiago|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Windhoek|Harare|Lusaka|Luanda))/
const NORTH = /^(Europe\/|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Toronto|Vancouver|Mexico_City|Anchorage)|Asia\/|Atlantic\/(Madeira|Azores|Canary|Reykjavik))/

/**
 * A suggestion from the device's time zone (falling back to the language), shown as
 * "use suggestion": never pre-selected, the parent always confirms.
 */
export function guessRegion(locale: Locale, tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''): RegionGuess {
  const city = tz.split('/').pop() ?? ''
  if (tz === 'Europe/Lisbon' || tz === 'Atlantic/Madeira' || tz === 'Atlantic/Azores') return { place: 'PT', hemisphere: 'north', climate: 'temperate' }
  if (tz.startsWith('America/') && BR_ALL.includes(city)) return { place: 'BR', hemisphere: 'south', climate: BR_HOT.includes(city) ? 'tropical' : undefined }
  if (SOUTH.test(tz)) return { hemisphere: 'south' }
  if (NORTH.test(tz)) return { hemisphere: 'north' }
  if (locale === 'pt-BR') return { place: 'BR', hemisphere: 'south' }
  if (locale === 'pt-PT') return { place: 'PT', hemisphere: 'north', climate: 'temperate' }
  return {}
}
