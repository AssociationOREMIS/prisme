/**
 * The wide palette of `PrColorPicker` (and of `PrRichTextEditor` with `colors="extended"`): the
 * colors of the « Charte OREMIS 2026 », then eleven hues in five shades, from very light to very
 * dark, as in the color menus of office suites. Any color may be picked; the picker tells whether
 * a text stays readable (WCAG 1.4.3) instead of hiding the light shades, which make fine
 * backgrounds (a highlight, a button).
 */
export interface PrPaletteColor {
  /** Key of the color's name in the messages (`colorPicker.brandName`, `colorPicker.hueName`). */
  name: string
  /** `#rrggbb`, lower case. */
  value: string
}

/** The brand guide (`brand-charte.css`): Marine, Bleu, Ciel, Creme, Mais, Saumon, Abricot. */
export const PR_BRAND_COLORS = [
  { name: 'marine', value: '#093272' },
  { name: 'bleu', value: '#2658a8' },
  { name: 'ciel', value: '#e4ecf8' },
  { name: 'creme', value: '#fdf8eb' },
  { name: 'mais', value: '#edc660' },
  { name: 'saumon', value: '#f68240' },
  { name: 'abricot', value: '#f8b993' },
] as const satisfies readonly PrPaletteColor[]

export type PrBrandColorName = typeof PR_BRAND_COLORS[number]['name']

/** From very light to very dark: one column of the grid each. */
export const PR_PALETTE_SHADES = ['lightest', 'light', 'medium', 'dark', 'darkest'] as const

export type PrPaletteShade = typeof PR_PALETTE_SHADES[number]

/** One row of the grid per hue, its shades in the order of `PR_PALETTE_SHADES` (Tailwind 100 to 900). */
export const PR_PALETTE_HUES = [
  { name: 'gray', shades: ['#f3f4f6', '#d1d5db', '#6b7280', '#374151', '#111827'] },
  { name: 'red', shades: ['#fee2e2', '#fca5a5', '#ef4444', '#b91c1c', '#7f1d1d'] },
  { name: 'orange', shades: ['#ffedd5', '#fdba74', '#f97316', '#c2410c', '#7c2d12'] },
  { name: 'yellow', shades: ['#fef9c3', '#fde047', '#eab308', '#a16207', '#713f12'] },
  { name: 'green', shades: ['#dcfce7', '#86efac', '#22c55e', '#15803d', '#14532d'] },
  { name: 'teal', shades: ['#ccfbf1', '#5eead4', '#14b8a6', '#0f766e', '#134e4a'] },
  { name: 'cyan', shades: ['#cffafe', '#67e8f9', '#06b6d4', '#0e7490', '#164e63'] },
  { name: 'blue', shades: ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'] },
  { name: 'indigo', shades: ['#e0e7ff', '#a5b4fc', '#6366f1', '#4338ca', '#312e81'] },
  { name: 'purple', shades: ['#f3e8ff', '#d8b4fe', '#a855f7', '#7e22ce', '#581c87'] },
  { name: 'pink', shades: ['#fce7f3', '#f9a8d4', '#ec4899', '#be185d', '#831843'] },
] as const

export type PrPaletteHue = typeof PR_PALETTE_HUES[number]['name']

/** Black and white, first and last of the brand row's neighbours. */
export const PR_BLACK_WHITE = [
  { name: 'black', value: '#000000' },
  { name: 'white', value: '#ffffff' },
] as const satisfies readonly PrPaletteColor[]

/** How many colors « Récentes » keeps. */
export const PR_RECENT_COLORS_MAX = 10
