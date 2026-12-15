/**
 * Colors as an author writes them (`#2658a8`, `#26a`, `rgb(38, 88, 168)`) and their WCAG contrast
 * (1.4.3): the color picker and the editor tell whether a text stays readable.
 */
export type PrRgb = readonly [number, number, number]

/** Text readable at 4.5:1 (WCAG 1.4.3, level AA). */
export const PR_MIN_TEXT_CONTRAST = 4.5

/** A large text (24 px, or 18.66 px bold) readable at 3:1, as are the edges of a button. */
export const PR_MIN_LARGE_TEXT_CONTRAST = 3

/** `#rrggbb`, `#rgb`, `rgb(r, g, b)` or `rgba(r, g, b, a)`, case and spaces ignored; null otherwise. */
export function parseColor(color: string | null | undefined): PrRgb | null {
  const value = color?.trim().toLowerCase().replace(/\s+/g, '') ?? ''

  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value)
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map(digit => digit + digit).join('') : hex[1]

    return [0, 2, 4].map(index => parseInt(digits.slice(index, index + 2), 16)) as unknown as PrRgb
  }

  const rgb = /^rgba?\((\d{1,3}),(\d{1,3}),(\d{1,3})(?:,[\d.]+)?\)$/.exec(value)
  if (rgb) {
    const channels = rgb.slice(1, 4).map(Number)
    if (channels.every(channel => channel <= 255)) return channels as unknown as PrRgb
  }

  return null
}

/** `#rrggbb` in lower case, or null for what is not a color. */
export function toHexColor(color: string | null | undefined): string | null {
  const rgb = parseColor(color)

  return rgb ? `#${rgb.map(channel => channel.toString(16).padStart(2, '0')).join('')}` : null
}

/** Relative luminance (WCAG 2.x), from 0 (black) to 1 (white). */
export function relativeLuminance(rgb: PrRgb): number {
  return rgb
    .map(channel => channel / 255)
    .map(channel => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)
}

/** Contrast ratio of two colors, from 1 to 21; null when one of them is not a color. */
export function contrastRatio(first: string | null | undefined, second: string | null | undefined): number | null {
  const [a, b] = [parseColor(first), parseColor(second)]
  if (!a || !b) return null
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)

  return (lighter + 0.05) / (darker + 0.05)
}

/** Black or white, whichever reads best on `background` (a check mark on a swatch). */
export function readableOn(background: string): '#000000' | '#ffffff' {
  return (contrastRatio(background, '#000000') ?? 21) >= (contrastRatio(background, '#ffffff') ?? 1) ? '#000000' : '#ffffff'
}
