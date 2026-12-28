import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import { PrBadge } from '../../../../components/atoms/Badge'
import '../../../stories.css'

const meta = {
  title: 'Data Display/Badge',
  component: PrBadge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'primary', 'success', 'warning', 'danger', 'info', 'purple'],
    },
    shape: {
      control: 'select',
      options: ['pill', 'tag'],
    },
  },
  args: {
    variant: 'neutral',
  },
} satisfies Meta<typeof PrBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrBadge },
    setup() {
      return { args }
    },
    template: '<PrBadge v-bind="args">Statut</PrBadge>',
  }),
}

export const Variants: Story = {
  render: () => ({
    components: { PrBadge },
    template: `
      <div class="story-stack">
        <PrBadge>Neutral</PrBadge>
        <PrBadge variant="primary">Primary</PrBadge>
        <PrBadge variant="success">Success</PrBadge>
        <PrBadge variant="warning">Warning</PrBadge>
        <PrBadge variant="danger">Danger</PrBadge>
        <PrBadge variant="info">Info</PrBadge>
        <PrBadge variant="purple">Purple</PrBadge>
      </div>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrBadge },
    setup() {
      return { args }
    },
    template: '<PrBadge v-bind="args">Badge</PrBadge>',
  }),
}

// Compact labels with small corners and no border: the tags of an article or of a feed entry.
export const Tags: Story = {
  render: () => ({
    components: { PrBadge },
    template: `
      <div class="story-stack">
        <PrBadge shape="tag">Infra</PrBadge>
        <PrBadge shape="tag" variant="primary">Article</PrBadge>
        <PrBadge shape="tag" variant="success">Web</PrBadge>
        <PrBadge shape="tag" variant="warning">API</PrBadge>
        <PrBadge shape="tag" variant="danger">Changement important</PrBadge>
        <PrBadge shape="tag" variant="info">Accessibilité</PrBadge>
        <PrBadge shape="tag" variant="purple">Étude de cas</PrBadge>
      </div>
    `,
  }),
}

// `purple` is a category, not a state: a new type of content told apart from the others, in both
// themes (text at 4.5:1 at least on its tint and on the surface, checked by contrast.test.ts).
export const Category: Story = {
  render: () => ({
    components: { PrBadge },
    template: `
      <div class="story-stack">
        <PrBadge variant="info">QCM</PrBadge>
        <PrBadge variant="primary">Examen pratique</PrBadge>
        <PrBadge variant="purple">Étude de cas</PrBadge>
        <PrBadge shape="tag" variant="purple">Étude de cas</PrBadge>
      </div>
    `,
  }),
}

// A long text wraps instead of widening the page. Where it fits, the badge stays on one line, even
// when its neighbour or its column is short of room.
export const LongText: Story = {
  render: () => ({
    components: { PrBadge },
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; width: 300px;" data-testid="column">
        <div><PrBadge data-testid="long" variant="warning">Le chrono continue si vous rechargez ou fermez la page</PrBadge></div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;"><PrBadge>Étude de cas</PrBadge><PrBadge data-testid="long-flex">Le chrono continue si vous rechargez ou fermez la page</PrBadge></div>
        <div style="display: flex; align-items: center; gap: 0.5rem;"><span>Accompagner une élève après des moqueries répétées</span><PrBadge data-testid="flex">En attente de validation</PrBadge></div>
        <div style="display: flex; align-items: center; gap: 0.5rem;"><span>Accompagner une élève après des moqueries répétées</span><div><PrBadge data-testid="nested">En attente de validation</PrBadge></div></div>
        <table><tbody><tr><td>Accompagner une élève après des moqueries répétées</td><td><PrBadge data-testid="cell">En attente de validation</PrBadge></td></tr></tbody></table>
        <div><PrBadge data-testid="short">Actif</PrBadge></div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = (id: string) => canvas.getByTestId(id).getBoundingClientRect()
    const oneLine = box('short').height
    for (const id of ['long', 'long-flex']) {
      await expect(box(id).right).toBeLessThanOrEqual(box('column').right)
      await expect(box(id).height).toBeGreaterThan(oneLine)
    }
    for (const id of ['flex', 'nested', 'cell']) await expect(box(id).height).toBe(oneLine)
  },
}
