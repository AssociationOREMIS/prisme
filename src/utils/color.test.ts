import { describe, expect, it } from 'vitest'
import { contrastRatio, parseColor, readableOn, toHexColor } from './color'
import { PR_BLACK_WHITE, PR_BRAND_COLORS, PR_PALETTE_HUES, PR_PALETTE_SHADES } from './palette'

describe('parseColor', () => {
  it('reads hex, short hex and rgb(), case and spaces ignored', () => {
    expect(parseColor('#2658A8')).toEqual([38, 88, 168])
    expect(parseColor('#26a')).toEqual([34, 102, 170])
    expect(parseColor('rgb(38, 88, 168)')).toEqual([38, 88, 168])
    expect(parseColor(' RGBA(38,88,168,0.5) ')).toEqual([38, 88, 168])
  })

  it('refuses what is not a color', () => {
    for (const value of ['', null, undefined, 'red', '#12345', 'rgb(300, 0, 0)', 'var(--pr-color-text)', 'url(x)']) {
      expect(parseColor(value)).toBeNull()
    }
  })
})

describe('contrast', () => {
  it('measures WCAG ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#2658a8', '#ffffff')).toBeCloseTo(6.9, 1)
    expect(contrastRatio('red', '#ffffff')).toBeNull()
  })

  it('picks black or white for a mark on a swatch', () => {
    expect(readableOn('#fef9c3')).toBe('#000000')
    expect(readableOn('#093272')).toBe('#ffffff')
  })

  it('writes colors as lower case #rrggbb', () => {
    expect(toHexColor('rgb(38, 88, 168)')).toBe('#2658a8')
    expect(toHexColor('#FFF')).toBe('#ffffff')
  })
})

describe('palette', () => {
  it('has five shades per hue, each a distinct color', () => {
    const all: string[] = [...PR_BRAND_COLORS, ...PR_BLACK_WHITE].map(color => color.value)
    for (const hue of PR_PALETTE_HUES) {
      expect(hue.shades).toHaveLength(PR_PALETTE_SHADES.length)
      all.push(...hue.shades)
    }
    expect(new Set(all).size).toBe(all.length)
    for (const value of all) expect(toHexColor(value)).toBe(value)
  })

  it('goes from light to dark in every hue', () => {
    for (const hue of PR_PALETTE_HUES) {
      const ratios = hue.shades.map(shade => contrastRatio(shade, '#ffffff') ?? 0)
      expect([...ratios].sort((a, b) => a - b)).toEqual(ratios)
    }
  })

  it('offers readable text in the two darkest shades of every hue', () => {
    for (const hue of PR_PALETTE_HUES) {
      for (const shade of hue.shades.slice(3)) expect(contrastRatio(shade, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    }
  })
})
