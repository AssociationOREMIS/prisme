import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { hexToRgb, PR_TEXT_COLORS, textColorNamed } from './text-colors'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const editorContentCss = fs.readFileSync(path.resolve(dirname, '../styles/editor-content.css'), 'utf8')

function luminance(hex: string): number {
  return [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
}

function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

// Light theme surfaces (neutral-0, neutral-50, neutral-100) and dark theme ones (themes.css).
const LIGHT_SURFACES = ['#ffffff', '#f8fafc', '#f1f5f9']
const DARK_SURFACES = ['#12131b', '#191a23', '#21212e', '#2c2d3c']

describe('text color palette', () => {
  it.each(PR_TEXT_COLORS)('$name reads at 4.5:1 on every surface of both themes', ({ light, dark }) => {
    for (const surface of LIGHT_SURFACES) expect(contrast(light, surface)).toBeGreaterThanOrEqual(4.5)
    for (const surface of DARK_SURFACES) expect(contrast(dark, surface)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(PR_TEXT_COLORS)('editor-content.css shows the dark shade of $name in the dark theme', ({ light, dark }) => {
    for (const written of [light, hexToRgb(light)]) {
      expect(editorContentCss.split(`[style*="color: ${written}" i]`).length - 1).toBe(4)
    }
    expect(editorContentCss).toContain(`[style*="color: ${light}" i] {\n  color: ${dark} !important;`)
    expect(editorContentCss).toContain(`[style*="color: ${light}" i] {\n    color: ${dark} !important;`)
  })

  it('recognizes a palette color whatever its case, and nothing else', () => {
    expect(textColorNamed('#B91C1C')).toBe('red')
    expect(textColorNamed('rgb(29, 78, 216)')).toBe('blue')
    expect(textColorNamed('#ffff00')).toBeNull()
    expect(textColorNamed(undefined)).toBeNull()
  })
})
