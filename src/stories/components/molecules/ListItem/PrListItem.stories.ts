import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { PrBadge } from '../../../../components/atoms/Badge'
import { PrButton } from '../../../../components/atoms/Button'
import { PrListItem } from '../../../../components/molecules/ListItem'
import '../../../stories.css'

const meta = {
  title: 'Data Display/ListItem',
  component: PrListItem,
  tags: ['autodocs'],
  args: {
    title: 'Dossier Alpha',
    description: 'Mis a jour aujourd hui',
    active: false,
  },
} satisfies Meta<typeof PrListItem>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrBadge, PrButton, PrListItem },
    setup() {
      return { args }
    },
    template: `
      <PrListItem v-bind="args">
        <template #media><PrBadge variant="success">Actif</PrBadge></template>
        <template #actions><PrButton size="sm" variant="secondary">Ouvrir</PrButton></template>
      </PrListItem>
    `,
  }),
}

// The active item has a tinted background, not only another border.
export const Active: Story = {
  render: () => ({
    components: { PrListItem },
    template: `
      <div class="story-stack">
        <PrListItem title="Dossier Alpha" description="Ouvert à côté de la liste" active />
        <PrListItem title="Dossier Bêta" description="Mis à jour hier" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [active, other] = Array.from(canvasElement.querySelectorAll('.pr-list-item')).map(item => getComputedStyle(item))
    await expect(active.backgroundColor).not.toBe(other.backgroundColor)
    await expect(active.borderColor).not.toBe(other.borderColor)
  },
}
