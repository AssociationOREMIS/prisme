import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, type Mock, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { PrDatePicker } from '../../../../components/molecules/DatePicker'
import '../../../stories.css'

const meta = {
  title: 'Forms/DatePicker',
  component: PrDatePicker,
  tags: ['autodocs'],
  args: {
    label: 'Date echeance',
  },
} satisfies Meta<typeof PrDatePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrDatePicker },
    setup() {
      const value = ref('2026-08-19')
      return { args, value }
    },
    template: '<PrDatePicker v-model="value" v-bind="args" />',
  }),
  // Spy on the emitted value alongside v-model (Vue merges both listeners).
  args: {
    'onUpdate:modelValue': fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByLabelText('Date echeance')
    const onUpdate = args['onUpdate:modelValue'] as Mock

    await expect(input).toHaveAttribute('type', 'date')
    await expect(input).toHaveValue('2026-08-19')

    await userEvent.tab()
    await expect(input).toHaveFocus()

    // A complete date is emitted as YYYY-MM-DD.
    await userEvent.clear(input)
    await userEvent.type(input, '2026-09-01')
    await expect(input).toHaveValue('2026-09-01')
    await expect(onUpdate).toHaveBeenLastCalledWith('2026-09-01')

    // Emptying the field emits "" only when it is left, not while the user is still typing.
    onUpdate.mockClear()
    await userEvent.clear(input)
    await expect(onUpdate).not.toHaveBeenCalled()
    await userEvent.tab()
    await expect(input).not.toHaveFocus()
    await expect(onUpdate).toHaveBeenLastCalledWith('')
    await expect(input).toHaveValue('')
  },
}

export const States: Story = {
  render: () => ({
    components: { PrDatePicker },
    setup() {
      const value = ref('2026-08-19')
      const emptyValue = ref('')
      const rangedValue = ref('2026-08-19')
      return { value, emptyValue, rangedValue }
    },
    template: `
      <div class="story-column">
        <PrDatePicker v-model="emptyValue" label="Avec erreur" error="La date d'echeance est requise." />
        <PrDatePicker v-model="value" label="Desactive" disabled />
        <PrDatePicker v-model="rangedValue" label="Bornee (aout 2026)" min="2026-08-01" max="2026-08-31" hint="Du 1er au 31 aout 2026" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    // The error is announced with the field, not only shown under it.
    const errored = canvas.getByLabelText('Avec erreur')
    await expect(errored).toHaveAttribute('aria-invalid', 'true')
    await expect(errored).toHaveAccessibleDescription(/La date d'echeance est requise\./)

    // A disabled field is skipped by Tab.
    const disabled = canvas.getByLabelText('Desactive')
    await expect(disabled).toBeDisabled()
    await userEvent.tab()
    await expect(errored).toHaveFocus()
    await userEvent.tab()
    const ranged = canvas.getByLabelText('Bornee (aout 2026)')
    await expect(ranged).toHaveFocus()

    // The bounds reach the native field, and the hint describes it.
    await expect(ranged).toHaveAttribute('min', '2026-08-01')
    await expect(ranged).toHaveAttribute('max', '2026-08-31')
    await expect(ranged).toHaveAccessibleDescription(/Du 1er au 31 aout 2026/)
  },
}
