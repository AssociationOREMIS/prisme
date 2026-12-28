import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PR_ANNOTATION_COLORS } from '../../../tiptap/annotations'
import { contrastRatio } from '../../../utils/color'

// The highlights of PrAnnotatedText, in both themes: the text stays readable on its background
// (4.5:1, WCAG 1.4.3), the underline that tells the tags apart is seen on the background and on
// the page (3:1, WCAG 1.4.11).

const dirname = path.dirname(fileURLToPath(import.meta.url))
const read = (file: string) => fs.readFileSync(path.resolve(dirname, file), 'utf8')

function declarations(css: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [, name, value] of css.matchAll(/(--pr-[\w-]+)\s*:\s*([^;]+);/g)) result[name] = value.trim()
  return result
}

const palette = declarations(read('../../../styles/tokens.css'))
const themesCss = read('../../../styles/themes.css')
const annotationCss = read('annotated-text.css')
const darkStart = annotationCss.indexOf('[data-pr-theme="dark"] .pr-annotated-text')

const themes = {
  light: {
    ...declarations(themesCss.slice(0, themesCss.indexOf('[data-pr-theme="dark"],'))),
    ...declarations(annotationCss.slice(0, darkStart)),
  },
  dark: {
    ...declarations(themesCss.slice(themesCss.indexOf('[data-pr-theme="dark"],'), themesCss.indexOf('@media screen and'))),
    ...declarations(annotationCss.slice(darkStart, annotationCss.indexOf('@media screen and'))),
  },
}

function resolve(theme: Record<string, string>, token: string): string {
  let value = theme[token] ?? palette[token]
  for (let guard = 0; value?.startsWith('var(') && guard < 6; guard++) {
    const name = value.slice(4, -1).trim()
    value = theme[name] ?? palette[name]
  }
  if (!value) throw new Error(`Unknown token ${token}`)
  return value
}

describe.each(Object.entries(themes))('%s theme highlights', (_name, theme) => {
  it.each(PR_ANNOTATION_COLORS)('%s: readable text, visible underline', (color) => {
    const background = resolve(theme, `--pr-annotation-${color}-bg`)
    const line = resolve(theme, `--pr-annotation-${color}-line`)
    const text = resolve(theme, '--pr-color-text')
    const surface = resolve(theme, '--pr-color-surface')

    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(line, background)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(line, surface)).toBeGreaterThanOrEqual(3)
  })
})

it('gives every color a background and an underline in both themes', () => {
  for (const color of PR_ANNOTATION_COLORS) {
    expect(annotationCss).toContain(`.pr-annotation[data-color="${color}"]`)
  }
  // The media query of the system's dark theme repeats the dark values.
  const media = annotationCss.slice(annotationCss.indexOf('@media screen and (prefers-color-scheme: dark)'))
  expect(declarations(media.slice(0, media.indexOf('}\n}')))).toEqual(declarations(annotationCss.slice(darkStart, annotationCss.indexOf('@media screen and'))))
})
