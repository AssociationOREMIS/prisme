// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrSignaturePad } from '.'
import { signatureFromText, signaturePng } from './image'

// jsdom has no canvas: the image says what it was made from.
vi.mock('./image', async (original) => ({
  ...await original<typeof import('./image')>(),
  signatureFromText: vi.fn(async (text: string) => (text.trim() ? `typed:${text.trim()}` : null)),
  signaturePng: vi.fn(() => 'drawn'),
}))

let wrapper: VueWrapper<InstanceType<typeof PrSignaturePad>>

beforeEach(() => {
  vi.useFakeTimers()
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never
})
afterEach(() => {
  wrapper.unmount()
  vi.useRealTimers()
})

function mountPad(props: Record<string, unknown> = {}) {
  wrapper = mount(PrSignaturePad, { attachTo: document.body, props: { name: 'signature', ...props } })
}
const posted = () => wrapper.get<HTMLInputElement>('input[name="signature"]').element.value
const emitted = () => (wrapper.emitted('update:modelValue') ?? []).map(([value]) => value)
async function settle() {
  await vi.runAllTimersAsync()
  await flushPromises()
}
async function open(label: string) {
  const tab = wrapper.findAll('[role="tab"]').find(element => element.text() === label)!
  await tab.trigger('mousedown', { button: 0 })
  await settle()
}
async function draw() {
  const canvas = wrapper.get('canvas').element
  for (const type of ['pointerdown', 'pointerup']) {
    const event = new MouseEvent(type, { bubbles: true, clientX: 10, clientY: 10 })
    Object.assign(event, { pointerId: 1, pointerType: 'touch' })
    canvas.dispatchEvent(event)
  }
  await flushPromises()
}

describe('PrSignaturePad', () => {
  it('ready() gives the image of the whole name, without waiting for a pause', async () => {
    mountPad({ modes: ['type'] })
    await wrapper.get('input[autocomplete="name"]').setValue('Cam')
    await settle()
    expect(posted()).toBe('typed:Cam')
    expect(wrapper.vm.pending).toBe(false)

    await wrapper.get('input[autocomplete="name"]').setValue('Camille MARTIN')
    expect(wrapper.vm.pending).toBe(true)
    await expect(wrapper.vm.ready()).resolves.toBe('typed:Camille MARTIN')
    expect(wrapper.vm.pending).toBe(false)
    expect(emitted()).toEqual(['typed:Cam', 'typed:Camille MARTIN'])
  })

  it('ready() never gives the image of an older name that comes late', async () => {
    mountPad({ modes: ['type'] })
    let finishFirst: (image: string) => void = () => {}
    vi.mocked(signatureFromText).mockImplementationOnce(() => new Promise(resolve => (finishFirst = resolve)))
    await wrapper.get('input[autocomplete="name"]').setValue('Cam')
    await vi.advanceTimersByTimeAsync(200)
    await wrapper.get('input[autocomplete="name"]').setValue('Camille')
    finishFirst('typed:Cam')
    await flushPromises()
    expect(emitted()).toEqual([])
    await expect(wrapper.vm.ready()).resolves.toBe('typed:Camille')
  })

  it('keeps the starting signature when the person only looks at the other ways', async () => {
    mountPad({ defaultValue: 'saved' })
    await open('Écrire')
    expect(posted()).toBe('saved')
    await open('Dessiner')
    expect(posted()).toBe('saved')
    expect(emitted()).toEqual([])
    expect(wrapper.find('.pr-signature-pad__preview').exists()).toBe(true)
  })

  it('gives the starting signature back after the name proposed in « Écrire »', async () => {
    mountPad({ defaultValue: 'saved', defaultName: 'Camille' })
    await open('Écrire')
    expect(posted()).toBe('typed:Camille')
    await open('Dessiner')
    expect(posted()).toBe('saved')
  })

  it('tells whether the person made something: not the name proposed, nor a drawing erased', async () => {
    mountPad({ defaultName: 'Camille' })
    await open('Écrire')
    expect(posted()).toBe('typed:Camille')
    expect(wrapper.vm.made).toBe(false)
    await wrapper.get('input[autocomplete="name"]').setValue('Camille M.')
    expect(wrapper.vm.made).toBe(true)
    await wrapper.get('input[autocomplete="name"]').setValue('Camille')
    expect(wrapper.vm.made).toBe(false)

    await open('Dessiner')
    await draw()
    expect(wrapper.vm.made).toBe(true)
    // Another way open: the drawing is still there, and would be lost.
    await open('Écrire')
    expect(wrapper.vm.made).toBe(true)
    wrapper.vm.clear()
    expect(wrapper.vm.made).toBe(false)
  })

  it('replaces the starting signature for good once one is drawn, or erased', async () => {
    mountPad({ defaultValue: 'saved' })
    await draw()
    expect(signaturePng).toHaveBeenCalled()
    expect(posted()).toBe('drawn')
    wrapper.vm.clear()
    await open('Écrire')
    await open('Dessiner')
    expect(posted()).toBe('')
  })
})
