// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrImageViewer, type PrImageViewerImage } from '.'
import { clampZoom, nextZoomStep } from './zoom'

const images: PrImageViewerImage[] = [
  { src: '/plan.png', alt: 'Plan du collège, la cour au centre', caption: 'Plan du collège' },
  { src: '/capture.png', alt: 'Capture d’un message moqueur sur un réseau social' },
  { src: '/page-1.png', alt: 'Page 1 du compte rendu de la CPE', caption: 'Compte rendu, page 1' },
]

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const button = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(element => (element.getAttribute('aria-label') ?? element.textContent?.trim()) === name)!
const press = async (key: string, target: HTMLElement = document.activeElement as HTMLElement) => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await nextTick()
}
const title = () => dialog()?.querySelector('h2')?.textContent
const zoomText = () => dialog()?.querySelector('.pr-image-viewer__zoom')?.textContent?.replace(/\s+/g, ' ').trim()

async function openFirst() {
  const wrapper = mount(PrImageViewer, { props: { images }, attachTo: document.body })
  const thumbnail = button('Agrandir : Plan du collège, la cour au centre')
  thumbnail.focus()
  thumbnail.click()
  await nextTick()
  await nextTick()
  return { wrapper, thumbnail }
}

describe('PrImageViewer thumbnails', () => {
  it('are buttons named after the text alternative', () => {
    mount(PrImageViewer, { props: { images }, attachTo: document.body })
    const thumbnails = document.querySelectorAll('ul[aria-label="Galerie d’images"] > li > button')
    expect(thumbnails).toHaveLength(3)
    expect(thumbnails[1].getAttribute('aria-label')).toBe('Agrandir : Capture d’un message moqueur sur un réseau social')
    expect(thumbnails[1].getAttribute('aria-haspopup')).toBe('dialog')
    // The button carries the name: its image is not read twice.
    expect(thumbnails[1].querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it('can be left out, the viewer opened by v-model', async () => {
    mount(PrImageViewer, { props: { images, thumbnails: false, modelValue: 1 }, attachTo: document.body })
    await nextTick()
    expect(document.querySelector('ul')).toBeNull()
    expect(title()).toBe('Capture d’un message moqueur sur un réseau social')
  })

  it('warns about an image without alt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(PrImageViewer, { props: { images: [...images, { src: '/vide.png', alt: ' ' }] }, attachTo: document.body })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('PrImageViewer: image 4 (/vide.png) has no `alt`'))
    expect(button('Agrandir : Image 4 sur 4')).toBeTruthy()
  })

  it('does not warn when every image has its alt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(PrImageViewer, { props: { images }, attachTo: document.body })
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('PrImageViewer viewer', () => {
  it('does not write the alt twice when it is already the title', async () => {
    mount(PrImageViewer, { props: { images, modelValue: 1 }, attachTo: document.body })
    await nextTick()
    expect(title()).toBe('Capture d’un message moqueur sur un réseau social')
    expect(dialog()?.querySelector('img')?.getAttribute('alt')).toBe('Capture d’un message moqueur sur un réseau social')
    expect(dialog()?.querySelector('figcaption')).toBeNull()
  })

  it('opens on a thumbnail, titled by the caption, with the alt shown under the image', async () => {
    const { wrapper } = await openFirst()
    expect(title()).toBe('Plan du collège')
    expect(dialog()?.querySelector('img')?.getAttribute('alt')).toBe('Plan du collège, la cour au centre')
    expect(dialog()?.querySelector('.pr-image-viewer__alt')?.textContent).toBe('Description : Plan du collège, la cour au centre')
    expect(dialog()?.querySelector('.pr-image-viewer__position')?.textContent).toBe('Image 1 sur 3')
    expect(wrapper.emitted('update:modelValue')).toEqual([[0]])
  })

  it('is described by the keyboard hint', async () => {
    await openFirst()
    const hint = document.getElementById(dialog()!.getAttribute('aria-describedby')!)
    expect(hint?.textContent).toContain('Flèches gauche et droite')
  })

  it('changes image with the arrows and announces it, stopping at either end', async () => {
    const { wrapper } = await openFirst()
    await press('ArrowRight', dialog()!)
    expect(dialog()?.querySelector('.pr-image-viewer__position')?.textContent).toBe('Image 2 sur 3')
    expect(dialog()?.querySelector('[aria-live="polite"]')?.textContent).toBe('Image 2 sur 3, Capture d’un message moqueur sur un réseau social')
    await press('End', dialog()!)
    expect(title()).toBe('Compte rendu, page 1')
    expect(button('Image suivante').getAttribute('aria-disabled')).toBe('true')
    await press('ArrowRight', dialog()!)
    expect(title()).toBe('Compte rendu, page 1')
    await press('ArrowLeft', dialog()!)
    await press('Home', dialog()!)
    expect(button('Image précédente').getAttribute('aria-disabled')).toBe('true')
    expect(wrapper.emitted('update:modelValue')).toEqual([[0], [1], [2], [1], [0]])
  })

  it('keeps the focus on a button that reaches the end', async () => {
    await openFirst()
    const next = button('Image suivante')
    next.focus()
    next.click()
    next.click()
    next.click()
    await nextTick()
    expect(dialog()?.querySelector('.pr-image-viewer__position')?.textContent).toBe('Image 3 sur 3')
    expect(next.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(next)
  })

  it('zooms between 50 % and 400 % with the buttons and the keys', async () => {
    await openFirst()
    expect(zoomText()).toBe('Niveau de zoom 100 %')
    for (let i = 0; i < 6; i++) button('Zoom avant').click()
    await nextTick()
    expect(zoomText()).toBe('Niveau de zoom 400 %')
    expect(button('Zoom avant').getAttribute('aria-disabled')).toBe('true')
    expect(dialog()?.querySelector('[aria-live="polite"]')?.textContent).toBe('400 %')
    await press('0', dialog()!)
    expect(zoomText()).toBe('Niveau de zoom 100 %')
    for (let i = 0; i < 6; i++) await press('-', dialog()!)
    expect(zoomText()).toBe('Niveau de zoom 50 %')
    expect(button('Zoom arrière').getAttribute('aria-disabled')).toBe('true')
    button('Ajuster').click()
    await nextTick()
    expect(zoomText()).toBe('Niveau de zoom 100 %')
  })

  it('moves a zoomed image with the arrows instead of changing image', async () => {
    await openFirst()
    await press('+', dialog()!)
    expect(zoomText()).toBe('Niveau de zoom 150 %')
    await press('ArrowRight', dialog()!)
    expect(title()).toBe('Plan du collège')
    // Fitted again, the arrows change image.
    await press('0', dialog()!)
    await press('ArrowRight', dialog()!)
    expect(dialog()?.querySelector('.pr-image-viewer__position')?.textContent).toBe('Image 2 sur 3')
  })

  it('fits each new image', async () => {
    await openFirst()
    await press('+', dialog()!)
    button('Image suivante').click()
    await nextTick()
    expect(zoomText()).toBe('Niveau de zoom 100 %')
  })

  it('zooms with Ctrl and the wheel only', async () => {
    await openFirst()
    const stage = dialog()!.querySelector<HTMLElement>('.pr-image-viewer__stage')!
    stage.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))
    await nextTick()
    expect(zoomText()).toBe('Niveau de zoom 100 %')
    const event = new WheelEvent('wheel', { deltaY: -2000, ctrlKey: true, bubbles: true, cancelable: true })
    stage.dispatchEvent(event)
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(zoomText()).toBe('Niveau de zoom 400 %')
  })

  it('closes on Escape and gives the focus back to the thumbnail of the image last seen', async () => {
    const { wrapper } = await openFirst()
    await press('ArrowRight', dialog()!)
    await press('Escape', dialog()!)
    await nextTick()
    await nextTick()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(button('Agrandir : Capture d’un message moqueur sur un réseau social'))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
  })

  it('follows v-model', async () => {
    const wrapper = mount(PrImageViewer, { props: { images, modelValue: null }, attachTo: document.body })
    expect(dialog()).toBeNull()
    await wrapper.setProps({ modelValue: 2 })
    await nextTick()
    expect(title()).toBe('Compte rendu, page 1')
    await wrapper.setProps({ modelValue: null })
    await vi.waitFor(() => expect(dialog()).toBeNull())
  })
})

describe('zoom steps', () => {
  it('stays within 50 % and 400 %', () => {
    expect(clampZoom(0.1)).toBe(0.5)
    expect(clampZoom(9)).toBe(4)
    expect(clampZoom(Number.NaN)).toBe(1)
  })

  it('goes to the next step from anywhere between two', () => {
    expect(nextZoomStep(1, 1)).toBe(1.5)
    expect(nextZoomStep(1.2, 1)).toBe(1.5)
    expect(nextZoomStep(1.2, -1)).toBe(1)
    expect(nextZoomStep(4, 1)).toBe(4)
    expect(nextZoomStep(0.5, -1)).toBe(0.5)
  })
})
