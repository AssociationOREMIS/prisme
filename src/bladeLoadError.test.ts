// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerPrisme, type RegisterPrismeOptions } from './blade'
import { componentLoaders } from './components/loaders.generated'
import { pageReloader } from './bladeLoadError'

// A component whose file does not load: the loaders are replaced before `registerPrisme` reads them.

const loaders = componentLoaders as unknown as Record<string, () => Promise<unknown>>
const originals = { ...loaders }
const Field = defineComponent({ props: { label: { type: String, default: '' }, error: { type: null, default: '' } }, setup: (props, { slots }) => () => h('label', { class: 'field' }, [props.label, slots.default?.(), props.error ? ` (${props.error})` : '']) })

let app: App
let isDown: boolean

function mountPage(template: string, options: RegisterPrismeOptions = {}) {
  const root = document.body.appendChild(document.createElement('div'))
  app = createApp({ template })
  registerPrisme(app, { navigation: false, prefetch: false, preload: false, transitions: false, measure: false, ...options })
  app.mount(root)
}

function failing(name: string) {
  const loader = vi.fn(async () => {
    if (isDown) throw new TypeError('Failed to fetch dynamically imported module')
    return Field
  })
  loaders[name] = loader
  return loader
}

async function pass(milliseconds: number) {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await nextTick()
}

const message = () => document.querySelector<HTMLElement>('[data-prisme="load-error"]')

beforeEach(() => {
  isDown = true
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  app.unmount()
  Object.assign(loaders, originals)
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('registerPrisme, a component that does not load', () => {
  it('tries twice more on its own, without a word when that is enough', async () => {
    const loader = failing('PrSelect')
    mountPage('<pr-select label="Pole"></pr-select>')

    await pass(499)
    expect(loader).toHaveBeenCalledTimes(1)
    isDown = false
    await pass(1)

    expect(loader).toHaveBeenCalledTimes(2)
    expect(document.querySelector('.field')?.textContent).toBe('Pole')
    expect(message()).toBeNull()
  })

  it('then names what is missing, tells the app, and brings it back on a button with its props and slots', async () => {
    const loader = failing('PrSelect')
    const onLoadError = vi.fn()
    mountPage('<pr-select label="Pole">, obligatoire</pr-select><pr-select label="Region" error="A choisir"></pr-select>', { onLoadError })

    await pass(2500)
    expect(loader).toHaveBeenCalledTimes(3)
    expect(message()?.textContent).toContain('« Pole » ne s\'est pas chargé.')
    expect(message()?.hasAttribute('label')).toBe(false)
    expect(onLoadError).toHaveBeenCalledWith('PrSelect', expect.any(TypeError))

    isDown = false
    message()!.querySelector('button')!.click()
    await pass(0)
    expect(message()).toBeNull()
    expect([...document.querySelectorAll('.field')].map(field => field.textContent)).toEqual(['Pole, obligatoire', 'Region (A choisir)'])
  })

  it('comes back with the network', async () => {
    failing('PrSelect')
    mountPage('<pr-select label="Pole"></pr-select>')
    await pass(2500)

    isDown = false
    window.dispatchEvent(new Event('online'))
    await pass(0)
    expect(document.querySelector('.field')).not.toBeNull()
  })

  it('offers to reload once trying again failed, with a warning', async () => {
    const reload = vi.spyOn(pageReloader, 'reload').mockImplementation(() => undefined)
    failing('PrSelect')
    mountPage('<pr-select label="Pole"></pr-select>')
    await pass(2500)
    expect(message()!.querySelectorAll('button')).toHaveLength(1)

    message()!.querySelector('button')!.click()
    await pass(0)

    expect(message()?.textContent).toContain('Recharger efface ce que vous avez saisi')
    message()!.querySelectorAll('button')[1].click()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('stays quiet for what shows nothing anyway, not for a dialog with its button or opened', async () => {
    for (const name of ['PrDialog', 'PrToastProvider', 'PrSheet', 'PrAlertDialog']) failing(name)
    mountPage(`<pr-toast-provider></pr-toast-provider><pr-sheet :open="false"></pr-sheet>
      <pr-dialog label="Supprimer"><template #trigger><button>Supprimer</button></template></pr-dialog>
      <pr-alert-dialog label="Quitter" :open="true"></pr-alert-dialog>`)
    await pass(2500)

    expect([...document.querySelectorAll('[data-prisme="load-error"]')].map(element => element.firstElementChild?.textContent))
      .toEqual(['« Supprimer » ne s\'est pas chargé.', '« Quitter » ne s\'est pas chargé.'])
  })
})
