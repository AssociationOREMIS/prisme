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
      expect(header.classes()).toContain('pr:[@media(max-height:31.25em)]:relative')
      expect(header.classes()).toContain('pr:[@media(max-height:31.25em)]:top-auto!')
    }
  })

  it('sizes its breakpoints in em, so that a larger text gets the menu sooner', () => {
    const slots = { nav: '<a href="/a">A</a>', actions: '<a href="/b">B</a>', user: '<button>Theme</button>' }
    for (const variant of ['floating', 'default'] as const) {
      const html = mount(PrNavbar, { props: { variant, title: 'Formation' }, slots }).html()
      expect(html).toContain('max-[48.75em]')
      expect(html).not.toMatch(/(min|max)-\[\d+px\]/)
    }
  })

  it('keeps the divider and the title by default', () => {
    const wrapper = mount(PrNavbar, { props: { title: 'Formation' } })
    expect(wrapper.find('.pr-navbar__divider').exists()).toBe(true)
    expect(wrapper.find('.pr-navbar__title').text()).toBe('Formation')
  })

  describe('layout', () => {
    const zoneOrder = (wrapper: ReturnType<typeof mount>) =>
      wrapper.findAll('.pr-navbar__inner > div:not(.pr-navbar__menu)').map((zone) => zone.classes().find((name) => /^pr-navbar__(brand|nav|actions|user|zone)$/.test(name)))

    const slots = {
      nav: '<a href="/a">A</a>',
      actions: '<a href="/signaler">Signaler</a>',
      user: '<button>Theme</button>',
    }

    it('keeps the brand, the navigation, the actions pushed to the end and the user zone by default', () => {
      for (const variant of ['floating', 'default'] as const) {
        const wrapper = mount(PrNavbar, { props: { variant }, slots })
        expect(zoneOrder(wrapper)).toEqual(['pr-navbar__brand', 'pr-navbar__nav', 'pr-navbar__actions', 'pr-navbar__user'])
        expect(wrapper.find('.pr-navbar__actions').classes()).toContain('pr:ms-auto')
        expect(wrapper.find('.pr-navbar__user').classes()).not.toContain('pr:ms-auto')
      }
    })

    it('puts the actions right after the navigation and pushes the user zone to the end', () => {
      const wrapper = mount(PrNavbar, { props: { variant: 'floating', layout: ['brand', 'nav', 'actions', 'spacer', 'user'] }, slots })
      expect(zoneOrder(wrapper)).toEqual(['pr-navbar__brand', 'pr-navbar__nav', 'pr-navbar__actions', 'pr-navbar__user'])
      expect(wrapper.find('.pr-navbar__actions').classes()).not.toContain('pr:ms-auto')
      expect(wrapper.find('.pr-navbar__user').classes()).toContain('pr:ms-auto')
    })

    it('draws a slot of the app at its place, and leaves out a zone not in the layout', () => {
      const wrapper = mount(PrNavbar, {
        props: { layout: ['user', 'spacer', 'report', 'brand'] },
        slots: { ...slots, report: '<a href="/report">Faire un signalement</a>' },
      })
      expect(zoneOrder(wrapper)).toEqual(['pr-navbar__user', 'pr-navbar__zone', 'pr-navbar__brand'])
      expect(wrapper.find('.pr-navbar__zone--report').classes()).toContain('pr:ms-auto')
      expect(wrapper.find('.pr-navbar__zone--report a').text()).toBe('Faire un signalement')
      expect(wrapper.find('.pr-navbar__nav').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Signaler')
    })

    it('carries the push of a spacer over an empty zone', () => {
      const wrapper = mount(PrNavbar, { props: { title: 'Formation' }, slots: { user: '<button>Theme</button>' } })
      expect(wrapper.find('.pr-navbar__user').classes()).toContain('pr:ms-auto')
    })
  })
})
