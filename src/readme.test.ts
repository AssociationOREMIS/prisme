import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseAst } from 'vite'
import { describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8')
const readme = read('README.md')

/** The anchor GitHub gives to a heading. */
const slug = (heading: string) => heading.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().replace(/ /g, '-')

describe('guides', () => {
  // npm's `latest` stays on 0.23 until 1.0.0 is out. From then on it is the good one, even while a
  // later test version (1.1.0-beta.1) is prepared under `next`.
  it.each(['README.md', '.storybook/docs/Introduction.mdx'])('installs the current version in %s', (file) => {
    const commands = [...read(file).matchAll(/^npm install @oremis\/prisme(\S*)/gm)].map(([, tag]) => tag)
    const beforeStable = (JSON.parse(read('package.json')) as { version: string }).version.startsWith('1.0.0-')

    expect(commands.length).toBeGreaterThan(0)
    expect(new Set(commands)).toEqual(new Set([beforeStable ? '@next' : '']))
  })

  // Vite reads vite.config.js first: a second file named vite.config.ts would be ignored.
  it.each(['README.md', '.storybook/docs/Introduction.mdx'])('puts the Vue alias in the existing Vite config in %s', (file) => {
    const lines = read(file).split('\n').filter(line => line.includes('vite.config.ts'))

    expect(lines.length).toBeGreaterThan(0)
    expect(lines.filter(line => !line.includes('vite.config.js'))).toEqual([])
  })

  // TypeScript syntax there stops Vite from reading a vite.config.js.
  it('gives Vite config examples that are valid JavaScript', () => {
    const examples = [...readme.matchAll(/^```\w+\n(\/\/ vite\.config\.[\s\S]*?)^```/gm)].map(([, code]) => code)

    expect(examples.length).toBeGreaterThan(0)
    examples.forEach(code => expect(() => parseAst(code)).not.toThrow())
  })

  it.each(['README.md', '.storybook/docs/Introduction.mdx'])('loads the fonts with the styles in %s', (file) => {
    const before = [...read(file).matchAll(/^(.*)\nimport '@oremis\/prisme\/styles\.css'/gm)].map(([, line]) => line)

    expect(before.length).toBeGreaterThan(0)
    expect(new Set(before)).toEqual(new Set(["import '@oremis/prisme/fonts.css'"]))
  })

  it('links only to headings that exist', () => {
    const text = readme.replace(/^```[\s\S]*?^```/gm, '')
    const anchors = [...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => slug(heading))
    const links = [...text.matchAll(/\]\(#([^)]+)\)/g)].map(([, anchor]) => anchor)

    expect(links.length).toBeGreaterThan(50)
    expect(links.filter(anchor => !anchors.includes(anchor))).toEqual([])
  })
})
