import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss, { type AtRule, type Rule } from 'postcss'
import { describe, expect, it } from 'vitest'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// A page printed from the dark theme came out in light grey on white: the dark colors are for the
// screen, paper takes the light ones.
describe('dark colors on paper', () => {
  it.each([
    'themes.css',
    'brand-charte.css',
    'editor-content.css',
    '../components/molecules/AnnotatedText/annotated-text.css',
  ])('%s keeps them for the screen', (file) => {
    const offenders: string[] = []
    let dark = 0
    postcss.parse(fs.readFileSync(path.resolve(dirname, file), 'utf8')).walkRules((rule: Rule) => {
      const media = rule.parent?.type === 'atrule' ? (rule.parent as AtRule).params : ''
      const isDark = /(?<!:not\()\[data-pr-theme="dark"\]/.test(rule.selector) || media.includes('prefers-color-scheme: dark')
      if (!isDark) return
      dark++
      if (!media.startsWith('screen')) offenders.push(rule.selector)
    })

    expect(dark).toBeGreaterThan(1)
    expect(offenders).toEqual([])
  })
})
