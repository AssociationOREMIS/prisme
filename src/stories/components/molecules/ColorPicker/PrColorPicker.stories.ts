import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrColorPicker } from '../../../../components/molecules/ColorPicker'
import '../../../stories.css'

const meta = {
  title: 'Forms/ColorPicker',
  component: PrColorPicker,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['text', 'background'] },
  },
  args: {
    label: 'Couleur du texte',
    mode: 'text',
    against: '#ffffff',
    allowNone: true,
    recentKey: null,
  },
} satisfies Meta<typeof PrColorPicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrColorPicker },
    setup() {
      const value = ref<string | null>('#2658a8')
      return { args, value }
    },
    template: '<div class="story-panel" style="max-width: 22rem"><PrColorPicker v-model="value" v-bind="args" /><output data-testid="value">{{ value }}</output></div>',
  }),
}

// A button's background under white text: the light shades are said hard to read.
export const Background: Story = {
  ...Default,
  args: { label: 'Fond du bouton', mode: 'background', against: '#ffffff' },
}

// The arrow keys move in the grid without choosing, Enter chooses; a hard-to-read color is said so.
export const Keyboard: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const lightest = canvas.getByRole('button', { name: 'Gris très clair, peu lisible' })
    lightest.focus()

    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}{ArrowDown}')
    await expect(canvas.getByRole('button', { name: 'Rouge foncé' })).toHaveFocus()
    await expect(canvas.getByTestId('value').textContent).toBe('#2658a8')

    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByTestId('value').textContent).toBe('#b91c1c'))
    await expect(canvas.getByRole('button', { name: 'Rouge foncé' })).toHaveAttribute('aria-pressed', 'true')

    const code = canvas.getByLabelText('Code couleur')
    await userEvent.clear(code)
    await userEvent.type(code, '#fde047{Enter}')
    await waitFor(() => expect(canvas.getByTestId('value').textContent).toBe('#fde047'))
    await expect(canvasElement.textContent).toContain('Peu lisible')
  },
}
