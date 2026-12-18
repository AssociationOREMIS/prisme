import type { PrMessages } from '../../../i18n/messages'

/** A timed marker left on a video or an audio: « at 1:24, a warning sign ». */
export interface PrMediaMarker {
  /** Stays with the marker when it is edited or when the list is sorted again. */
  id: string
  /** Position in the media, in seconds. */
  time: number
  /** A few words: « Signal d'alerte ». */
  label?: string
  comment?: string
}

/** A passage of a transcript, from `start` (seconds) until `end` or the next passage. */
export interface PrMediaTranscriptSegment {
  start: number
  end?: number
  text: string
  /** Who speaks, written before the text: « Élève 1 ». */
  speaker?: string
}

/** Playback speeds offered by the player, 1 being the normal speed. */
export const PR_MEDIA_PLAYER_RATES = [0.75, 1, 1.25, 1.5] as const

/** Whole seconds of a time, never negative nor NaN. */
function wholeSeconds(seconds: number): number {
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
}

function parts(seconds: number): { hours: number, minutes: number, seconds: number } {
  const total = wholeSeconds(seconds)
  return { hours: Math.floor(total / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 }
}

/** `84` gives `1:24`, `3723` gives `1:02:03`: the time as players show it. */
export function formatMediaTime(seconds: number): string {
  const time = parts(seconds)
  const ss = String(time.seconds).padStart(2, '0')
  if (time.hours > 0) return `${time.hours}:${String(time.minutes).padStart(2, '0')}:${ss}`
  return `${time.minutes}:${ss}`
}

/** `84` gives « 1 minute 24 secondes »: the time in words, for screen readers. */
export function spokenMediaTime(seconds: number, messages: Pick<PrMessages, 'mediaPlayer'>): string {
  const time = parts(seconds)
  return messages.mediaPlayer.spokenTime(time.hours, time.minutes, time.seconds)
}

/** `PT1M24S`, for the `datetime` attribute of a `<time>`. */
export function isoMediaDuration(seconds: number): string {
  const time = parts(seconds)
  return `PT${time.hours ? `${time.hours}H` : ''}${time.minutes ? `${time.minutes}M` : ''}${time.seconds}S`
}

/** The markers by time, the earliest first; two markers at the same time keep their order. */
export function sortMediaMarkers(markers: readonly PrMediaMarker[]): PrMediaMarker[] {
  return markers
    .map((marker, index) => ({ marker, index }))
    .sort((a, b) => a.marker.time - b.marker.time || a.index - b.index)
    .map(({ marker }) => marker)
}

/**
 * The passage being played at `time`, in passages sorted by `start`: the last one started, unless
 * its `end` is past. A passage without `end` lasts until the next one starts.
 */
export function currentSegmentIndex(segments: readonly PrMediaTranscriptSegment[], time: number): number {
  let found = -1
  segments.forEach((segment, index) => {
    const end = segment.end ?? segments[index + 1]?.start ?? Number.POSITIVE_INFINITY
    if (segment.start <= time && time < end) found = index
  })
  return found
}

/** One character without its accent, lowercased; a character that would change length stays as is. */
function foldChar(char: string): string {
  const lower = char.toLocaleLowerCase()
  const base = lower.normalize('NFD').replace(/\p{M}/gu, '')
  if (base.length === 1) return base
  return lower.length === 1 ? lower : char
}

/** The text lowercased and without accents, of the same length: an index in it is an index in the text. */
export function foldText(text: string): string {
  let folded = ''
  for (let index = 0; index < text.length; index++) folded += foldChar(text[index] ?? '')
  return folded
}

/** The text cut around each match of `query` (case and accents ignored), the matches marked. */
export function highlightParts(text: string, query: string): { text: string, match: boolean }[] {
  const needle = foldText(query.trim())
  if (!needle) return [{ text, match: false }]
  const haystack = foldText(text)
  const result: { text: string, match: boolean }[] = []
  let from = 0
  let at = haystack.indexOf(needle)
  while (at !== -1) {
    if (at > from) result.push({ text: text.slice(from, at), match: false })
    result.push({ text: text.slice(at, at + needle.length), match: true })
    from = at + needle.length
    at = haystack.indexOf(needle, from)
  }
  if (from < text.length) result.push({ text: text.slice(from), match: false })
  return result
}

/** A new marker's id, unique in the page. */
let counter = 0
export function newMarkerId(): string {
  counter += 1
  const random = globalThis.crypto?.randomUUID?.()
  return random ?? `marker-${Date.now().toString(36)}-${counter}`
}
