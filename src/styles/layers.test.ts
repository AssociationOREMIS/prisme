import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The stacking of the layers over the page comes from the --pr-z-* tokens, never from the order of
// the DOM: a dialog whose portal was mounted before a sheet's (a PrImageViewer in a PrWorkspace
// reference, moved into the sheet on a phone) opened behind the sheet when both sat at z 90.

const dirname = path.dirname(fileURLToPath(import.meta.url))
const components = path.resolve(dirname, '../components')
const read = (file: string) => fs.readFileSync(file, 'utf8')

const tokens: Record<string, number> = {}
for (const [, name, value] of read(path.resolve(dirname, 'tokens.css')).matchAll(/(--pr-z-[\w-]+)\s*:\s*(\d+)\s*;/g)) {
  tokens[name] = Number(value)
}

const NAVBAR = 50
const FAB = 60

describe('layer tokens', () => {
  it('stack the page, a sheet, a dialog, an alert dialog, the floating layers and the toasts in that order', () => {
    const order = [
      '--pr-z-sheet-overlay',
      '--pr-z-sheet',
      '--pr-z-dialog-overlay',
      '--pr-z-dialog',
      '--pr-z-alert-dialog-overlay',
      '--pr-z-alert-dialog',
      '--pr-z-floating',
      '--pr-z-toast',
    ]
    const values = order.map((name) => tokens[name])
    expect(values.every(Number.isFinite)).toBe(true)
    expect([...values].sort((a, b) => a - b)).toEqual(values)
    expect(new Set(values).size).toBe(values.length)
    // The navbar and the floating action button stay under every overlay.
    expect(Math.max(NAVBAR, FAB)).toBeLessThan(tokens['--pr-z-sheet-overlay'])
  })

  it('stays below the skip link, which must show above everything when it has the focus', () => {
    const skipLink = Number(/\.pr-skip-link\s*\{[^}]*z-index:\s*(\d+)/.exec(read(path.resolve(dirname, 'layout.css')))?.[1])
    expect(tokens['--pr-z-toast']).toBeLessThan(skipLink)
  })
})

describe('overlay components', () => {
  it.each([
    ['molecules/Sheet/PrSheet.vue', ['pr-sheet__overlay', '--pr-z-sheet-overlay'], ['pr-sheet ', '--pr-z-sheet']],
    ['molecules/Dialog/PrDialog.vue', ['pr-dialog__overlay', '--pr-z-dialog-overlay'], ['pr-dialog ', '--pr-z-dialog']],
    ['molecules/AlertDialog/PrAlertDialog.vue', ['pr-alert-dialog__overlay', '--pr-z-alert-dialog-overlay'], ['pr-alert-dialog ', '--pr-z-alert-dialog']],
  ] as const)('%s takes its level from its tokens', (file, ...layers) => {
    const source = read(path.resolve(components, file))
    for (const [element, token] of layers) {
      expect(source).toMatch(new RegExp(`class="${element}[^"]*pr:z-\\[var\\(${token}\\)\\]`))
    }
  })

  it.each([
    'molecules/Select/PrSelect.vue',
    'molecules/Combobox/PrCombobox.vue',
    'molecules/DropdownMenu/PrDropdownMenu.vue',
    'molecules/Popover/PrPopover.vue',
    'molecules/Tooltip/PrTooltip.vue',
    'molecules/HoverCard/PrHoverCard.vue',
    'molecules/ImageAnnotator/PrImageAnnotator.vue',
    'molecules/PdfFieldEditor/PrPdfFieldEditor.vue',
  ])('%s floats above the dialogs and sheets it opens from', (file) => {
    expect(read(path.resolve(components, file))).toContain('pr:z-[var(--pr-z-floating)]')
  })

  it.each(['molecules/Toast/PrToast.vue', 'molecules/Toast/PrToastProvider.vue'])('%s shows its toasts above everything', (file) => {
    expect(read(path.resolve(components, file))).toContain('<PrToastViewport')
    expect(read(path.resolve(components, 'molecules/Toast/PrToastViewport.vue'))).toContain('pr:z-[var(--pr-z-toast)]')
  })

  it('has no overlay left on a fixed level of its own above the page', () => {
    // The page keeps its literal levels (workspace bar 20, sidebar 40 to 45, navbar 50, PrFab 60);
    // anything higher must go through a token so that the order above holds.
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(file)
        else if (/\.(vue|ts)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
          for (const [, level] of read(file).matchAll(/pr:z-\[(\d+)\]/g)) {
            if (Number(level) > FAB) offenders.push(`${path.relative(components, file)}: ${level}`)
          }
        }
      }
    }
    walk(components)
    expect(offenders).toEqual([])
  })
})
