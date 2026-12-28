// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ChevronRight } from '@lucide/vue'
import { defineComponent } from 'vue'
import { PrButton } from '.'
import { PrTooltip } from '../../molecules/Tooltip'

const FakeRouterLink = defineComponent({
  props: { to: { type: [String, Object], required: true }, custom: Boolean },
  setup(props, { slots }) {
    return () => slots.default?.({ href: `/#${String(props.to)}`, navigate: () => {}, isActive: false, isExactActive: false })
  },
})

beforeAll(() => {
  // Missing from jsdom.
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

describe('PrButton', () => {
  it('is a router link with `to`, a plain link without a router', () => {
    const routed = mount(PrButton, { props: { to: '/adherer' }, slots: { default: 'Adhérer' }, global: { components: { RouterLink: FakeRouterLink } } })
    expect(routed.find('a').attributes('href')).toBe('/#/adherer')
    expect(routed.find('a').classes()).toContain('pr-button')
    expect(mount(PrButton, { props: { to: '/adherer' }, slots: { default: 'Adhérer' } }).find('a').attributes('href')).toBe('/adherer')
  })

  it('drops the address of a disabled link', () => {
    const link = mount(PrButton, { props: { href: '/adherer', disabled: true }, slots: { default: 'Adhérer' } }).find('a')
    expect(link.attributes('href')).toBeUndefined()
    expect(link.attributes('aria-disabled')).toBe('true')
    expect(link.attributes('role')).toBe('link')
  })

  it('draws the call to action, with a halo on demand', () => {
    const cta = mount(PrButton, { props: { variant: 'cta', size: 'lg', pulse: true, href: '/adherer' }, slots: { default: 'Adhérer à OREMIS' } }).find('a')
    expect(cta.classes()).toEqual(expect.arrayContaining(['pr-button--cta', 'pr-button--pulse', 'pr:uppercase']))
    expect(mount(PrButton, { props: { variant: 'cta' }, slots: { default: 'A' } }).classes()).not.toContain('pr-button--pulse')
  })

  it('is round with `shape="round"`, a circle when it shows an icon only', () => {
    const arrow = mount(PrButton, { props: { icon: ChevronRight, label: 'Suivant', shape: 'round' } }).find('button')
    expect(arrow.classes()).toEqual(expect.arrayContaining(['pr:rounded-[var(--pr-radius-full)]', 'pr:size-[2.375rem]']))
    expect(arrow.classes()).not.toContain('pr:rounded-[var(--pr-radius-md)]')
    expect(mount(PrButton, { slots: { default: 'Envoyer' } }).find('button').classes()).toContain('pr:rounded-[var(--pr-radius-md)]')
  })

  it('mounts the tooltip of an icon-only button at the first hover or focus only', async () => {
    const wrapper = mount(PrButton, { props: { icon: ChevronRight, label: 'Suivant' }, attachTo: document.body })
    const button = wrapper.find('button')
    expect(wrapper.findComponent(PrTooltip).exists()).toBe(false)
    expect(button.attributes('aria-label')).toBe('Suivant')

    button.element.focus()
    await flushPromises()
    expect(document.querySelector('.pr-tooltip')?.textContent).toContain('Suivant')
    // The same element: a new one would have lost the focus.
    expect(document.activeElement).toBe(button.element)
    expect(button.attributes('aria-describedby')).toBeTruthy()
    wrapper.unmount()
  })

  it('opens no tooltip for a focus that has already moved on', async () => {
    const wrapper = mount(PrButton, { props: { icon: ChevronRight, label: 'Suivant' }, attachTo: document.body })
    wrapper.find('button').element.focus()
    wrapper.find('button').element.blur()
    await flushPromises()
    expect(document.querySelector('.pr-tooltip')).toBeNull()
    wrapper.unmount()
  })

  it('shows `loading-label` in place of the label while loading, and nothing else changes without it', async () => {
    const wrapper = mount(PrButton, { props: { loadingLabel: 'Connexion…' }, slots: { default: 'Se connecter' } })
    expect(wrapper.text()).toBe('Se connecter')
    await wrapper.setProps({ loading: true })
    expect(wrapper.find('.pr-button__content').text()).toContain('Connexion…')
    expect(wrapper.text()).not.toContain('Se connecter')
    expect(wrapper.find('.pr-button__loader').exists()).toBe(false)
    await wrapper.setProps({ loadingLabel: undefined })
    expect(wrapper.find('.pr-button__content').text()).toBe('Se connecter')
    expect(wrapper.find('.pr-button__content').classes()).toContain('pr:opacity-0')
  })

  it('leaves its position to the app: no position utility, `relative` comes from layout.css', () => {
    const button = mount(PrButton, { props: { icon: ChevronRight, label: 'Suivant' }, attrs: { class: 'carousel-arrow' } }).find('button')
    expect(button.classes()).toContain('carousel-arrow')
    expect(button.classes().some(name => /^pr:(relative|absolute|static|sticky|fixed)$/.test(name))).toBe(false)
  })
})
