// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrImageAnnotator, type PrImageAnnotatorZone } from '.'
import { centeredRect, clampRect, dragCorner, moveRect, normalizeZones, rectFromPoints, resizeRect } from './geometry'

const tags = [
  { value: 'insult', label: 'Insulte', color: '#c0392b' },
  { value: 'exclusion', label: 'Exclusion', color: '#2b4a6b' },
]
const zones: PrImageAnnotatorZone[] = [
  { id: 'a', x: 10, y: 10, width: 20, height: 20, tag: 'insult', comment: 'Moquerie sur la coiffure' },
  { id: 'b', x: 60, y: 50, width: 30, height: 20 },
]

const mounted: { unmount: () => void }[] = []
afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function mountAnnotator(props: Record<string, unknown> = {}) {
  const wrapper = mount(PrImageAnnotator, {
    props: { src: '/capture.png', alt: 'Capture d’une conversation de groupe', tags, modelValue: zones, ...props },
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return wrapper
}

const zoneButtons = () => [...document.querySelectorAll<HTMLButtonElement>('[data-zone-id]')]
const button = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(element => (element.getAttribute('aria-label') ?? element.textContent?.trim()) === name)!
const live = () => document.querySelector('[aria-live="polite"]')?.textContent
const lastEmitted = (wrapper: ReturnType<typeof mountAnnotator>) => {
  const events = wrapper.emitted('update:modelValue') as PrImageAnnotatorZone[][][] | undefined
  return events?.at(-1)?.[0]
}
/** The popover's content is loaded asynchronously by reka-ui. */
async function openEditor(): Promise<HTMLElement> {
  return vi.waitFor(() => {
    const editor = document.querySelector<HTMLElement>('.pr-image-annotator__editor')
    if (!editor) throw new Error('No editor yet')
    return editor
  })
}
async function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  await nextTick()
}

/** The layer measures 400 x 200 px at (0, 0): 1 % is 4 px across and 2 px down. */
function stubLayer() {
  const layer = document.querySelector<HTMLElement>('.pr-image-annotator__layer')!
  layer.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 200, right: 400, bottom: 200, x: 0, y: 0, toJSON: () => ({}) })
  return layer
}
function pointer(target: Element, type: string, clientX: number, clientY: number, pointerType = 'mouse') {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button: 0 })
  Object.assign(event, { pointerId: 1, pointerType })
  target.dispatchEvent(event)
}

describe('geometry', () => {
  it('keeps a zone inside the image and at least the minimum size', () => {
    expect(clampRect({ x: 95, y: -5, width: 20, height: 1 })).toEqual({ x: 80, y: 0, width: 20, height: 2 })
    expect(clampRect({ x: Number.NaN, y: 10, width: 300, height: 10 })).toEqual({ x: 0, y: 10, width: 100, height: 10 })
  })

  it('draws from any corner to the other, cut at the edges', () => {
    expect(rectFromPoints({ x: 50, y: 60 }, { x: 20, y: 10 })).toEqual({ x: 20, y: 10, width: 30, height: 50 })
    expect(rectFromPoints({ x: 90, y: 90 }, { x: 120, y: 130 })).toEqual({ x: 90, y: 90, width: 10, height: 10 })
  })

  it('moves and resizes within the image', () => {
    expect(moveRect({ x: 85, y: 5, width: 10, height: 10 }, 10, -10)).toEqual({ x: 90, y: 0, width: 10, height: 10 })
    expect(resizeRect({ x: 85, y: 5, width: 10, height: 10 }, 10, -20)).toEqual({ x: 85, y: 5, width: 15, height: 2 })
  })

  it('drags a corner without turning the zone inside out', () => {
    expect(dragCorner({ x: 10, y: 10, width: 20, height: 20 }, 'nw', { x: 50, y: 0 })).toEqual({ x: 28, y: 0, width: 2, height: 30 })
    expect(dragCorner({ x: 10, y: 10, width: 20, height: 20 }, 'se', { x: 120, y: 40 })).toEqual({ x: 10, y: 10, width: 90, height: 30 })
  })

  it('shifts each new centred zone a little', () => {
    expect(centeredRect(0)).toEqual({ x: 40, y: 40, width: 20, height: 20 })
    expect(centeredRect(1)).toEqual({ x: 44, y: 44, width: 20, height: 20 })
  })

  it('checks the zones it is given', () => {
    const normalized = normalizeZones([{ id: 3, x: 90, y: 0, width: 50, height: 10, tag: '', comment: 'Ici' }, null, 'zone'])
    expect(normalized).toEqual([{ id: '3', x: 50, y: 0, width: 50, height: 10, comment: 'Ici' }])
    expect(normalizeZones('[]')).toEqual([])
  })
})

