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

  it('shows testimonials as quote cards, the copy that closes the loop hidden from screen readers', () => {
    const testimonials = [
      { title: 'Camille', role: '17 ans', quote: 'Leur écoute a tout changé.' },
      { title: 'M. Lefèvre', role: 'Proviseur', description: 'Réactifs et fiables.' },
    ]
    const wrapper = mount(PrCarousel, { props: { variant: 'testimonials', items: testimonials, ariaLabel: 'Témoignages' } })
    expect(wrapper.attributes('aria-label')).toBe('Témoignages')
    const [list, copy] = wrapper.findAll('ul')
    expect(list.attributes('aria-hidden')).toBeUndefined()
    expect(copy.attributes('aria-hidden')).toBe('true')
    expect(copy.attributes('inert')).toBeDefined()
    const cards = list.findAll('figure')
    expect(cards).toHaveLength(2)
    expect(cards[0].find('blockquote').text()).toBe('Leur écoute a tout changé.')
    expect(cards[0].find('figcaption').text()).toContain('Camille')
    expect(cards[0].find('figcaption').text()).toContain('17 ans')
    // The quote falls back on `description`; the initial is the last word's.
    expect(cards[1].find('blockquote').text()).toBe('Réactifs et fiables.')
    expect(cards[1].find('[aria-hidden="true"]').text()).toBe('L')
    expect(wrapper.findAll('button').map(button => button.attributes('aria-label'))).toEqual(['Élément précédent', undefined, 'Élément suivant'])
  })

  it('has a button that pauses the testimonials and resumes them, only when they move on their own', async () => {
    const items = [{ title: 'Camille', quote: 'Merci.' }, { title: 'Marc', quote: 'Bravo.' }]
    const wrapper = mount(PrCarousel, { props: { variant: 'testimonials', items } })
    const button = wrapper.find('button.pr-carousel__pause')
    expect(button.text()).toBe('Mettre en pause')
    await button.trigger('click')
    expect(button.text()).toBe('Reprendre')
    await button.trigger('click')
    expect(button.text()).toBe('Mettre en pause')

    await wrapper.setProps({ autoplay: false })
    expect(wrapper.find('.pr-carousel__pause').exists()).toBe(false)
  })
})
