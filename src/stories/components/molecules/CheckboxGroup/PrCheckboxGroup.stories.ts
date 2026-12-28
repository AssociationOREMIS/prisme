import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrCheckboxGroup } from '../../../../components/molecules/CheckboxGroup'
import '../../../stories.css'

const options = [
  { label: 'Accueil des élèves', value: 'reception', description: 'Le mercredi après-midi.' },
  { label: 'Ateliers', value: 'workshops' },
  { label: 'Sorties', value: 'outings' },
]

// Several answers to one question: a fieldset whose legend is read with each box (RGAA 11.5).
const meta = {
  title: 'Forms/CheckboxGroup',
  component: PrCheckboxGroup,
  tags: ['autodocs'],
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal'] },
  },
  args: {
    label: 'Missions qui vous intéressent',
    options,
    orientation: 'vertical',
    hint: 'Plusieurs choix possibles.',
  },
} satisfies Meta<typeof PrCheckboxGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrCheckboxGroup },
    setup() {
      const value = ref<string[]>(['workshops'])
      return { args, value }
    },
    template: `
      <div style="display: grid; gap: 1rem; max-width: 28rem;">
        <PrCheckboxGroup v-bind="args" v-model="value" />
        <output data-testid="value">{{ value.join(',') }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Missions qui vous intéressent' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('checkbox', { name: /Accueil des élèves/ }))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('reception,workshops'))
  },
}

export const States: Story = {
  render: () => ({
    components: { PrCheckboxGroup },
    template: `
      <div style="display: grid; gap: 2rem; max-width: 40rem;">
        <PrCheckboxGroup label="Horizontal" orientation="horizontal" :options="options" />
        <PrCheckboxGroup label="Avec erreur" required error="Choisissez au moins une mission." :options="options" />
        <PrCheckboxGroup label="Désactivé" disabled :default-value="['outings']" :options="options" />
      </div>
    `,
    setup: () => ({ options }),
  }),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'Avec erreur (obligatoire)' })).toBeInTheDocument()
  },
}

/** In a Blade form, without v-model: `name="missions[]"` posts the ticked values. */
export const InANativeForm: Story = {
  render: () => ({
    components: { PrCheckboxGroup },
    setup: () => ({ options }),
    template: `
      <form data-testid="form" @submit.prevent>
        <PrCheckboxGroup label="Missions" name="missions[]" :default-value="['outings']" :options="options" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    await expect(new FormData(form).getAll('missions[]')).toEqual(['outings'])
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Ateliers' }))
    await waitFor(() => expect(new FormData(form).getAll('missions[]')).toEqual(['workshops', 'outings']))
  },
}
