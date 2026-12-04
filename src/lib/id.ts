export const uid = () => crypto.randomUUID()

/** URL-safe short slug for public links (not guessable: ~71 bits). */
export function slug(len = 12) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, (b) => abc[b % abc.length]).join('')
}
