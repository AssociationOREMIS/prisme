import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Bold, Italic } from '@lucide/vue'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrToggle } from '../../../../components/atoms/Toggle'
import '../../../stories.css'

const meta = {
  title: 'Actions/Toggle',
  component: PrToggle,
  tags: ['autodocs'],
  args: {
    size: 'md',
    variant: 'default',
    disabled: false,
    ariaLabel: 'Activer',
  },
} satisfies Meta<typeof PrToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { Bold, PrToggle },
    setup() {
      const pressed = ref(false)
      return { args, pressed }
    },
    template: `
      <div class="story-stack">
        <PrToggle v-model="pressed" v-bind="args"><Bold :size="16" /></PrToggle>
        <output data-testid="value">{{ pressed ? 'activé' : 'désactivé' }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: 'Activer' })
    const value = canvas.getByTestId('value')
    const expectPressed = async (pressed: boolean) => {
      await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', String(pressed)))
      await expect(toggle).toHaveAttribute('data-state', pressed ? 'on' : 'off')
      await expect(value).toHaveTextContent(pressed ? 'activé' : 'désactivé')
    }

    await expectPressed(false)
    await userEvent.tab()
    await expect(toggle).toHaveFocus()

    // A native button: Space and Enter both flip it, the focus stays on it.
    await userEvent.keyboard(' ')
    await expectPressed(true)
    await userEvent.keyboard('{Enter}')
    await expectPressed(false)
    await expect(toggle).toHaveFocus()

    await userEvent.click(toggle)
    await expectPressed(true)
    await userEvent.click(toggle)
    await expectPressed(false)
  },
}

export const States: Story = {
  render: () => ({
    components: { Bold, Italic, PrToggle },
    template: `
      <div class="story-stack">
        <PrToggle aria-label="Gras"><Bold :size="16" /></PrToggle>
        <PrToggle default-pressed aria-label="Italique"><Italic :size="16" /></PrToggle>
        <PrToggle disabled aria-label="Desactive"><Bold :size="16" /></PrToggle>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bold = canvas.getByRole('button', { name: 'Gras' })
    const italic = canvas.getByRole('button', { name: 'Italique' })
    const disabled = canvas.getByRole('button', { name: 'Desactive' })

    await expect(bold).toHaveAttribute('aria-pressed', 'false')
    // Without a v-model, default-pressed starts it on, and it still flips.
    await expect(italic).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(italic)
    await waitFor(() => expect(italic).toHaveAttribute('aria-pressed', 'false'))

    // A disabled toggle is skipped by Tab and does not react to a click.
    await expect(disabled).toBeDisabled()
    await userEvent.click(document.body)
    await userEvent.tab()
    await expect(bold).toHaveFocus()
    await userEvent.tab()
    await expect(italic).toHaveFocus()
    await userEvent.tab()
    await expect(disabled).not.toHaveFocus()
    await userEvent.click(disabled, { pointerEventsCheck: 0 })
    await expect(disabled).toHaveAttribute('aria-pressed', 'false')
  },
}
