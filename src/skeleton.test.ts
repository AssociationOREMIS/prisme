// @vitest-environment jsdom
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPrLoadFailedScript, getPrSkeletonStyles, PR_SKELETON_COLORS, prSkeletonBlock, prSkeletonFor } from './skeleton'

const stylesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'styles')
const read = (file: string) => fs.readFileSync(path.join(stylesDir, file), 'utf8')

function declarations(css: string): Record<string, string> {
  return Object.fromEntries([...css.matchAll(/(--pr-[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]))
}

const palette = declarations(read('tokens.css'))
const themesCss = read('themes.css')
const darkStart = themesCss.indexOf('[data-pr-theme="dark"],')
const themes = {
  light: declarations(themesCss.slice(0, darkStart)),
  dark: declarations(themesCss.slice(darkStart, themesCss.indexOf('@media', darkStart))),
}

function tokenValue(theme: Record<string, string>, token: string): string {
  let value = theme[token] ?? palette[token]
  while (value?.startsWith('var(')) {
    const name = value.slice(4, -1).trim()
    value = theme[name] ?? palette[name]
  }
  return value.toLowerCase()
}

const TOKENS = {
  navbar: '--pr-color-navbar',
  background: '--pr-color-background',
  border: '--pr-color-border',
  base: '--pr-color-skeleton',
  shine: '--pr-color-skeleton-shine',
} as const

describe('getPrSkeletonStyles', () => {
  it.each(['light', 'dark'] as const)('writes out the %s theme tokens', (theme) => {
    const expected = Object.fromEntries(Object.entries(TOKENS).map(([key, token]) => [key, tokenValue(themes[theme], token)]))

    expect(PR_SKELETON_COLORS[theme]).toEqual(expected)
  })

  it('makes the shine visible on the base, in both themes', () => {
    expect(PR_SKELETON_COLORS.light.shine).not.toBe(PR_SKELETON_COLORS.light.base)
    expect(PR_SKELETON_COLORS.dark.shine).not.toBe(PR_SKELETON_COLORS.dark.base)
  })

  it('stops the animation for people who reduce motion', () => {
    expect(getPrSkeletonStyles()).toContain('@media (prefers-reduced-motion: reduce) { .pr-sk { animation: none; } }')
  })

  it('hides the page skeleton without JavaScript, where Vue never mounts to remove it', () => {
    expect(getPrSkeletonStyles()).toContain('@media (scripting: none) { #app[v-cloak] + .pr-sk-page { display: none; } }')
  })
})

describe('prSkeletonFor', () => {
  it('draws a labelled field for a select', () => {
    const wrapper = mount(prSkeletonFor('PrSelect')!)

    expect(wrapper.findAll('.pr-sk').map(bone => bone.classes())).toEqual([['pr-sk', 'pr-sk--label'], ['pr-sk', 'pr-sk--field']])
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)
  })

  it.each(['PrNumberInput', 'PrFileUpload', 'PrRadioGroup', 'PrCheckboxGroup', 'PrCard'])('has a shape for %s, drawn with the classes of the styles', (name) => {
    const wrapper = mount(prSkeletonFor(name)!)
    const styles = getPrSkeletonStyles()

    expect(wrapper.findAll('.pr-sk').length).toBeGreaterThan(1)
    for (const element of [wrapper, ...wrapper.findAll('*')]) {
      for (const name of element.classes()) expect(styles).toContain(`.${name} {`)
    }
  })

  it('draws a block of the height given, for a component of the app', () => {
    const block = mount(prSkeletonBlock('12rem'))

    expect(block.classes()).toEqual(['pr-sk', 'pr-sk--block'])
    expect(block.attributes('style')).toBe('height: 12rem;')
    expect(block.attributes('aria-hidden')).toBe('true')
  })

  it('leaves components without a usual shape empty', () => {
    expect(prSkeletonFor('PrToast')).toBeUndefined()
  })
})

describe('getPrLoadFailedScript', () => {
  const message = () => document.querySelector<HTMLElement>('[data-prisme="load-failed"]')
  const app = () => document.getElementById('app')!
  const skeleton = () => document.querySelector<HTMLElement>('.pr-sk-page')!
  const run = (options?: Parameters<typeof getPrLoadFailedScript>[0]) => new Function(getPrLoadFailedScript(options))()

  function failScript(attributes: Record<string, string>) {
    const script = document.createElement('script')
    for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value)
    // Not in the document: jsdom would try to load it.
    window.dispatchEvent(Object.defineProperty(new Event('error'), 'target', { value: script }))
  }

  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="app" v-cloak></div><div class="pr-sk-page"></div>'
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('says so when the script of the app fails, in place of the skeleton', () => {
    run()
    failScript({ type: 'module' })
    failScript({ type: 'module' })

    expect(document.querySelectorAll('[data-prisme="load-failed"]')).toHaveLength(1)
    expect(message()?.getAttribute('role')).toBe('alert')
    expect(message()?.querySelector('button')?.textContent).toBe('Recharger la page')
    expect(skeleton().style.display).toBe('none')
  })

  it('leaves other scripts and the chat bubble aside', () => {
    run()
    failScript({ src: '/stats.js' })
    failScript({ 'type': 'module', 'data-oremis-chat': '' })

    expect(message()).toBeNull()
  })

  it('waits for a slow connection, and goes away if Vue starts after all', async () => {
    run({ timeout: 5000 })
    vi.advanceTimersByTime(4999)
    expect(message()).toBeNull()
    vi.advanceTimersByTime(1)
    expect(message()).not.toBeNull()

    app().removeAttribute('v-cloak')
    await Promise.resolve()
    expect(message()).toBeNull()
    expect(skeleton().style.display).toBe('')
  })

  it('shows nothing on a page that started', () => {
    app().removeAttribute('v-cloak')
    run()
    vi.advanceTimersByTime(60_000)

    expect(message()).toBeNull()
  })

  it('can be written in a Blade view and under a strict policy', () => {
    const script = getPrLoadFailedScript({ message: '</script><b>' })

    expect(script).not.toMatch(/<\/?script|\{\{|\{!!|@/)
    expect(script).not.toMatch(/innerHTML|<style/)
  })
})
