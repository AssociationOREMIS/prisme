import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrSlider } from '../../../../components/atoms/Slider'
import '../../../stories.css'

const meta = {
  title: 'Forms/Slider',
  component: PrSlider,
  tags: ['autodocs'],
  args: {
    label: 'Priorite',
    min: 0,
    max: 10,
    step: 1,
    disabled: false,
    showValue: true,
  },
} satisfies Meta<typeof PrSlider>

export default meta
type Story = StoryObj<typeof meta>

/**
 * The slider captures the pointer that presses it. A simulated press has no real pointer behind it:
 * Firefox refuses to capture it ("Invalid pointer id"), Chromium accepts the mouse's. The capture is
 * noted on the element instead, as the browser would, so the slider reads it back.
 */
function withoutRealPointer(root: HTMLElement) {
  const captured = new Set<number>()
  root.setPointerCapture = id => void captured.add(id)
  root.releasePointerCapture = id => void captured.delete(id)
  root.hasPointerCapture = id => captured.has(id)
}

export const Default: Story = {
  render: (args) => ({
    components: { PrSlider },
    setup() {
      const value = ref(4)
      return { args, value }
    },
    template: `
      <div class="story-column">
        <PrSlider v-model="value" v-bind="args" />
        <output data-testid="value">{{ value }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const thumb = canvas.getByRole('slider', { name: 'Priorite' })
    const shown = canvasElement.querySelector('.pr-slider__value')!
    // The v-model, the value echoed by the component and the thumb's ARIA state all move together.
    const expectValue = async (value: number) => {
      await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', String(value)))
      await expect(canvas.getByTestId('value')).toHaveTextContent(String(value))
      await expect(shown).toHaveTextContent(String(value))
    }

    await expect(thumb).toHaveAttribute('aria-valuemin', '0')
    await expect(thumb).toHaveAttribute('aria-valuemax', '10')
    await expectValue(4)

    // The thumb is the only stop in the tab order.
    await userEvent.tab()
    await expect(thumb).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    await expectValue(5)
    await userEvent.keyboard('{ArrowUp}')
    await expectValue(6)
    await userEvent.keyboard('{ArrowLeft}')
    await expectValue(5)
    await userEvent.keyboard('{ArrowDown}')
    await expectValue(4)
    await userEvent.keyboard('{Home}')
    await expectValue(0)
    await userEvent.keyboard('{End}')
    await expectValue(10)
    // A page key moves ten steps at once, clamped to the bounds.
    await userEvent.keyboard('{PageDown}')
    await expectValue(0)
    await userEvent.keyboard('{PageUp}')
    await expectValue(10)
    // Already at the max: nothing goes past it.
    await userEvent.keyboard('{ArrowRight}')
    await expectValue(10)

    // A press on the track moves the thumb there: at 30 % of a 0 to 10 track, the value is 3.
    const track = canvasElement.querySelector('.pr-slider__track')!.getBoundingClientRect()
    const press = { clientX: track.left + track.width * 0.3, clientY: track.top + track.height / 2 }
    const root = canvasElement.querySelector<HTMLElement>('.pr-slider__root')!
    withoutRealPointer(root)
    await userEvent.pointer({ keys: '[MouseLeft]', target: root, coords: press })
    await expectValue(3)

    // The thumb is a span, not a labelable element: the label's click must still focus it.
    await userEvent.click(document.body)
    await userEvent.click(canvas.getByText('Priorite'))
    await expect(thumb).toHaveFocus()
  },
}

export const States: Story = {
  render: () => ({
    components: { PrSlider },
    template: `
      <div class="story-column">
        <PrSlider label="Standard" :model-value="40" />
        <PrSlider label="Desactive" :model-value="60" disabled />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const disabled = canvas.getByRole('slider', { name: 'Desactive' })
    // Only the enabled slider takes the focus, a disabled one is skipped.
    await userEvent.tab()
    await expect(canvas.getByRole('slider', { name: 'Standard' })).toHaveFocus()
    await userEvent.tab()
    await expect(disabled).not.toHaveFocus()
    await expect(disabled).not.toHaveAttribute('tabindex')
    await expect(disabled).toHaveAttribute('data-disabled')
    // Screen readers announce it as disabled too, not only greyed out.
    await expect(disabled).toHaveAttribute('aria-disabled', 'true')
    await expect(disabled).toHaveAttribute('aria-valuenow', '60')
  },
}

// A finger that starts on the slider to scroll the page: the browser takes the gesture over (vertical
// scroll allowed) and cancels it, the value goes back to what it was. A finished gesture keeps its value.
export const ScrolledOver: Story = {
  render: () => ({
    components: { PrSlider },
    setup() {
      return { value: ref(40) }
    },
    template: '<div class="story-column"><PrSlider v-model="value" label="Urgence" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.pr-slider__root')!
    const thumb = within(canvasElement).getByRole('slider', { name: 'Urgence' })
    const box = root.getBoundingClientRect()
    withoutRealPointer(root)
    const press = { pointerId: 1, isPrimary: true, clientX: box.left + box.width * 0.9, clientY: box.top + box.height / 2 }
    await expect(getComputedStyle(root).touchAction).toBe('pan-y')

    await fireEvent.pointerDown(root, press)
    await waitFor(() => expect(Number(thumb.getAttribute('aria-valuenow'))).toBeGreaterThan(80))
    await fireEvent.pointerCancel(root, press)
    await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', '40'))

    await fireEvent.pointerDown(root, press)
    await fireEvent.pointerUp(root, press)
    await waitFor(() => expect(Number(thumb.getAttribute('aria-valuenow'))).toBeGreaterThan(80))
  },
}