describe('PrImageAnnotator display', () => {
  it('places the zones in percent of the image, numbered and named by their tag', () => {
    mountAnnotator()
    const [first, second] = zoneButtons()
    expect(first.style.left).toBe('10%')
    expect(first.style.width).toBe('20%')
    expect(first.getAttribute('aria-label')).toBe('Zone 1, Insulte')
    expect(first.textContent?.trim()).toBe('1')
    expect(second.getAttribute('aria-label')).toBe('Zone 2')
    expect(document.querySelector('img')?.getAttribute('alt')).toBe('Capture d’une conversation de groupe')
  })

  it('lists the zones in words, with their tag and comment', () => {
    mountAnnotator()
    const items = document.querySelectorAll('ol[aria-label="Liste des zones"] > li')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toContain('Insulte')
    expect(items[0].textContent).toContain('Moquerie sur la coiffure')
    expect(items[1].textContent).toContain('Sans étiquette')
    expect(items[1].textContent).toContain('Pas de commentaire')
    expect(button('Modifier la zone 1')).toBeTruthy()
  })

  it('warns about an image without alt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountAnnotator({ alt: ' ' })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('PrImageAnnotator: the image (/capture.png) has no `alt`'))
  })

  it('read only: no tools, no list buttons, a zone opens its tag and comment', async () => {
    mountAnnotator({ readonly: true })
    expect(document.querySelector('[aria-pressed]')).toBeNull()
    expect(document.querySelector('[aria-label^="Supprimer"]')).toBeNull()
    zoneButtons()[0].click()
    const editor = await openEditor()
    expect(editor?.textContent).toContain('Moquerie sur la coiffure')
    expect(editor?.querySelector('textarea')).toBeNull()
  })

  it('posts the zones as JSON with a Blade form', () => {
    mountAnnotator({ name: 'zones' })
    const input = document.querySelector<HTMLInputElement>('input[type="hidden"][name="zones"]')!
    expect(JSON.parse(input.value)).toEqual(zones)
  })

  it('starts from defaultValue without v-model', async () => {
    mounted.push(mount(PrImageAnnotator, { props: { src: '/plan.png', alt: 'Plan', defaultValue: zones, name: 'zones' }, attachTo: document.body }))
    await press(zoneButtons()[1], 'Delete')
    expect(JSON.parse(document.querySelector<HTMLInputElement>('input[name="zones"]')!.value)).toEqual([zones[0]])
  })
})

