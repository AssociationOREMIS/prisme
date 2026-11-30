// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { PrNavigationMenu } from '.'
import { providePrNavigationOrientation } from './context'

const items = [
  { label: 'Accueil', href: '/' },
  { label: 'Adhérer', href: '/adherer/' },
]

afterEach(() => window.history.replaceState(null, '', '/'))

describe('PrNavigationMenu', () => {
  it('marks the current page only, the home link not on a sub-page', () => {
    window.history.replaceState(null, '', '/adherer')
    const links = mount(PrNavigationMenu, { props: { items } }).findAll('a')
    expect(links.map(link => link.attributes('aria-current'))).toEqual([undefined, 'page'])
  })

  it('keeps an explicit `active`', () => {
    const links = mount(PrNavigationMenu, { props: { items: [{ ...items[0], active: false }, { ...items[1], active: true }] } }).findAll('a')
    expect(links[1].attributes('aria-current')).toBe('page')
  })

  it('lays links out vertically when asked, or inside a mobile menu', () => {
    const vertical = mount(PrNavigationMenu, { props: { items, orientation: 'vertical' } })
    expect(vertical.classes()).toContain('pr-navigation-menu--vertical')

    const Host = defineComponent({
      setup() {
        providePrNavigationOrientation('vertical')
        return () => h(PrNavigationMenu, { items })
      },
    })
    expect(mount(Host).find('nav').classes()).toContain('pr-navigation-menu--vertical')
    expect(mount(PrNavigationMenu, { props: { items } }).classes()).toContain('pr-navigation-menu--horizontal')
  })

  it('opens the links of a group from a button on a wide screen, marked when one is current', async () => {
    window.history.replaceState(null, '', '/qui-sommes-nous/equipe/')
    const groups = [
      { label: 'Accueil', href: '/' },
      { label: 'Qui sommes-nous ?', children: [{ label: 'L’équipe', href: '/qui-sommes-nous/equipe/' }, { label: 'Nos valeurs', href: '/valeurs/' }] },
    ]
    const wrapper = mount(PrNavigationMenu, { props: { items: groups }, attachTo: document.body })
    const trigger = wrapper.find('button.pr-navigation-menu__trigger')
    expect(trigger.text()).toBe('Qui sommes-nous ?')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('data-current')).toBe('true')
    expect(wrapper.findAll('a')).toHaveLength(1)
    wrapper.unmount()
  })

  it('shows a group as a titled list of links when vertical', () => {
    window.history.replaceState(null, '', '/valeurs/')
    const wrapper = mount(PrNavigationMenu, {
      props: {
        orientation: 'vertical',
        items: [{ label: 'Qui sommes-nous ?', children: [{ label: 'L’équipe', href: '/equipe/' }, { label: 'Nos valeurs', href: '/valeurs/' }] }],
      },
    })
    const group = wrapper.find('[role="group"]')
    const title = group.find('.pr-navigation-menu__group-title')
    expect(group.attributes('aria-labelledby')).toBe(title.attributes('id'))
    expect(title.text()).toBe('Qui sommes-nous ?')
    expect(group.findAll('a').map(link => link.attributes('aria-current'))).toEqual([undefined, 'page'])
  })
})
