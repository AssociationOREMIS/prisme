import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrCarousel } from '../../../../components/molecules/Carousel'
import '../../../stories.css'

const meta = {
  title: 'Data Display/Carousel',
  component: PrCarousel,
  tags: ['autodocs'],
  args: {
    items: [
      { title: 'Etape 1', description: 'Preparation du dossier.' },
      { title: 'Etape 2', description: 'Verification des donnees.' },
      { title: 'Etape 3', description: 'Publication.' },
    ],
  },
} satisfies Meta<typeof PrCarousel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const carousel = canvas.getByRole('region', { name: 'Carrousel' })

    await expect(canvas.getByText('Etape 1')).toBeVisible()

    carousel.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByText('Etape 2')).toBeVisible()

    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByText('Etape 1')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Élément suivant' }))
    await expect(canvas.getByText('Etape 2')).toBeVisible()
  },
}

// The news of a public site: three cards on a wide screen, the buttons move one card.
export const Cards: Story = {
  args: {
    variant: 'cards',
    ariaLabel: 'Actualités',
    items: [
      { title: 'Rentrée 2026 : nos permanences reprennent', href: '#rentree', tag: 'Vie de l\'association', date: '1 septembre 2026', datetime: '2026-09-01', description: 'Les bénévoles vous accueillent à nouveau chaque mercredi.' },
      { title: 'Journée nationale contre le harcèlement', href: '#journee', tag: 'Événement', date: '6 novembre 2026', datetime: '2026-11-06' },
      { title: 'Assemblée générale', href: '#ag', tag: 'Gouvernance', date: '12 décembre 2026', datetime: '2026-12-12' },
      { title: 'Nouveau guide pour les familles', href: '#guide', tag: 'Ressources', date: '20 décembre 2026', datetime: '2026-12-20' },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('region', { name: 'Actualités' })).toBeVisible()
    await expect(canvas.getAllByRole('listitem')).toHaveLength(4)
    await expect(canvas.getByRole('link', { name: 'Assemblée générale' })).toHaveAttribute('href', '#ag')
  },
}

const testimonials = [
  { title: 'Camille', role: '17 ans', quote: 'OREMIS nous a aidés à reprendre confiance et à retrouver un cadre clair. Leur écoute a tout changé.' },
  { title: 'Marc', role: 'Parent', quote: 'Intervention rapide, conseils concrets, et suivi sérieux. On se sent vraiment accompagnés.' },
  { title: 'M. Lefèvre', role: 'Proviseur', quote: 'En tant que proviseur, j’ai apprécié la réactivité et la fiabilité de l’association.' },
  { title: 'Claire', role: 'CPE', quote: 'Leur accompagnement a été rassurant pour l’équipe éducative et pour les familles.' },
  { title: 'Imane', role: '16 ans', quote: 'Je me suis senti écouté et accompagné, sans pression. Ça m’a vraiment aidé.' },
]

/** How far the row has gone, from its transform. */
function trackOffset(canvasElement: HTMLElement): number {
  const track = canvasElement.querySelector<HTMLElement>('.pr-carousel__track')!
  return new DOMMatrix(getComputedStyle(track).transform).m41
}