describe('PrImageAnnotator keyboard', () => {
  it('adds a zone in the middle, focused and announced', async () => {
    const wrapper = mountAnnotator()
    button('Ajouter une zone').click()
    await nextTick()
    await nextTick()
    expect(lastEmitted(wrapper)).toHaveLength(3)
    expect(lastEmitted(wrapper)?.[2]).toMatchObject({ x: 48, y: 48, width: 20, height: 20 })
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Zone 3')
    expect(live()).toBe('Zone 3 ajoutée')
  })

  it('moves with the arrows (1 %, 10 % with Ctrl) and announces once the keys stop', async () => {
    vi.useFakeTimers()
    const wrapper = mountAnnotator()
    const zone = zoneButtons()[0]
    zone.focus()
    await press(zone, 'ArrowRight')
    await press(zone, 'ArrowDown', { ctrlKey: true })
    expect(lastEmitted(wrapper)?.[0]).toMatchObject({ x: 11, y: 20, width: 20, height: 20 })
    expect(live()).toBe('')
    vi.advanceTimersByTime(600)
    await nextTick()
    await nextTick()
    expect(live()).toBe('Zone 1 déplacée : 11 % depuis la gauche, 20 % depuis le haut')
  })

  it('resizes with Shift and the arrows, never past the image', async () => {
    const wrapper = mountAnnotator()
    const zone = zoneButtons()[1]
    await press(zone, 'ArrowRight', { shiftKey: true, ctrlKey: true })
    expect(lastEmitted(wrapper)?.[1]).toMatchObject({ x: 60, width: 40 })
    await press(zone, 'ArrowRight', { shiftKey: true })
    expect(lastEmitted(wrapper)?.[1]).toMatchObject({ x: 60, width: 40 })
    await press(zone, 'ArrowLeft', { ctrlKey: true })
    await press(zone, 'ArrowLeft', { ctrlKey: true })
    await press(zone, 'ArrowLeft', { ctrlKey: true })
    expect(lastEmitted(wrapper)?.[1]).toMatchObject({ x: 30, width: 40 })
  })

  it('deletes with the Delete key and moves the focus to the next zone', async () => {
    const wrapper = mountAnnotator()
    zoneButtons()[0].focus()
    await press(zoneButtons()[0], 'Delete')
    await nextTick()
    expect(lastEmitted(wrapper)?.map(zone => zone.id)).toEqual(['b'])
    expect(document.activeElement?.getAttribute('data-zone-id')).toBe('b')
    expect(live()).toBe('Zone 1 supprimée')
  })

  it('opens the tag and comment on Enter (a click without pointer) and saves them', async () => {
    const wrapper = mountAnnotator()
    zoneButtons()[1].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))
    const editor = await openEditor()
    const radio = editor.querySelector<HTMLInputElement>('input[type="radio"][value="exclusion"]')!
    radio.click()
    const textarea = editor.querySelector('textarea')!
    textarea.value = 'Personne ne lui parle'
    textarea.dispatchEvent(new Event('input'))
    button('Enregistrer').click()
    await nextTick()
    await nextTick()
    await vi.waitFor(() => expect(document.querySelector('.pr-image-annotator__editor')).toBeNull())
    expect(lastEmitted(wrapper)?.[1]).toEqual({ id: 'b', x: 60, y: 50, width: 30, height: 20, tag: 'exclusion', comment: 'Personne ne lui parle' })
    expect(live()).toBe('Zone 2 enregistrée')
  })

  it('stops at maxZones', async () => {
    const wrapper = mountAnnotator({ maxZones: 2 })
    expect(button('Ajouter une zone').getAttribute('aria-disabled')).toBe('true')
    expect(document.body.textContent).toContain('2 zones sur 2')
    expect(document.body.textContent).toContain('Nombre maximal de zones atteint (2)')
    button('Ajouter une zone').click()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('PrImageAnnotator pointer', () => {
  it('draws a zone in the drawing mode only', async () => {
    const wrapper = mountAnnotator({ modelValue: [] })
    const layer = stubLayer()
    pointer(layer, 'pointerdown', 40, 20)
    pointer(layer, 'pointermove', 120, 80)
    pointer(layer, 'pointerup', 120, 80)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    const toggle = button('Tracer une zone')
    toggle.click()
    await nextTick()
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(layer.classList).toContain('pr:touch-none')
    pointer(layer, 'pointerdown', 120, 80)
    pointer(layer, 'pointermove', 40, 20)
    pointer(layer, 'pointerup', 40, 20)
    await nextTick()
    expect(lastEmitted(wrapper)).toEqual([expect.objectContaining({ x: 10, y: 10, width: 20, height: 30 })])
  })

  it('draws nothing smaller than the minimum size', async () => {
    const wrapper = mountAnnotator({ modelValue: [] })
    const layer = stubLayer()
    button('Tracer une zone').click()
    await nextTick()
    pointer(layer, 'pointerdown', 40, 20)
    pointer(layer, 'pointerup', 42, 21)
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('moves a zone with a drag, saved once released', async () => {
    const wrapper = mountAnnotator()
    stubLayer()
    const zone = zoneButtons()[0]
    pointer(zone, 'pointerdown', 80, 40)
    pointer(zone, 'pointermove', 120, 60)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    pointer(zone, 'pointerup', 120, 60)
    await nextTick()
    expect(lastEmitted(wrapper)?.[0]).toMatchObject({ x: 20, y: 20, width: 20, height: 20 })
  })

  it('resizes the selected zone by a corner', async () => {
    const wrapper = mountAnnotator()
    stubLayer()
    zoneButtons()[0].focus()
    await nextTick()
    const corner = zoneButtons()[0].querySelector('[data-corner="se"]')!
    pointer(corner, 'pointerdown', 120, 60)
    pointer(corner, 'pointermove', 200, 100)
    pointer(corner, 'pointerup', 200, 100)
    await nextTick()
    expect(lastEmitted(wrapper)?.[0]).toMatchObject({ x: 10, y: 10, width: 40, height: 40 })
  })

  it('does not make the corner jump to a handle taken beside it', async () => {
    const wrapper = mountAnnotator()
    stubLayer()
    zoneButtons()[0].focus()
    await nextTick()
    const corner = zoneButtons()[0].querySelector('[data-corner="se"]')!
    pointer(corner, 'pointerdown', 140, 70)
    pointer(corner, 'pointermove', 180, 90)
    pointer(corner, 'pointerup', 180, 90)
    await nextTick()
    expect(lastEmitted(wrapper)?.[0]).toMatchObject({ x: 10, y: 10, width: 30, height: 30 })
  })

  it('puts a dragged zone back on Escape', async () => {
    const wrapper = mountAnnotator()
    stubLayer()
    const zone = zoneButtons()[0]
    pointer(zone, 'pointerdown', 80, 40)
    pointer(zone, 'pointermove', 160, 80)
    await nextTick()
    expect(zone.style.left).toBe('30%')
    await press(zone, 'Escape')
    expect(zone.style.left).toBe('10%')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('lets a finger on a zone not yet selected scroll the page', async () => {
    const wrapper = mountAnnotator()
    stubLayer()
    const zone = zoneButtons()[1]
    expect(zone.classList).not.toContain('pr:touch-none')
    pointer(zone, 'pointerdown', 260, 110, 'touch')
    pointer(zone, 'pointermove', 300, 150, 'touch')
    pointer(zone, 'pointerup', 300, 150, 'touch')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(zone.classList).toContain('pr:touch-none')
  })
})

describe('PrImageAnnotator comment being written', () => {
  // Heard by listeners: test-utils forgets the events of a component once it is unmounted.
  function heard() {
    const updates: PrImageAnnotatorZone[][] = []
    const drafts: (PrImageAnnotatorZone[] | null)[] = []
    const listeners = { 'onUpdate:modelValue': (value: PrImageAnnotatorZone[]) => updates.push(value), 'onDraft': (value: PrImageAnnotatorZone[] | null) => drafts.push(value) }
    return { updates, drafts, listeners }
  }
  const closed = () => vi.waitFor(() => expect(document.querySelector('.pr-image-annotator__editor')).toBeNull())
  async function write(comment: string) {
    zoneButtons()[1].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))
    const textarea = (await openEditor()).querySelector('textarea')!
    textarea.value = comment
    textarea.dispatchEvent(new Event('input'))
    await nextTick()
  }

  it('saves it when Escape closes the editor', async () => {
    const wrapper = mountAnnotator()
    await write('Personne ne lui parle')
    await press(document.querySelector<HTMLElement>('.pr-image-annotator__editor textarea')!, 'Escape')
    await closed()
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(lastEmitted(wrapper)?.[1]).toEqual({ ...zones[1], comment: 'Personne ne lui parle' })
  })

  it('discards it with « Annuler », and tells the app nothing is pending any more', async () => {
    const { updates, drafts, listeners } = heard()
    const wrapper = mountAnnotator({ keepDraft: true, ...listeners })
    await write('Personne ne lui parle')
    expect(drafts).toEqual([[zones[0], { ...zones[1], comment: 'Personne ne lui parle' }]])
    button('Annuler').click()
    await closed()
    expect(drafts.at(-1)).toBeNull()
    wrapper.unmount()
    expect(updates).toEqual([])
  })

  it('emits nothing when nothing changed', async () => {
    const { updates, drafts, listeners } = heard()
    const wrapper = mountAnnotator({ keepDraft: true, ...listeners })
    await write('   ')
    await press(document.querySelector<HTMLElement>('.pr-image-annotator__editor textarea')!, 'Escape')
    await closed()
    await write('')
    button('Enregistrer').click()
    await closed()
    wrapper.unmount()
    expect(updates).toEqual([])
    expect(drafts).toEqual([])
  })

  it('goes away with the component, unless `keepDraft`', async () => {
    const dropped = heard()
    const first = mountAnnotator(dropped.listeners)
    await write('Perdu')
    first.unmount()
    expect(dropped.updates).toEqual([])
    expect(dropped.drafts.at(-1)).toBeNull()

    const kept = heard()
    const second = mountAnnotator({ keepDraft: true, name: 'zones', ...kept.listeners })
    await write('Gardé')
    expect(JSON.parse(document.querySelector<HTMLInputElement>('input[name="zones"]')!.value)[1].comment).toBe('Gardé')
    second.unmount()
    expect(kept.updates).toEqual([[zones[0], { ...zones[1], comment: 'Gardé' }]])
    expect(kept.drafts.at(-1)).toBeNull()
  })

  it('reports what is written in the full screen view', async () => {
    const { updates, drafts, listeners } = heard()
    const wrapper = mountAnnotator({ keepDraft: true, ...listeners })
    button('Agrandir').click()
    const zone = await vi.waitFor(() => {
      const element = document.querySelector<HTMLElement>('.pr-image-annotator__dialog [data-zone-id="b"]')
      if (!element) throw new Error('No full screen view yet')
      return element
    })
    zone.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))
    const textarea = (await openEditor()).querySelector('textarea')!
    textarea.value = 'En grand'
    textarea.dispatchEvent(new Event('input'))
    await nextTick()
    expect(drafts.at(-1)?.[1].comment).toBe('En grand')
    wrapper.unmount()
    expect(updates).toEqual([[zones[0], { ...zones[1], comment: 'En grand' }]])
    expect(drafts.at(-1)).toBeNull()
  })
})
