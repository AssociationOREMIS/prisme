import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrBadge } from '../../../../components/atoms/Badge'
import { PrButton } from '../../../../components/atoms/Button'
import { PrHoverCard } from '../../../../components/molecules/HoverCard'
import '../../../stories.css'

const meta = {
  title: 'Overlays/HoverCard',
  component: PrHoverCard,
  tags: ['autodocs'],
  args: {
    side: 'top',
    align: 'center',
  },
} satisfies Meta<typeof PrHoverCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrBadge, PrButton, PrHoverCard },
    setup() {
      return { args }
    },
    template: `
      <div class="story-panel">
        <PrHoverCard v-bind="args">
          <template #trigger>
            <PrButton variant="ghost">Survoler le dossier</PrButton>
          </template>
          <div class="story-stack">
            <PrBadge variant="success">Actif</PrBadge>
            <strong>Dossier operationnel</strong>
            <span class="story-muted">Derniere mise a jour il y a 12 minutes.</span>
          </div>
        </PrHoverCard>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Survoler le dossier' })
    const card = () => document.querySelector('.pr-hover-card')

    // Keyboard: focusing the trigger opens the card too, so it is not mouse only.
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await waitFor(() => expect(card()).toHaveTextContent('Dossier operationnel'))
    await expect(trigger).toHaveAttribute('data-state', 'open')

    // Escape dismisses it and the focus stays on the trigger.
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(card()).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute('data-state', 'closed')
    await userEvent.tab()

    // Mouse: it opens after the delay, with its content readable in the portal.
    await userEvent.hover(trigger)
    await waitFor(() => expect(card()).toBeInTheDocument())
    await expect(within(document.body).getByText('Derniere mise a jour il y a 12 minutes.')).toBeVisible()

    // Pointing at the card keeps it open, so its content can be reached.
    // Straight from the trigger to the card (hover moves the pointer, leaving the trigger): a separate
    // unhover first could let the close delay run out on a loaded machine before the card is reached.
    await userEvent.hover(card()!)
    // Wait past the 150 ms close delay: the card must still be there.
    await new Promise(resolve => setTimeout(resolve, 400))
    await expect(card()).toBeInTheDocument()

    await userEvent.unhover(card()!)
    await userEvent.hover(canvasElement)
    await waitFor(() => expect(card()).not.toBeInTheDocument())
  },
}

// A content taller than the room left: the card stops at the edge of the screen and scrolls, its arrow still in view.
export const LongContentOnPhone: Story = {
  parameters: {
    viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '500px' } } } },
    // The card opens on the focus of its trigger and closes when it leaves: the scroll area cannot take it.
    a11y: { config: { rules: [{ id: 'scrollable-region-focusable', enabled: false }] } },
  },
  globals: { viewport: { value: 'phone' } },
  render: () => ({
    components: { PrButton, PrHoverCard },
    template: `
      <PrHoverCard side="bottom">
        <template #trigger><PrButton variant="ghost">Survoler le dossier</PrButton></template>
        <p v-for="n in 30" :key="n">Etape {{ n }}</p>
      </PrHoverCard>
    `,
  }),
  play: async ({ canvasElement }) => {
    within(canvasElement).getByRole('button', { name: 'Survoler le dossier' }).focus()
    const card = await waitFor(() => {
      const element = document.querySelector('.pr-hover-card')
      expect(element).not.toBeNull()
      return element!
    })
    await waitFor(() => {
      expect(card.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
      expect(card.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
    })
    const last = within(card as HTMLElement).getByText('Etape 30')
    last.scrollIntoView()
    await expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(card.getBoundingClientRect().bottom)
    await expect(getComputedStyle(card).overflowY).toBe('visible')
  },
}
