// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { PrWorkspace } from '.'

// A piece of reference content with its own state, like an open tab: it must survive the trip
// between the pane and the sheet.
let mounts = 0
const Counter = defineComponent({
  setup() {
    mounts += 1
    const count = ref(0)
    return () => h('button', { type: 'button', class: 'counter', onClick: () => { count.value += 1 } }, `Compteur ${count.value}`)
  },
})

afterEach(() => {
  document.body.innerHTML = ''
  localStorage.clear()
  mounts = 0
})

function mountWorkspace(props: Record<string, unknown> = {}) {
  return mount(PrWorkspace, {
    attachTo: document.body,
    props,
    slots: { reference: () => h(Counter), default: '<p class="work">Réponse</p>' },
  })
}

describe('PrWorkspace', () => {
  it('lays two named regions out side by side, in the DOM order of the screen', () => {
    const start = mountWorkspace({ layout: 'columns' })
    const [first, second] = start.findAll('section')
    expect(first.attributes('aria-label')).toBe('Dossier')
    expect(second.attributes('aria-label')).toBe('Travail')
    expect(first.attributes('tabindex')).toBe('0')
    expect(start.element.getAttribute('data-layout')).toBe('columns')
    expect((start.element as HTMLElement).style.gridTemplateColumns).toContain('41.6')
    expect(start.find('[role="separator"]').exists()).toBe(false)
    expect(start.find('.pr-workspace__toggle').exists()).toBe(false)
    start.unmount()

    const end = mountWorkspace({ layout: 'columns', referenceSide: 'end', referenceLabel: 'Dossier documentaire', mainLabel: 'Vos réponses' })
    expect(end.findAll('section').map(section => section.attributes('aria-label'))).toEqual(['Vos réponses', 'Dossier documentaire'])
    end.unmount()
  })

  it('shows only the work and a button on a narrow layout, the reference opening in a sheet', async () => {
    const wrapper = mountWorkspace({ layout: 'single', count: 3 })
    const reference = wrapper.find<HTMLElement>('.pr-workspace__reference')
    expect(reference.element.style.display).toBe('none')
    const button = wrapper.find<HTMLButtonElement>('.pr-workspace__toggle')
    expect(button.text()).toContain('Voir le dossier')
    expect(button.text()).toContain('3 documents')
    expect(button.attributes('aria-haspopup')).toBe('dialog')

    await button.trigger('click')
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    expect(dialog?.textContent).toContain('Dossier')
    expect(dialog?.querySelector('.counter')).not.toBeNull()
    expect(reference.element.querySelector('.counter')).toBeNull()
    wrapper.unmount()
  })

  it('renders the reference once and keeps its state between the pane and the sheet', async () => {
    const layout = ref<'columns' | 'single'>('columns')
    const wrapper = mount(defineComponent({
      setup: () => () => h(PrWorkspace, { layout: layout.value }, { reference: () => h(Counter), default: () => 'Travail' }),
    }), { attachTo: document.body })

    await wrapper.find('.counter').trigger('click')
    expect(wrapper.find('.counter').text()).toBe('Compteur 1')

    layout.value = 'single'
    await flushPromises()
    await wrapper.find('.pr-workspace__toggle').trigger('click')
    await flushPromises()
    const inSheet = document.querySelector<HTMLButtonElement>('[role="dialog"] .counter')
    expect(inSheet?.textContent).toBe('Compteur 1')
    inSheet?.click()
    await nextTick()

    // Back to the wide layout: the sheet closes, the same counter returns to its pane.
    layout.value = 'columns'
    await flushPromises()
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(wrapper.find('.pr-workspace__reference .counter').text()).toBe('Compteur 2')
    expect(mounts).toBe(1)
    wrapper.unmount()
  })

  it('gives the focus back to the button when the sheet closes', async () => {
    const wrapper = mountWorkspace({ layout: 'single' })
    const button = wrapper.find<HTMLButtonElement>('.pr-workspace__toggle')
    button.element.focus()
    await button.trigger('click')
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(button.element)
    // The content went back to its (hidden) pane, still mounted.
    expect(wrapper.find('.pr-workspace__reference .counter').exists()).toBe(true)
    expect(mounts).toBe(1)
    wrapper.unmount()
  })

  it('follows v-model:open', async () => {
    const wrapper = mountWorkspace({ layout: 'single', open: true })
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await wrapper.setProps({ open: false })
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })

  it('resizes with the arrow keys and keeps the width under the storage key', async () => {
    const wrapper = mountWorkspace({ layout: 'columns', resizable: true, storageKey: 'test:workspace', ratio: '1/1' })
    const separator = wrapper.find('[role="separator"]')
    expect(separator.attributes('aria-valuenow')).toBe('50')
    expect(separator.attributes('aria-label')).toBe('Largeur du volet Dossier')
    expect(separator.attributes('aria-controls')).toBe(wrapper.find('.pr-workspace__reference').attributes('id'))

    await separator.trigger('keydown', { key: 'ArrowRight' })
    expect(separator.attributes('aria-valuenow')).toBe('55')
    expect(localStorage.getItem('test:workspace')).toBe('55')
    await separator.trigger('keydown', { key: 'End' })
    expect(separator.attributes('aria-valuenow')).toBe('80')
    await separator.trigger('keydown', { key: 'Home' })
    expect(separator.attributes('aria-valuenow')).toBe('20')
    wrapper.unmount()

    localStorage.setItem('test:workspace', '64')
    const again = mountWorkspace({ layout: 'columns', resizable: true, storageKey: 'test:workspace' })
    expect(again.find('[role="separator"]').attributes('aria-valuenow')).toBe('64')
    again.unmount()
  })

  it('grows the left pane with the right arrow when the reference is on the right', async () => {
    const wrapper = mountWorkspace({ layout: 'columns', resizable: true, referenceSide: 'end', ratio: '1/1' })
    const separator = wrapper.find('[role="separator"]')
    await separator.trigger('keydown', { key: 'ArrowRight' })
    expect(separator.attributes('aria-valuenow')).toBe('45')
    wrapper.unmount()
  })
})
