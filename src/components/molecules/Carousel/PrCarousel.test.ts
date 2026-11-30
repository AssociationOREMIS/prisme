// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PrCarousel } from '.'

const news = [
  { title: 'Rentrée 2026', href: '/rentree/', image: '/rentree.jpg', tag: 'Vie de l’association', date: '1 septembre 2026', datetime: '2026-09-01', description: 'Ce qui change.' },
  { title: 'Assemblée générale', href: '/ag/' },
]

describe('PrCarousel', () => {
  it('shows news as a list of cards, the title a link, the image decorative', () => {
    const wrapper = mount(PrCarousel, { props: { variant: 'cards', items: news, ariaLabel: 'Actualités' } })
    expect(wrapper.attributes('aria-label')).toBe('Actualités')
    const cards = wrapper.findAll('li.pr-carousel__card')
    expect(cards).toHaveLength(2)
    expect(cards[0].find('h3 a').attributes('href')).toBe('/rentree/')
    expect(cards[0].find('img').attributes('alt')).toBe('')
    expect(cards[0].find('time').attributes('datetime')).toBe('2026-09-01')
    expect(cards[0].text()).toContain('Vie de l’association')
    expect(cards[1].find('.pr-carousel__placeholder').attributes('aria-hidden')).toBe('true')
    // Every card holds a link: the scrolling list is reached through them, no extra tab stop.
    expect(wrapper.find('ul').attributes('tabindex')).toBeUndefined()
  })

  it('takes the heading level asked for', () => {
    const wrapper = mount(PrCarousel, { props: { variant: 'cards', items: news, headingLevel: 2 } })
    expect(wrapper.findAll('h2')).toHaveLength(2)
  })

  it('keeps one item at a time by default', () => {
    const wrapper = mount(PrCarousel, { props: { items: [{ title: 'Témoignage' }] } })
    expect(wrapper.find('.pr-carousel__item').text()).toBe('Témoignage')
    expect(wrapper.find('ul').exists()).toBe(false)
  })
})
