// @vitest-environment jsdom
// Two utilities setting the same property on one element (`pr:gap-2 pr:gap-0`): the order of the
// stylesheet decides, not the order of the classes. When the class added last loses, the setting is
// written in the component and has no effect, with no error nor failing test. Two checks: every story is
// rendered, and the classes a template adds under a condition (an error, a dragged file) are read in it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { compile } from 'tailwindcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, type Component } from 'vue'
import { parse } from 'vue/compiler-sfc'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/** Conflicts left on purpose (`element: property`), and why. Keep it short: fix the classes instead. */
const EXCEPTIONS: Record<string, string> = {
  'pr-sidebar-section__label: margin': 'visually hidden in the narrow sidebar, with a margin of 0 instead of -1 px: no difference',
}

type Classes = string[]

/** `pr:hover:bg-white` gives its state, `pr:hover:`, and its utility, `pr:bg-white`. */
function split(name: string): { state: string, utility: string } {
  let depth = 0
  let end = 2
  for (let index = 3; index < name.length; index++) {
    if ('[('.includes(name[index])) depth++
    else if ('])'.includes(name[index])) depth--
    else if (name[index] === ':' && depth === 0) end = index
  }
  return { state: name.slice(0, end + 1), utility: `pr:${name.slice(end + 1)}` }
}

/** What each utility sets and its place in the stylesheet, as Tailwind generates it. */
async function utilitiesOf(elements: Classes[]) {
  const theme = fs.readFileSync(path.resolve(dirname, '../../node_modules/tailwindcss/theme.css'), 'utf8')
  const { build } = await compile('@import "theme" layer(theme) prefix(pr); @tailwind utilities;', {
    loadStylesheet: async (id, base) => ({ path: id, base, content: theme }),
  })
  const names = new Set(elements.flat().filter(name => name.startsWith('pr:')).map(name => split(name).utility))
  const utilities = new Map<string, { place: number, sets: Map<string, string> }>()
  let place = 0
  postcss.parse(build([...names])).each((rule) => {
    if (rule.type !== 'rule' || !rule.selector.startsWith('.')) return
    const sets = new Map<string, string>()
    rule.each((node) => {
      // The `--tw-*` pieces are made to be combined (`pr:border pr:border-dashed`), `!` says who wins.
      if (node.type === 'decl' && !node.important && !node.prop.startsWith('--') && !node.value.includes('var(--tw-')) {
        sets.set(node.prop, node.value)
      }
    })
    utilities.set(rule.selector.slice(1).replace(/\\(.)/g, '$1'), { place: place++, sets })
  })
  return utilities
}

/** `pr-toggle-group: gap (pr:gap-0 loses to pr:gap-2)`, once per conflict. */
async function conflicts(elements: Classes[]): Promise<string[]> {
  const utilities = await utilitiesOf(elements)
  const found = new Set<string>()
  for (const classes of elements) {
    const element = classes.find(name => name.startsWith('pr-')) ?? classes[0]
    const winners = new Map<string, { name: string, place: number, value: string }>()
    for (const name of classes) {
      if (!name.startsWith('pr:')) continue
      const { state, utility } = split(name)
      const { place, sets } = utilities.get(utility) ?? { place: 0, sets: new Map<string, string>() }
      for (const [property, value] of sets) {
        const earlier = winners.get(state + property)
        if (!earlier || earlier.place < place) winners.set(state + property, { name, place, value })
        else if (earlier.value !== value && !(`${element}: ${property}` in EXCEPTIONS)) found.add(`${element}: ${property} (${name} loses to ${earlier.name})`)
      }
    }
  }
  return [...found].sort()
}

/** The elements of a template: their fixed classes, then those of one condition (`:class="{ 'pr:...': active }"`). */
function conditionalClasses(source: string): Classes[] {
  const found: Classes[] = []
  const walk = (node: { props?: unknown[], children?: unknown[] }) => {
    let fixed = ''
    let bound = ''
    for (const prop of (node.props ?? []) as Array<{ name: string, value?: { content: string }, arg?: { content: string }, exp?: { content: string } }>) {
      if (prop.name === 'class') fixed = prop.value?.content ?? ''
      if (prop.name === 'bind' && prop.arg?.content === 'class') bound = prop.exp?.content ?? ''
    }
    for (const [, literal] of bound.matchAll(/'([^']*)'/g)) {
      if (literal.includes('pr:')) found.push(`${fixed} ${literal}`.split(/\s+/).filter(Boolean))
    }
    for (const child of node.children ?? []) if (typeof child === 'object') walk(child as typeof node)
  }
  const template = parse(source).descriptor.template?.ast
  if (template) walk(template as unknown as Parameters<typeof walk>[0])
  return found
}

interface Story {
  args?: Record<string, unknown>
  component?: Component
  render?: (args: Record<string, unknown>, context: object) => Component
}

const stories = import.meta.glob<Record<string, Story>>('../stories/**/*.stories.ts')
const sources = import.meta.glob<string>('./**/*.vue', { query: '?raw', import: 'default', eager: true })

describe('class conflicts', () => {
  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    // The warnings some stories show on purpose have their own tests.
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('are the classes added last that lose, not the ones made to be combined', async () => {
    expect(await conflicts([['pr-group', 'pr:gap-[var(--pr-space-2)]', 'pr:gap-0']])).toEqual(['pr-group: gap (pr:gap-0 loses to pr:gap-[var(--pr-space-2)])'])
    expect(await conflicts([['pr-block', 'pr:h-16', 'pr:size-8']])).toEqual(['pr-block: height (pr:size-8 loses to pr:h-16)'])
    expect(await conflicts([['pr-page', 'pr:hover:bg-white', 'pr:hover:bg-black']])).toHaveLength(1)
    // The last one wins, a state, one side, `!`.
    expect(await conflicts([['pr:gap-0', 'pr:gap-2'], ['pr:bg-white', 'pr:hover:bg-black'], ['pr:px-4', 'pr:p-2'], ['pr:top-auto!', 'pr:top-0'], ['pr:border-dashed', 'pr:border']])).toEqual([])
    expect(await conflicts(conditionalClasses('<template><p><b class="pr-item pr:bg-white" :class="{ \'pr:bg-black\': active }" /></p></template>'))).toHaveLength(1)
  })

  it('are absent from the conditional classes of every template', async () => {
    const elements = Object.values(sources).flatMap(conditionalClasses)
    expect(elements.length).toBeGreaterThan(100)
    expect(await conflicts(elements)).toEqual([])
  })

  it('are absent from every story', async () => {
    const elements: Classes[] = []
    for (const load of Object.values(stories)) {
      const { default: meta, ...exported } = await load()
      for (const story of Object.values(exported)) {
        const args = { ...meta.args, ...story.args }
        const render = story.render ?? meta.render
        const component = (render ? render(args, { args }) : story.component ?? meta.component) as Component
        const app = createApp(() => h(component, render ? {} : args))
        app.mount(document.body.appendChild(document.createElement('div')))
        // The overlays open on the next update.
        await nextTick()
        await nextTick()
        elements.push(...[...document.body.querySelectorAll('[class]')].map(element => [...element.classList]))
        app.unmount()
        document.body.innerHTML = ''
      }
    }
    expect(elements.length).toBeGreaterThan(1000)
    expect(await conflicts(elements)).toEqual([])
    // Rendering every story takes several seconds, more on a busy machine.
  }, 120_000)
})
