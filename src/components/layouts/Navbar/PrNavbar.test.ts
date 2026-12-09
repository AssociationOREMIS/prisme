// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrNavbar } from '.'

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PrNavbar', () => {
  it('shows the logo alone with an empty title, named by the brand', () => {
    const wrapper = mount(PrNavbar, { props: { variant: 'floating', title: '', brandLabel: 'Association OREMIS', homeHref: '/' } })
    expect(wrapper.find('.pr-navbar__divider').exists()).toBe(false)
    expect(wrapper.find('.pr-navbar__title').exists()).toBe(false)
    expect(wrapper.find('.pr-navbar__logo').attributes('alt')).toBe('Association OREMIS')
    expect(wrapper.find('a').attributes('href')).toBe('/')
  })

  it('stops following the scroll on a short screen, floating or not (zoom, phone held sideways)', () => {
    for (const variant of ['floating', 'default'] as const) {
      const header = mount(PrNavbar, { props: { variant, title: 'Formation' } }).find('header')
      expect(header.classes()).toContain('pr:sticky')
      expect(header.classes()).toContain('pr:[@media(max-height:500px)]:relative')
    }
  })

  it('keeps the divider and the title by default', () => {
    const wrapper = mount(PrNavbar, { props: { title: 'Formation' } })
    expect(wrapper.find('.pr-navbar__divider').exists()).toBe(true)
    expect(wrapper.find('.pr-navbar__title').text()).toBe('Formation')
  })
})
