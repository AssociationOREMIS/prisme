// @vitest-environment jsdom
// The apps write or target some of Prisme's classes in their own HTML, CSS and tests. The README
// lists them as stable ("Classes stables"): renaming one breaks an app without any error here.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, type Component } from 'vue'
import { PrInput } from './components/atoms/Input'
import { PrTable } from './components/atoms/Table'
import { PrTextarea } from './components/atoms/Textarea'
import { PrAppShell } from './components/layouts/AppShell'
import { PrContainer } from './components/layouts/Container'
import { PrFooter } from './components/layouts/Footer'
import { PrNavbar, PrNavbarUserMenu } from './components/layouts/Navbar'
import { PrWorkspace } from './components/layouts/Workspace'
import { PrCombobox } from './components/molecules/Combobox'
import { PrSelect } from './components/molecules/Select'
import { PrSidebar } from './components/molecules/Sidebar'
import { PrToastProvider, usePrToast } from './components/molecules/Toast'
import { getPrSkeletonStyles } from './skeleton'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8')

/** The classes a table of the README promises, from its heading to the next one. */
function documented(heading: string): string[] {
  const section = read('README.md').split(`\n${heading}\n`)[1]?.split(/\n#{2,6} /)[0] ?? ''
  const rows = section.split('\n').filter(line => line.startsWith('| `')).map(line => line.split('|')[1])
  return [...rows.join(' ').matchAll(/`\.?(pr-[\w-]+)`/g)].map(([, name]) => name)
}

/** What an app relies on, as a selector: the class, and its place where the app's CSS depends on it. */
const rendered: Array<{ selector: string, component: Component, props?: Record<string, unknown>, slots?: Record<string, () => unknown> }> = [
  { selector: '.pr-shell-grid > .pr-shell-grid__content', component: PrAppShell },
  { selector: '.pr-navbar', component: PrNavbar },
  { selector: '.pr-navbar.pr-navbar--floating', component: PrNavbar, props: { variant: 'floating' } },
  { selector: '.pr-navbar-user-menu__trigger', component: PrNavbarUserMenu, props: { name: 'Camille MARTIN' } },
  { selector: '.pr-container', component: PrContainer },
  { selector: '.pr-footer .pr-footer__grid', component: PrFooter },
  { selector: '.pr-footer .pr-footer__bottom', component: PrFooter },
  { selector: '.pr-sidebar[data-collapsed="true"] .pr-sidebar__footer', component: PrSidebar, props: { collapsed: true }, slots: { footer: () => 'Aide' } },
  { selector: '.pr-table-wrap', component: PrTable, props: { ariaLabel: 'Adhérents' } },
  { selector: '.pr-input', component: PrInput, props: { label: 'Nom' } },
  { selector: '.pr-textarea', component: PrTextarea, props: { label: 'Note' } },
  { selector: '.pr-select .pr-select__trigger > span:first-child', component: PrSelect, props: { label: 'Ville', options: [] } },
  { selector: '.pr-combobox .pr-combobox__anchor', component: PrCombobox, props: { label: 'Ville', options: [] } },
  { selector: '.pr-workspace--columns > .pr-workspace__pane.pr-workspace__reference', component: PrWorkspace, props: { layout: 'columns' } },
  { selector: '.pr-workspace--columns > .pr-workspace__separator', component: PrWorkspace, props: { layout: 'columns', resizable: true } },
  { selector: '.pr-workspace__sheet-content', component: PrWorkspace, props: { layout: 'single', open: true } },
]

const mounted: VueWrapper[] = []

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

const classesOf = (selector: string) => [...selector.matchAll(/\.(pr-[\w-]+)/g)].map(([, name]) => name)

describe('stable classes', () => {
  it.each(rendered)('renders $selector', async ({ selector, component, props, slots }) => {
    // PrWorkspace names its first pane with this slot; the others ignore it.
    mounted.push(mount(component, { attachTo: document.body, props, slots: { reference: () => h('p', 'Dossier'), ...slots } }))
    await flushPromises()

    expect(document.querySelector(selector)).not.toBeNull()
  })

  it('renders the action of a toast', async () => {
    mounted.push(mount(PrToastProvider, { attachTo: document.body }))
    usePrToast().toast({ title: 'Nouveau message', actionLabel: 'Voir' })
    await flushPromises()

    expect(document.querySelector('.pr-toast .pr-toast__action')?.textContent).toContain('Voir')
  })

  it('checks every class the README says the apps can target, and no other', () => {
    const checked = new Set([...rendered.flatMap(entry => classesOf(entry.selector)), 'pr-toast', 'pr-toast__action'])
    // Written by the apps in Blade, rendered by PrAppShell in a Vue app.
    for (const name of ['pr-shell-grid', 'pr-shell-grid__content']) checked.delete(name)

    expect(documented('#### Classes a cibler').sort()).toEqual([...checked].sort())
  })

  it('styles every class the README says the apps can write', () => {
    const css = `${read('src/styles/layout.css')}${read('src/styles/editor-content.css')}${getPrSkeletonStyles()}`
    const names = documented('#### Classes a ecrire dans votre HTML')

    expect(names).toContain('pr-skip-link')
    expect(names.filter(name => !new RegExp(`\\.${name}(?![\\w-])`).test(css))).toEqual([])
  })
})
