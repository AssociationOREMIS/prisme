// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { Search } from '@lucide/vue'
import { describe, expect, it } from 'vitest'
import { PrInput } from '.'

describe('PrInput', () => {
  it.each([undefined, Search])('leaves a number field on a wheel turn, so the page scrolls and the number stays', async (icon) => {
    const wrapper = mount(PrInput, { props: { type: 'number', defaultValue: 12, label: 'Note', icon }, attachTo: document.body })
    const input = wrapper.find('input')
    input.element.focus()

    await input.trigger('wheel', { deltaY: 100 })

    expect(document.activeElement).not.toBe(input.element)
    expect(input.element.value).toBe('12')
    wrapper.unmount()
  })

  it('keeps the focus of a text field on a wheel turn', async () => {
    const wrapper = mount(PrInput, { props: { label: 'Nom' }, attachTo: document.body })
    const input = wrapper.find('input')
    input.element.focus()

    await input.trigger('wheel', { deltaY: 100 })

    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })
})
