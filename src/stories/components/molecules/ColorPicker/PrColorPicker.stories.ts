import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrColorPicker } from '../../../../components/molecules/ColorPicker'
import { withMediaRules } from '../../../withMediaRules'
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

// A 320 px phone leaves 272 px: the swatches shrink together, 11 a row so the arrow keys still follow
// the hues, and stay 24 px apart (WCAG 2.5.8). With room, they keep their 24 px, also in a popover
// that takes the width of its content.
export const Narrow: Story = {
  render: args => ({
    components: { PrColorPicker },
    setup: () => ({ args }),
    template: `
      <div data-testid="phone" style="width: 272px;"><PrColorPicker v-bind="args" /></div>
      <div data-testid="popover" style="width: fit-content; margin-top: 2rem;"><PrColorPicker v-bind="args" label="Couleur du fond" /></div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // The palette, after the 9 swatches of the brand.
    const boxes = (id: string) => Array.from(canvas.getByTestId(id).querySelectorAll('.pr-color-picker__swatch')).slice(9).map(swatch => swatch.getBoundingClientRect())
    const phone = boxes('phone')
    await expect(phone).toHaveLength(55)
    await expect(phone[10]!.right).toBeLessThanOrEqual(canvas.getByTestId('phone').getBoundingClientRect().right)
    await expect(phone[10]!.top).toBe(phone[0]!.top)
    await expect(phone[11]!.left).toBe(phone[0]!.left)
    await expect(phone[1]!.left - phone[0]!.left).toBeGreaterThanOrEqual(24)
    await expect(phone[11]!.top - phone[0]!.top).toBeGreaterThanOrEqual(24)

    for (const box of boxes('popover')) {
      await expect(box.width).toBe(24)
      await expect(box.height).toBe(24)
    }
  },
}

// Windows high contrast replaces backgrounds: 64 identical squares, and a sample without its color.
export const ForcedColors: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    const styleOf = (selector: string) => getComputedStyle(canvasElement.querySelector(selector)!)
    const adjust = (selector: string) => styleOf(selector).getPropertyValue('forced-color-adjust')
    await withMediaRules('(forced-colors: active)', async () => {
      await expect(adjust('.pr-color-picker__swatch')).toBe('none')
      await expect(adjust('.pr-color-picker__sample-box')).toBe('none')
      await expect(styleOf('.pr-color-picker__swatch[aria-pressed="true"]').outlineStyle).toBe('solid')
      await expect(styleOf('.pr-color-picker__swatch[aria-pressed="false"]').outlineStyle).toBe('none')
    })
  },
}
