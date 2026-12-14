import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { PrInput } from '../../../../components/atoms/Input'
import { PrErrorSummary } from '../../../../components/atoms/ErrorSummary'
import '../../../stories.css'

// Above a form, lists what to fix after a refused submit. Takes usePrForm's `errorList`
// (each message with its field label) or plain messages (`$errors->all()` in Blade).
const meta = {
  title: 'Feedback/ErrorSummary',
  component: PrErrorSummary,
  tags: ['autodocs'],
  args: {
    errors: [
      { field: 'email', label: 'Email', message: 'Adresse email invalide' },
      { field: 'role', label: 'Rôle', message: 'Ce champ est requis' },
    ],
  },
} satisfies Meta<typeof PrErrorSummary>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const FromBlade: Story = {
  render: () => ({
    components: { PrErrorSummary },
    template: `<PrErrorSummary :errors="['Le champ nom est obligatoire.']" />`,
  }),
}

/** Laravel's error bag (`$errors->toArray()`): each message links to its field. */
export const LinksToTheFields: Story = {
  render: () => ({
    components: { PrErrorSummary, PrInput },
    template: `
      <div style="display: grid; gap: 1.25rem; max-width: 28rem;">
        <PrErrorSummary :errors="{ email: ['Adresse email invalide'], name: 'Le nom est obligatoire.' }" focus-on-show />
        <PrInput name="name" label="Nom" error="Le nom est obligatoire." />
        <PrInput name="email" label="Email" error="Adresse email invalide" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.pr-error-summary')).toHaveFocus()
    await userEvent.click(canvas.getByRole('link', { name: 'Adresse email invalide' }))
    await expect(canvas.getByLabelText('Email')).toHaveFocus()
  },
}
