import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import type { PrPdfField } from '../../../../components/molecules/PdfFieldEditor'
import { PrPdfFieldFiller } from '../../../../components/molecules/PdfFieldFiller'
import { agreement } from '../../../assets/pdf/samplePdf'
import '../../../stories.css'

const fields: PrPdfField[] = [
  { id: 'job', type: 'text', page: 1, x: 10, y: 30, width: 30, height: 3, recipient: 'camille', label: 'Fonction' },
  { id: 'rules', type: 'checkbox', page: 1, x: 10, y: 36, width: 3.4, height: 2.4, recipient: 'camille', label: 'J’accepte la convention' },
  { id: 's1', type: 'signature', page: 1, x: 10, y: 44, width: 30, height: 7, recipient: 'camille' },
  { id: 's2', type: 'signature', page: 2, x: 10, y: 24, width: 30, height: 7, recipient: 'camille' },
  { id: 'd', type: 'date', page: 2, x: 10, y: 33, width: 18, height: 3, recipient: 'camille' },
  { id: 'other', type: 'signature', page: 2, x: 55, y: 24, width: 30, height: 7, recipient: 'alex' },
]

const meta = {
  title: 'Forms/PdfFieldFiller',
  component: PrPdfFieldFiller,
  tags: ['autodocs'],
  args: {
    src: agreement,
    label: 'Convention de partenariat',
    fields,
    recipient: 'camille',
    recipients: [{ value: 'camille', label: 'Camille MARTIN' }, { value: 'alex', label: 'Alex DURAND' }],
    automatic: { date: '24/12/2026', name: 'Camille MARTIN' },
    height: '34rem',
    name: 'values',
  },
  render: args => ({
    components: { PrPdfFieldFiller, PrButton },
    setup: () => ({ args }),
    template: `
      <PrPdfFieldFiller v-bind="args">
        <template #actions="{ complete }"><PrButton :disabled="!complete">Signer le document</PrButton></template>
      </PrPdfFieldFiller>`,
  }),
} satisfies Meta<typeof PrPdfFieldFiller>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Interaction: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="values"]')!.value) as Record<string, string | boolean>
    const next = canvas.getByRole('button', { name: 'Champ suivant' })
    await waitFor(() => expect(next).toBeEnabled(), { timeout: 10000 })
    const sign = canvas.getByRole('button', { name: 'Signer le document' })
    await expect(sign).toBeDisabled()
    await expect(canvas.getByText(/Signature : Alex DURAND/)).toBeInTheDocument()

    // The text, in a window a phone can type in.
    await userEvent.click(next)
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Fonction, à remplir, obligatoire' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    let dialog = await screen.findByRole('dialog', { name: 'Fonction' })
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Fonction/ }), 'Trésorerie{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Fonction, rempli : Trésorerie, modifier' })).toHaveFocus())

    await userEvent.click(canvas.getByRole('checkbox', { name: /accepte la convention/ }))
    await expect(canvas.getByRole('checkbox', { name: /accepte la convention/ })).toBeChecked()

    // The signature, typed; the second field takes the same with one click.
    await userEvent.click(canvas.getAllByRole('button', { name: 'Signature, à remplir, obligatoire' })[0])
    dialog = await screen.findByRole('dialog', { name: 'Signature' })
    await userEvent.click(within(dialog).getByRole('tab', { name: 'Écrire' }))
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Valider' })).toBeEnabled(), { timeout: 5000 })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Valider' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await expect(canvasElement.querySelector('.pr-pdf-field-filler__progress')).toHaveTextContent('3 champs remplis sur 4')
    await userEvent.click(next)
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Signature, à remplir, obligatoire' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')

    await waitFor(() => expect(sign).toBeEnabled())
    await expect(posted().s1).toMatch(/^data:image\/png;base64,/)
    await expect(posted().s2).toBe(posted().s1)
    await expect(Object.keys(posted()).sort()).toEqual(['job', 'rules', 's1', 's2'])
  },
}
