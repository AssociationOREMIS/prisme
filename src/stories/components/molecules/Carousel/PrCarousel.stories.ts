import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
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

