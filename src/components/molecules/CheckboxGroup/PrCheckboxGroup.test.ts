// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PrCheckboxGroup } from '.'

const options = [
  { label: 'Bénévole', value: 'volunteer' },
  { label: 'Coordinateur', value: 'coordinator', description: 'Anime une équipe' },
  { label: 'Cadre', value: 'executive', disabled: true },
]

describe('PrCheckboxGroup', () => {
  it('is a fieldset named by its legend and described by its error then its hint', () => {
    const wrapper = mount(PrCheckboxGroup, { props: { label: 'Rôles', options, hint: 'Un ou plusieurs', error: ['Choisissez un rôle.'], required: true } })
    const fieldset = wrapper.find('fieldset')

    // The asterisk is hidden from screen readers: the word says it to them, a fieldset has no `aria-required`.
    expect(fieldset.find('legend').text()).toBe('Rôles* (obligatoire)')
    expect(fieldset.find('legend [aria-hidden="true"]').text()).toBe('*')
    expect(fieldset.attributes('aria-invalid')).toBe('true')
    const [first, second] = fieldset.attributes('aria-describedby')!.split(' ')
    expect(wrapper.find(`[id="${first}"]`).text()).toBe('Choisissez un rôle.')
    expect(wrapper.find(`[id="${second}"]`).text()).toBe('Un ou plusieurs')
    expect(wrapper.findAll('button[role="checkbox"]')).toHaveLength(3)
  })

  it('says nothing more in the legend of an optional question', () => {
    const wrapper = mount(PrCheckboxGroup, { props: { label: 'Rôles', options } })

    expect(wrapper.find('legend').text()).toBe('Rôles')
  })

  it('emits the ticked values in the options\' order', async () => {
    const wrapper = mount(PrCheckboxGroup, { props: { options, modelValue: ['coordinator'], 'onUpdate:modelValue': (value: string[]) => wrapper.setProps({ modelValue: value }) } })
    const boxes = wrapper.findAll('button[role="checkbox"]')

    await boxes[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([['volunteer', 'coordinator']])

    await boxes[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([['volunteer']])
    expect(boxes[2].attributes('disabled')).toBeDefined()
  })

  it('keeps its own values without v-model, from default-value', async () => {
    const wrapper = mount(PrCheckboxGroup, { props: { options, defaultValue: ['volunteer'], name: 'roles[]' } })
    const boxes = wrapper.findAll('button[role="checkbox"]')

    expect(boxes[0].attributes('aria-checked')).toBe('true')
    await boxes[1].trigger('click')
    expect(boxes[1].attributes('aria-checked')).toBe('true')
    expect(boxes[0].attributes('aria-checked')).toBe('true')
  })
})
