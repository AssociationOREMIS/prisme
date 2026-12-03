import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { PrSkipLink } from '../../../../components/atoms/SkipLink'
import '../../../stories.css'

const meta = {
  title: 'Accessibility/SkipLink',
  component: PrSkipLink,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Le lien « Aller au contenu », premier arrêt du clavier sur chaque page (RGAA 12.7) : caché jusqu\'à ce qu\'il reçoive le focus. `PrAppShell` le place lui-même ; une page sans `PrAppShell` (un site public) le met en tête, avant l\'en-tête, et donne `tabindex="-1"` à son `<main>`.',
      },
    },
  },
} satisfies Meta<typeof PrSkipLink>

export default meta
type Story = StoryObj<typeof meta>

// noinspection JSUnusedGlobalSymbols
export const Default: Story = {
  render: () => ({
    components: { PrSkipLink },
    template: `
      <div>
        <PrSkipLink target="contenu" />
        <nav aria-label="Menu principal"><a href="#">Accueil</a></nav>
        <main id="contenu" tabindex="-1"><p style="margin: 0;">Le contenu de la page.</p></main>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    const link = canvas.getByRole('link', { name: 'Aller au contenu' })
    await expect(link).toHaveFocus()

    await userEvent.click(link)
    await expect(canvas.getByRole('main')).toHaveFocus()
  },
}
