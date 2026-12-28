import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrInput } from '../../../../components/atoms/Input'
import { PrTextarea } from '../../../../components/atoms/Textarea'
import '../../../stories.css'

const meta = {
  title: 'Forms/Textarea',
  component: PrTextarea,
  tags: ['autodocs'],
  argTypes: {
    resize: {
      control: 'select',
      options: ['none', 'vertical', 'horizontal', 'both'],
    },
  },
  args: {
    label: 'Commentaire',
    hint: 'Ajoutez les informations utiles au traitement.',
    error: '',
    disabled: false,
    required: false,
    placeholder: 'Votre commentaire',
    rows: 4,
    resize: 'vertical',
  },
} satisfies Meta<typeof PrTextarea>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrTextarea },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: `
      <div class="story-column">
        <PrTextarea v-model="value" v-bind="args" />
        <output data-testid="value">{{ value.split('\\n').join(' / ') }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const textarea = canvas.getByRole('textbox', { name: 'Commentaire' })
    const value = canvas.getByTestId('value')

    await expect(textarea).toHaveAccessibleDescription('Ajoutez les informations utiles au traitement.')
    await expect(textarea).not.toHaveAttribute('aria-invalid')

    await userEvent.tab()
    await expect(textarea).toHaveFocus()

    // Enter writes a new line, it does not submit anything.
    await userEvent.keyboard('Élève accueilli le matin.{Enter}Prévoir un accompagnant.')
    await waitFor(() => expect(value).toHaveTextContent('Élève accueilli le matin. / Prévoir un accompagnant.'))
    await expect(textarea).toHaveValue('Élève accueilli le matin.\nPrévoir un accompagnant.')

    // Cleared, the model follows.
    await userEvent.clear(textarea)
    await waitFor(() => expect(value.textContent).toBe(''))

    // A click on the label focuses the field.
    await userEvent.click(document.body)
    await userEvent.click(canvas.getByText('Commentaire'))
    await expect(textarea).toHaveFocus()
  },
}

export const States: Story = {
  render: () => ({
    components: { PrTextarea },
    template: `
      <div class="story-column">
        <PrTextarea label="Commentaire" hint="Visible par l'equipe." />
        <PrTextarea label="Erreur" model-value="Texte trop court" error="Le commentaire doit contenir au moins 20 caracteres." />
        <PrTextarea label="Desactive" model-value="Lecture seule" disabled />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const withError = canvas.getByRole('textbox', { name: 'Erreur' })
    await expect(withError).toHaveAttribute('aria-invalid', 'true')
    await expect(withError).toHaveAccessibleDescription('Le commentaire doit contenir au moins 20 caracteres.')

    // The disabled field is skipped by Tab.
    await userEvent.tab()
    await expect(canvas.getByRole('textbox', { name: 'Commentaire' })).toHaveFocus()
    await userEvent.tab()
    await expect(withError).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('textbox', { name: 'Desactive' })).not.toHaveFocus()
    await expect(canvas.getByRole('textbox', { name: 'Desactive' })).toBeDisabled()
  },
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrTextarea },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<PrTextarea v-model="value" v-bind="args" />',
  }),
}

// A class of the app on the field, as on PrInput: an outside utility class (`font-mono`) sits in a layer,
// and a font set by Prisme on the control won over it.
export const FontOfTheApp: Story = {
  render: () => ({
    components: { PrInput, PrTextarea },
    template: `
      <div class="story-column">
        <component is="style">@layer utilities { .story-font-mono { font-family: monospace } }</component>
        <PrTextarea label="Variables" class="story-font-mono" model-value="APP_ENV=local" />
        <PrInput label="Identifiant" class="story-font-mono" model-value="client-1" />
        <PrTextarea label="Commentaire" model-value="Bonjour" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const font = (name: string) => getComputedStyle(canvas.getByRole('textbox', { name })).fontFamily
    await expect(font('Variables')).toBe('monospace')
    await expect(font('Identifiant')).toBe('monospace')
    await expect(font('Commentaire')).toBe(getComputedStyle(document.body).fontFamily)
  },
}
