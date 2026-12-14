import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrNumberInput } from '../../../../components/atoms/NumberInput'
import '../../../stories.css'

const meta = {
  title: 'Forms/NumberInput',
  component: PrNumberInput,
  tags: ['autodocs'],
  args: {
    label: 'Quantité',
    hint: '',
    error: '',
    disabled: false,
    required: false,
    min: 0,
    max: 100,
    step: 1,
  },
} satisfies Meta<typeof PrNumberInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrNumberInput },
    setup() {
      const value = ref(5)
      return { args, value }
    },
    template: `
      <div class="story-column">
        <PrNumberInput v-model="value" v-bind="args" />
        <output data-testid="value">{{ value === null ? 'vide' : value }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('spinbutton', { name: 'Quantité' })
    const minus = canvas.getByRole('button', { name: 'Décrémenter' })
    const plus = canvas.getByRole('button', { name: 'Incrémenter' })
    const value = canvas.getByTestId('value')

    // The +/- buttons are left out of the tab order: the field is the only stop.
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue(5)

    // Typing updates the v-model as it goes.
    await userEvent.clear(input)
    await userEvent.type(input, '42')
    await waitFor(() => expect(value).toHaveTextContent('42'))

    // Above the max: the model is clamped at once, the text on leaving the field.
    await userEvent.clear(input)
    await userEvent.type(input, '150')
    await waitFor(() => expect(value).toHaveTextContent('100'))
    await userEvent.tab()
    await expect(input).toHaveValue(100)
    await expect(plus).toBeDisabled()

    // Emptied and left, the field is null, it does not take its old value back.
    await userEvent.clear(input)
    await userEvent.tab()
    await waitFor(() => expect(value).toHaveTextContent('vide'))
    await expect(input).toHaveValue(null)

    // With the mouse: + starts from 0 when empty, - stops at the min.
    await userEvent.click(plus)
    await waitFor(() => expect(value).toHaveTextContent('1'))
    await expect(input).toHaveValue(1)
    await userEvent.click(minus)
    await waitFor(() => expect(value).toHaveTextContent('0'))
    await expect(minus).toBeDisabled()
    await expect(plus).toBeEnabled()
  },
}

// Keyboard, as a spinbutton: arrows one step, Page Up/Down ten, Home/End the min and the max, the
// v-model and the field following at once. A decimal step keeps its rounding (0.1 + 0.2 = 0.3).
export const Keyboard: Story = {
  render: args => ({
    components: { PrNumberInput },
    setup() {
      const value = ref<number | null>(5)
      const price = ref<number | null>(0.1)
      return { args, value, price }
    },
    template: `
      <div class="story-column">
        <PrNumberInput v-model="value" v-bind="args" />
        <output data-testid="value">{{ value === null ? 'vide' : value }}</output>
        <PrNumberInput v-model="price" label="Prix" :min="0" :step="0.1" />
        <output data-testid="price">{{ price }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('spinbutton', { name: 'Quantité' })
    const value = canvas.getByTestId('value')
    const press = async (key: string, expected: string) => {
      await userEvent.keyboard(key)
      await waitFor(() => expect(value).toHaveTextContent(expected))
      await expect(input).toHaveValue(Number(expected))
    }

    await userEvent.tab()
    await expect(input).toHaveFocus()
    await expect(input).toHaveAttribute('inputmode', 'numeric')

    await press('{ArrowUp}', '6')
    await press('{ArrowDown}{ArrowDown}', '4')
    await press('{PageUp}', '14')
    await press('{PageDown}{PageDown}', '0')
    await press('{ArrowDown}', '0')
    await press('{End}', '100')
    await press('{ArrowUp}', '100')
    await press('{Home}', '0')
    await expect(input).toHaveFocus()

    // Decimal step: rounded to the step, and the phone shows the decimal keyboard.
    const priceInput = canvas.getByRole('spinbutton', { name: 'Prix' })
    await expect(priceInput).toHaveAttribute('inputmode', 'decimal')
    await userEvent.click(priceInput)
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await waitFor(() => expect(canvas.getByTestId('price')).toHaveTextContent('0.3'))
    await expect(priceInput).toHaveValue(0.3)
  },
}

export const States: Story = {
  render: () => ({
    components: { PrNumberInput },
    setup() {
      const v1 = ref(3)
      const v2 = ref(0)
      const v3 = ref(10)
      return { v1, v2, v3 }
    },
    template: `
      <div class="story-column">
        <PrNumberInput v-model="v1" label="Par défaut" :min="0" :max="10" />
        <PrNumberInput v-model="v2" label="Avec erreur" hint="Entre 1 et 10." error="La quantité doit être supérieure à 0." :min="0" :max="10" />
        <PrNumberInput v-model="v3" label="Désactivé" disabled :min="0" :max="10" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const withError = canvas.getByRole('spinbutton', { name: 'Avec erreur' })
    await expect(canvas.getByRole('spinbutton', { name: 'Par défaut' })).not.toHaveAttribute('aria-invalid')
    await expect(withError).toHaveAttribute('aria-invalid', 'true')
    // The error is read first, then the hint that helps fixing it (RGAA 11.10).
    await expect(withError).toHaveAccessibleDescription('La quantité doit être supérieure à 0. Entre 1 et 10.')

    const disabled = canvas.getByRole('spinbutton', { name: 'Désactivé' })
    await expect(disabled).toBeDisabled()
    for (const button of within(disabled.parentElement!).getAllByRole('button')) {
      await expect(button).toBeDisabled()
    }
  },
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrNumberInput },
    setup() {
      const value = ref(0)
      return { args, value }
    },
    template: '<div class="story-column"><PrNumberInput v-model="value" v-bind="args" /></div>',
  }),
}
