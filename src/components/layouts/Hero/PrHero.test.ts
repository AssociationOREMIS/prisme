// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PrHero } from '.'

describe('PrHero', () => {
  it('renders the title as h1, the description and a hidden pattern', () => {
    const wrapper = mount(PrHero, {
      props: { title: 'OREMIS DevOps', description: 'Les notes de l\'équipe.' },
      slots: { actions: '<a href="/notes">Lire</a>' },
    })
    expect(wrapper.find('h1').text()).toBe('OREMIS DevOps')
    expect(wrapper.find('.pr-hero__description').text()).toBe('Les notes de l\'équipe.')
    expect(wrapper.find('.pr-hero__actions a').exists()).toBe(true)
    const pattern = wrapper.find('.pr-hero__pattern')
    expect(pattern.attributes('aria-hidden')).toBe('true')
    expect(pattern.findAll('.pr-hero__square').length).toBeGreaterThan(0)
  })

  it('takes an h2 and drops the pattern', () => {
    const wrapper = mount(PrHero, { props: { title: 'Projets', headingLevel: 2, pattern: false } })
    expect(wrapper.find('h1').exists()).toBe(false)
    expect(wrapper.find('h2').text()).toBe('Projets')
    expect(wrapper.find('.pr-hero__pattern').exists()).toBe(false)
    expect(wrapper.find('.pr-hero__description').exists()).toBe(false)
  })

  it('spans the page on an image, under the navbar, without the pattern, centered', () => {
    const wrapper = mount(PrHero, {
      props: { title: 'Ensemble', background: '/bg.svg', underNavbar: true, align: 'center' },
      slots: { actions: '<a href="/adherer">Adhérer</a>' },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['pr-hero', 'pr-hero--image', 'pr-section--image', 'pr-section--under-navbar']))
    expect(wrapper.attributes('data-pr-theme')).toBe('dark')
    expect(wrapper.find('.pr-hero__pattern').exists()).toBe(false)
    expect(wrapper.find('h1').text()).toBe('Ensemble')
    expect(wrapper.find('.pr-hero__actions').classes()).toContain('pr:justify-center')
  })
  it('lines up with the page and shows the media beside the text, without the pattern', () => {
    const wrapper = mount(PrHero, {
      props: { title: 'Ensemble', background: '/bg.svg', width: 'wide' },
      slots: { media: '<img src="/logo.svg" alt="">' },
    })
    expect(wrapper.find('.pr-container').classes()).toContain('pr:max-w-[80rem]')
    expect(wrapper.find('.pr-hero__layout').classes()).toContain('pr:grid')
    expect(wrapper.find('.pr-hero__media img').exists()).toBe(true)
    expect(mount(PrHero, { props: { title: 'Ensemble' }, slots: { media: '<img src="/a.svg" alt="">' } }).find('.pr-hero__pattern').exists()).toBe(false)
  })

  it('keeps a narrow column on an image by default', () => {
    const wrapper = mount(PrHero, { props: { title: 'Ensemble', background: '/bg.svg' } })
    expect(wrapper.find('.pr-container').classes()).toContain('pr:max-w-[48rem]')
    expect(wrapper.find('.pr-hero__media').exists()).toBe(false)
  })
})
