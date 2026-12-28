// @vitest-environment jsdom
// The components find their own elements when they are mounted in a shadow root (mountPrismeIsolated),
// which `document.getElementById` does not see: the focus was lost.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, type Component } from 'vue'
import { mountPrismeIsolated } from '../composables/mountPrismeIsolated'
import { PrErrorSummary } from './atoms/ErrorSummary'
import { PrInput } from './atoms/Input'
import { PrSlider } from './atoms/Slider'
import { PrCombobox } from './molecules/Combobox'
import { PrMediaPlayer } from './molecules/MediaPlayer'
import { rootOf } from './rootNode'

let unmount: (() => void) | undefined

function isolate(component: Component): ShadowRoot {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const mounted = mountPrismeIsolated(component, host)
  unmount = mounted.unmount
  return mounted.shadowRoot
}

beforeEach(() => {
  // Missing from jsdom.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  unmount?.()
  unmount = undefined
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('rootOf', () => {
  it('is the shadow root of an isolated element, the document otherwise', () => {
    const root = isolate({ render: () => h('p') })

    expect(rootOf(root.querySelector('p'))).toBe(root)
    expect(rootOf(document.body)).toBe(document)
    expect(rootOf(document.createElement('p'))).toBe(document)
    expect(rootOf(null)).toBe(document)
  })
})

describe('in a shadow root', () => {
  const options = [{ label: 'Lyon', value: 'lyon' }, { label: 'Paris', value: 'paris' }]

  it('PrCombobox gives the focus back to its field once emptied', async () => {
    const root = isolate({ render: () => h(PrCombobox, { label: 'Ville', options, defaultValue: 'lyon' }) })
    root.querySelector<HTMLElement>('.pr-combobox__clear')!.click()
    await nextTick()
    await nextTick()

    expect(root.activeElement).toBe(root.querySelector('.pr-combobox__input'))
  })

  it('PrCombobox gives the focus to its field once its last choice is removed', async () => {
    const root = isolate({ render: () => h(PrCombobox, { label: 'Villes', multiple: true, options, defaultValue: ['lyon'] }) })
    root.querySelector<HTMLElement>('.pr-combobox__tag-remove')!.click()
    await nextTick()
    await nextTick()

    expect(root.activeElement).toBe(root.querySelector('.pr-combobox__input'))
  })

  it('PrSlider takes the focus from its label', () => {
    const root = isolate({ render: () => h(PrSlider, { label: 'Volume' }) })
    root.querySelector('label')!.click()

    expect(root.activeElement).toBe(root.querySelector('[role="slider"]'))
  })

  it('PrErrorSummary reaches a field by its name, by its mark and by its id', () => {
    const root = isolate({
      render: () => h('form', [
        h(PrErrorSummary, { errors: { email: 'Email', city: 'Ville', phone: 'Téléphone' } }),
        h(PrInput, { label: 'Email', name: 'email' }),
        h(PrCombobox, { label: 'Ville', name: 'city', options }),
        h(PrInput, { label: 'Téléphone', id: 'phone' }),
      ]),
    })
    const [email, city, phone] = root.querySelectorAll<HTMLElement>('.pr-error-summary__link')

    email.click()
    expect(root.activeElement).toBe(root.querySelector('[name="email"]'))
    city.click()
    expect(root.activeElement).toBe(root.querySelector('.pr-combobox__input'))
    phone.click()
    expect(root.activeElement).toBe(root.querySelector('#phone'))
  })

  it('PrMediaPlayer goes back to the marker whose form is closed', async () => {
    const root = isolate({
      render: () => h(PrMediaPlayer, { src: '/entretien.mp3', kind: 'audio', title: 'Entretien', transcript: 'Bonjour.', allowMarkers: true, defaultValue: [{ id: 'm1', time: 12, label: 'Accueil' }] }),
    })
    root.querySelector<HTMLElement>('[id$="-edit-m1"]')!.click()
    await nextTick()
    const cancel = [...root.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Annuler')!
    cancel.click()
    await nextTick()
    await nextTick()

    expect(root.activeElement?.id).toMatch(/-edit-m1$/)
  })

  it('PrMediaPlayer knows it is in full screen, which the document says of the host', async () => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true })
    const request = vi.fn(async () => {})
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: request })
    try {
      const root = isolate({ render: () => h(PrMediaPlayer, { src: '/entretien.mp4', title: 'Entretien' }) })
      await nextTick()
      const button = root.querySelector<HTMLElement>('.pr-media-player__fullscreen')!
      button.click()
      expect(request).toHaveBeenCalled()

      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: root.host })
      Object.defineProperty(root, 'fullscreenElement', { configurable: true, value: root.querySelector('.pr-media-player__stage') })
      document.dispatchEvent(new Event('fullscreenchange'))
      await nextTick()

      expect(button.getAttribute('aria-label')).toBe('Quitter le plein écran')
    }
    finally {
      Reflect.deleteProperty(document, 'fullscreenEnabled')
      Reflect.deleteProperty(document, 'fullscreenElement')
      Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen')
    }
  })
})
