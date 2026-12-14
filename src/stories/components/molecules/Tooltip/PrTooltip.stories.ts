import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import { PrTooltip } from '../../../../components/molecules/Tooltip'
import '../../../stories.css'

const meta = {
  title: 'Overlays/Tooltip',
  component: PrTooltip,
  tags: ['autodocs'],
  argTypes: {
    side: {
      control: 'select',
      options: ['top', 'right', 'bottom', 'left'],
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end'],
    },
  },
  args: {
    content: 'Ajouter un element',
    side: 'top',
    align: 'center',
    delayDuration: 250,
    disabled: false,
  },
} satisfies Meta<typeof PrTooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrTooltip },
    setup() {
      return { args }
    },
    template: `
      <div class="story-panel">
        <PrTooltip v-bind="args">
          <PrButton variant="secondary">Survoler</PrButton>
        </PrTooltip>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Survoler' })
    // Reka's role="tooltip" node is visually hidden: the visible bubble is .pr-tooltip.
    const bubble = () => document.querySelector('.pr-tooltip')

    // Keyboard: reaching the trigger with Tab shows the tooltip and links it as a description.
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await waitFor(() => expect(bubble()).toHaveTextContent('Ajouter un element'))
    await expect(trigger).toHaveAccessibleDescription('Ajouter un element')

    // Escape hides it without moving the focus away from the trigger.
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(bubble()).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()

    // Leaving the trigger with Tab must not bring it back.
    await userEvent.tab()
    await expect(trigger).not.toHaveFocus()
    await expect(bubble()).not.toBeInTheDocument()

    // Mouse: it opens after the delay and closes when the pointer leaves.
    await userEvent.hover(trigger)
    await waitFor(() => expect(bubble()).toHaveTextContent('Ajouter un element'), { timeout: 2000 })
    // Reka keeps the tooltip open in a grace area towards the bubble: move the pointer away for real.
    await userEvent.unhover(trigger)
    await userEvent.hover(canvasElement)
    await waitFor(() => expect(bubble()).not.toBeInTheDocument(), { timeout: 2000 })
  },
}

export const CustomContent: Story = {
  render: () => ({
    components: { PrButton, PrTooltip },
    template: `
      <div class="story-panel">
        <PrTooltip side="right">
          <PrButton>Publier</PrButton>
          <template #content>
            Publication disponible apres validation.
          </template>
        </PrTooltip>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Publier' })
    const bubble = () => document.querySelector('.pr-tooltip')

    // The #content slot replaces the text prop, on the requested side.
    await userEvent.hover(trigger)
    await waitFor(() => expect(bubble()).toHaveTextContent('Publication disponible apres validation.'), { timeout: 2000 })
    await waitFor(() => expect(bubble()).toHaveAttribute('data-side', 'right'))

    // Reka keeps the tooltip open in a grace area towards the bubble: move the pointer away for real.
    await userEvent.unhover(trigger)
    await userEvent.hover(canvasElement)
    await waitFor(() => expect(bubble()).not.toBeInTheDocument(), { timeout: 2000 })
  },
}
