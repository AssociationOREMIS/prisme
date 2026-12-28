// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PrPdfFieldEditor from './PrPdfFieldEditor.vue'

// The pages are not drawn in jsdom: the viewer only says that there is one.
vi.mock('../PdfViewer', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    PrPdfViewer: defineComponent({
      emits: ['load'],
      setup(_props, { emit, expose }) {
        expose({ scrollElement: () => null, pageElement: () => null, goToPage: () => {} })
        emit('load', [{ page: 1, width: 595, height: 842 }])
        return () => h('div')
      },
    }),
  }
})

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => mounted.splice(0).forEach(wrapper => wrapper.unmount()))

async function mountEditor() {
  const wrapper = mount(PrPdfFieldEditor, { props: { src: 'agreement.pdf', label: 'Convention' }, attachTo: document.body })
  mounted.push(wrapper)
  await nextTick()
  const type = wrapper.get<HTMLElement>('[data-pdf-type="date"]')
  /** Presses the button, drags down, and says whether the browser may scroll the page. */
  async function drag(pointerType: string) {
    const pointer = (name: string, clientY: number) => {
      const event = new MouseEvent(name, { bubbles: true, cancelable: true, clientX: 10, clientY, button: 0 })
      type.element.dispatchEvent(Object.assign(event, { pointerId: 1, pointerType }))
    }
    pointer('pointerdown', 10)
    pointer('pointermove', 60)
    const scrolls = type.element.dispatchEvent(new Event('touchmove', { bubbles: true, cancelable: true }))
    await nextTick()
    return scrolls
  }
  return { wrapper, type, drag, ghost: () => wrapper.find('.pr-pdf-field-editor__ghost').exists() }
}

describe('PrPdfFieldEditor, the buttons of the field types', () => {
  it('lets a finger scroll the page from them, and a tap still adds the field', async () => {
    const { wrapper, type, drag, ghost } = await mountEditor()
    expect(type.classes()).not.toContain('pr:touch-none')
    expect(await drag('touch')).toBe(true)
    expect(ghost()).toBe(false)
    await type.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject([{ type: 'date', page: 1 }])
  })

  it.each(['mouse', 'pen'])('keeps dragging a type with a %s, without scrolling', async (pointerType) => {
    const { drag, ghost } = await mountEditor()
    expect(await drag(pointerType)).toBe(false)
    expect(ghost()).toBe(true)
  })
})