// The testimonials of a public site: quote cards going by slowly on their own, a round arrow on each
// side. An arrow stops the row for good (WCAG 2.2.2), the pointer and the keyboard pause it, and it
// never moves on its own when the system asks for less motion.
export const Testimonials: Story = {
  args: { variant: 'testimonials', items: testimonials, ariaLabel: 'Témoignages', secondsPerCard: 4 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('region', { name: 'Témoignages' })).toBeVisible()
    await expect(canvas.getAllByRole('figure')).toHaveLength(testimonials.length)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = trackOffset(canvasElement)
    if (!reduced) {
      await waitFor(() => expect(trackOffset(canvasElement)).toBeLessThan(start - 10), { timeout: 3000 })
    }

    await userEvent.click(canvas.getByRole('button', { name: 'Élément suivant' }))
    await new Promise(resolve => setTimeout(resolve, 600))
    const stoppedAt = trackOffset(canvasElement)
    await userEvent.unhover(canvas.getByRole('button', { name: 'Élément suivant' }))
    await new Promise(resolve => setTimeout(resolve, 400))
    await expect(trackOffset(canvasElement)).toBe(stoppedAt)

    // Resumed from the button, the row still stops under a pointer that goes from there to a card.
    if (!reduced) {
      // One pointer for both steps: it never leaves the carousel in between.
      const pointer = userEvent.setup()
      await pointer.click(canvas.getByRole('button', { name: 'Reprendre' }))
      await waitFor(() => expect(trackOffset(canvasElement)).not.toBe(stoppedAt))
      await pointer.hover(canvas.getAllByRole('figure')[0])
      await new Promise(resolve => setTimeout(resolve, 100))
      const hoveredAt = trackOffset(canvasElement)
      await new Promise(resolve => setTimeout(resolve, 400))
      await expect(trackOffset(canvasElement)).toBe(hoveredAt)
    }
  },
}

// On a phone: the arrows are under the cards, a finger on a card stops the row, a swipe moves it.
export const TestimonialsOnPhone: Story = {
  args: { variant: 'testimonials', items: testimonials, ariaLabel: 'Témoignages', secondsPerCard: 4 },
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '844px' } } } } },
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const cards = canvasElement.querySelector<HTMLElement>('.pr-carousel__viewport')!
    const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
    const touch = (type: string, clientX: number) => cards.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, clientX, clientY: 60 }))

    await expect(canvas.getByRole('button', { name: 'Élément précédent' }).getBoundingClientRect().top).toBeGreaterThanOrEqual(cards.getBoundingClientRect().bottom)
    await expect(getComputedStyle(cards).touchAction).toBe('pan-y')

    // A tap: the row stops where it is.
    touch('pointerdown', 200)
    touch('pointerup', 200)
    await pause(100)
    const tapped = trackOffset(canvasElement)
    await pause(300)
    await expect(trackOffset(canvasElement)).toBe(tapped)

    // A swipe follows the finger, then the next card settles and is announced.
    touch('pointerdown', 300)
    touch('pointermove', 180)
    await pause(100)
    await expect(trackOffset(canvasElement)).toBeCloseTo(tapped - 120, 0)
    touch('pointerup', 180)
    const [first, second] = canvas.getAllByRole('listitem').map(card => card.offsetLeft)
    await waitFor(() => expect(trackOffset(canvasElement)).toBeCloseTo(first - second, 0))
    await expect(canvas.getByText('Élément 2 sur 5, Marc')).toBeInTheDocument()

    // A gesture the browser takes to scroll the page leaves the card in place.
    touch('pointerdown', 300)
    touch('pointermove', 270)
    touch('pointercancel', 270)
    await pause(100)
    await expect(trackOffset(canvasElement)).toBeCloseTo(first - second, 0)

    // It moves again on request, even with the pointer still on the button.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await userEvent.click(canvas.getByRole('button', { name: 'Reprendre' }))
      await waitFor(() => expect(trackOffset(canvasElement)).toBeLessThan(first - second - 10))
    }
  },
}

// Lower on the page, the row waits for the visitor instead of using the battery, then starts from its
// first card.
export const TestimonialsBelowTheScreen: Story = {
  args: { variant: 'testimonials', items: testimonials, ariaLabel: 'Témoignages', secondsPerCard: 4 },
  render: args => ({
    components: { PrCarousel },
    setup: () => ({ args }),
    template: '<div><p style="height: 200vh">Plus haut dans la page</p><PrCarousel v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
    await pause(500)
    await expect(trackOffset(canvasElement)).toBeCloseTo(0, 5)

    canvasElement.querySelector('.pr-carousel')!.scrollIntoView()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    await waitFor(() => expect(trackOffset(canvasElement)).toBeLessThan(-2))
    window.scrollTo(0, 0)
    await pause(200)
    const leftAt = trackOffset(canvasElement)
    await pause(500)
    await expect(trackOffset(canvasElement)).toBe(leftAt)
  },
}
