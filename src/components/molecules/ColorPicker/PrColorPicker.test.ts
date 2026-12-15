// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import PrColorPicker from './PrColorPicker.vue'

enableAutoUnmount(afterEach)

beforeEach(() => {
  localStorage.clear()
})

function swatch(wrapper: ReturnType<typeof mount>, color: string) {
  return wrapper.find(`.pr-color-picker__swatch[data-color="${color}"]`)
}

describe('PrColorPicker', () => {
  it('offers the brand, black and white, and the palette of 11 hues in 5 shades', () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur du texte' } })

    expect(wrapper.attributes('aria-label')).toBe('Couleur du texte')
    expect(swatch(wrapper, '#093272').attributes('aria-label')).toBe('Marine')
    expect(swatch(wrapper, '#b91c1c').attributes('aria-label')).toBe('Rouge foncé')
    expect(wrapper.findAll('.pr-color-picker__swatch')).toHaveLength(9 + 55)
  })

  it('says which swatches are hard to read against the other color', () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur du texte' } })

    expect(swatch(wrapper, '#fef9c3').attributes('aria-label')).toBe('Jaune très clair, peu lisible')
    expect(swatch(wrapper, '#7f1d1d').attributes('aria-label')).toBe('Rouge très foncé')
  })

  it('emits the color picked, remembers it among the recent ones, and marks it pressed', async () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur', 'onUpdate:modelValue': (value: string | null) => wrapper.setProps({ modelValue: value }) } })

    await swatch(wrapper, '#2658a8').trigger('click')

    expect(wrapper.emitted('pick')).toEqual([['#2658a8']])
    expect(swatch(wrapper, '#2658a8').attributes('aria-pressed')).toBe('true')
    expect(JSON.parse(localStorage.getItem('pr-color-picker-recent') ?? '[]')).toEqual(['#2658a8'])
    expect(wrapper.text()).toContain('Récentes')
    expect(wrapper.text()).toContain('Lisible : contraste de 6,9 pour 1.')
  })

  it('warns when the color picked is hard to read', () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur', modelValue: '#fde047' } })

    expect(wrapper.text()).toContain('Peu lisible : contraste de 1,3 pour 1, il en faut au moins 4,5 pour 1.')
    expect(wrapper.find('.pr-color-picker__contrast').text()).toBe('Peu lisible (contraste 1,3:1, au moins 4,5:1)')
  })

  it('measures a background against its text', () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Fond', mode: 'background', against: '#ffffff', modelValue: '#093272' } })

    expect(wrapper.find('.pr-color-picker__sample-box').attributes('style')).toContain('background-color: rgb(9, 50, 114)')
    expect(swatch(wrapper, '#093272').attributes('aria-label')).toBe('Marine')
    expect(swatch(wrapper, '#e4ecf8').attributes('aria-label')).toBe('Ciel, peu lisible')
  })

  it('applies a custom code, with or without #, and refuses what is not one', async () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur' } })
    const input = wrapper.find('.pr-color-picker__custom input[type="text"], .pr-color-picker__custom input:not([type="color"])')

    await input.setValue('nope')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('pick')).toBeUndefined()
    expect(wrapper.text()).toContain('Écrivez # suivi de 6 chiffres')

    await input.setValue('E6007E')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('pick')).toEqual([['#e6007e']])
  })

  it('removes the color', async () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur', modelValue: '#2658a8', noneLabel: 'Retirer la couleur' } })

    await wrapper.findAll('button').find(button => button.text() === 'Retirer la couleur')!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
  })

  it('moves in two dimensions with the arrow keys, without choosing', async () => {
    const wrapper = mount(PrColorPicker, { props: { label: 'Couleur' }, attachTo: document.body })
    const first = swatch(wrapper, '#f3f4f6')

    ;(first.element as HTMLElement).focus()
    await first.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(swatch(wrapper, '#d1d5db').element)
    await swatch(wrapper, '#d1d5db').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(swatch(wrapper, '#fca5a5').element)
    expect(swatch(wrapper, '#fca5a5').attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('pick')).toBeUndefined()
  })
})
