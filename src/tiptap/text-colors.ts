/**
 * The closed palette of text colors offered by `PrRichTextEditor` (EN 301 549 11.8.2, WCAG 1.4.3): a free
 * color picker let an author write pale yellow on white. Each color is stored as its light-theme value
 * (tiptap writes it `rgb(185, 28, 28)`), readable on white (4.5:1) and kept by the apps' HTML
 * sanitizers, which refuse CSS variables; `editor-content.css` shows the lighter `dark` shade of the
 * same color in the dark theme.
 */
export const PR_TEXT_COLORS = [
  { name: 'red', light: '#b91c1c', dark: '#fca5a5' },
  { name: 'orange', light: '#c2410c', dark: '#fdba74' },
  { name: 'green', light: '#15803d', dark: '#86efac' },
  { name: 'blue', light: '#1d4ed8', dark: '#93c5fd' },
  { name: 'purple', light: '#7e22ce', dark: '#d8b4fe' },
  { name: 'gray', light: '#4b5563', dark: '#d1d5db' },
] as const

export type PrTextColorName = typeof PR_TEXT_COLORS[number]['name']

/** `#b91c1c` as tiptap writes it in the HTML: `rgb(185, 28, 28)`. */
export function hexToRgb(hex: string): string {
  return `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
}

/** The palette color stored as `color`, hex or `rgb()`, if it is one (a pasted text may carry any color). */
export function textColorNamed(color: string | null | undefined): PrTextColorName | null {
  const value = color?.trim().toLowerCase().replace(/\s+/g, '')
  if (!value) return null
  return PR_TEXT_COLORS.find(entry => entry.light === value || hexToRgb(entry.light).replace(/\s+/g, '') === value)?.name ?? null
}
