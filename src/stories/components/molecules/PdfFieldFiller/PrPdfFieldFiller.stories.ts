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
    await waitFor(() => expect(next).toBeEnabled(), { timeout: 20000 })
    const sign = canvas.getByRole('button', { name: 'Signer le document' })
    await expect(sign).toBeDisabled()
    await expect(canvas.getByText(/Signature : Alex DURAND/)).toBeInTheDocument()

    // The text, in a window a phone can type in.
    await userEvent.click(next)
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Fonction, à remplir, obligatoire' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    let dialog = await screen.findByRole('dialog', { name: 'Fonction' })
    // Typed at once: the field has the focus, not the cross.
    await waitFor(() => expect(within(dialog).getByRole('textbox', { name: /Fonction/ })).toHaveFocus())
    await userEvent.keyboard('Trésorerie{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Fonction, rempli : Trésorerie, modifier' })).toHaveFocus())

    await userEvent.click(canvas.getByRole('checkbox', { name: /accepte la convention/ }))
    await expect(canvas.getByRole('checkbox', { name: /accepte la convention/ })).toBeChecked()

    // The signature, typed; the second field takes the same with one click.
    await userEvent.click(canvas.getAllByRole('button', { name: 'Signature, à remplir, obligatoire' })[0])
    dialog = await screen.findByRole('dialog', { name: 'Signature' })
    await waitFor(() => expect(within(dialog).getByRole('tab', { name: 'Dessiner' })).toHaveFocus())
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

/** The dismissable layer listens to the page only once open, and the window takes a moment to close. */
async function touchOutside() {
  await new Promise(resolve => setTimeout(resolve, 50))
  await userEvent.click(document.querySelector('.pr-dialog__overlay')!, { pointerEventsCheck: 0 })
  await new Promise(resolve => setTimeout(resolve, 300))
}
async function drawIn(dialog: HTMLElement) {
  const pad = dialog.querySelector('canvas')!
  const box = pad.getBoundingClientRect()
  const at = (x: number, y: number) => ({ target: pad, coords: { clientX: box.left + box.width * x, clientY: box.top + box.height * y } })
  await userEvent.pointer([{ keys: '[MouseLeft>]', ...at(0.2, 0.5) }, at(0.3, 0.2), at(0.45, 0.8), { keys: '[/MouseLeft]', ...at(0.6, 0.4) }])
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Valider' })).toBeEnabled())
}

/** Enter right after the last letter waits for the whole name; a touch beside the window keeps the signature. */
export const SignatureWindow: Story = {
  args: { fields: fields.filter(field => field.id === 's1'), automatic: {} },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const posted = () => (JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="values"]')!.value) as Record<string, string>).s1
    const widthOf = async (src: string) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image.naturalWidth
    }
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Champ suivant' })).toBeEnabled(), { timeout: 20000 })
    await userEvent.click(canvas.getByRole('button', { name: 'Signature, à remplir, obligatoire' }))
    let dialog = await screen.findByRole('dialog', { name: 'Signature' })

    await step('Without a signature, a touch beside the window closes it', async () => {
      await touchOutside()
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await userEvent.click(canvas.getByRole('button', { name: 'Signature, à remplir, obligatoire' }))
      dialog = await screen.findByRole('dialog', { name: 'Signature' })
    })

    await step('With a drawing, the window stays', async () => {
      await drawIn(dialog)
      await touchOutside()
      await expect(dialog).toHaveAttribute('data-state', 'open')
      await expect(within(dialog).getByRole('button', { name: 'Valider' })).toBeEnabled()
    })

    await step('Enter just after typing lays the whole name', async () => {
      await userEvent.click(within(dialog).getByRole('tab', { name: 'Écrire' }))
      const name = within(dialog).getByRole('textbox', { name: 'Votre nom' })
      await userEvent.type(name, 'Cam')
      const preview = await within(dialog).findByRole('img', { name: 'Aperçu de votre signature' }, { timeout: 5000 })
      const short = await widthOf((preview as HTMLImageElement).src)
      await userEvent.type(name, 'ille MARTIN{Enter}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await expect(await widthOf(posted())).toBeGreaterThan(short * 2)
    })
  },
}

/** With nothing to lose, a touch beside the window closes it; with nothing to lay, « Valider » keeps it open. */
export const SignatureWindowWithNothingToLose: Story = {
  args: { fields: fields.filter(field => field.id === 's1' || field.id === 'job') },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const posted = () => canvasElement.querySelector<HTMLInputElement>('input[name="values"]')!.value
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Champ suivant' })).toBeEnabled(), { timeout: 20000 })
    const openField = async (name: string) => {
      await userEvent.click(canvas.getByRole('button', { name: `${name}, à remplir, obligatoire` }))
      return screen.findByRole('dialog', { name })
    }
    const isClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await step('The name proposed is not a signature made', async () => {
      const dialog = await openField('Signature')
      await userEvent.click(within(dialog).getByRole('tab', { name: 'Écrire' }))
      await within(dialog).findByRole('img', { name: 'Aperçu de votre signature' }, { timeout: 5000 })
      await touchOutside()
      await isClosed()
    })

    await step('Nor is a drawing erased', async () => {
      const dialog = await openField('Signature')
      await drawIn(dialog)
      await userEvent.click(within(dialog).getByRole('button', { name: 'Effacer' }))
      await touchOutside()
      await isClosed()
    })

    await step('A text typed keeps the window, not once erased', async () => {
      const dialog = await openField('Fonction')
      const input = within(dialog).getByRole('textbox', { name: /Fonction/ })
      await userEvent.type(input, 'Tréso')
      await touchOutside()
      await expect(dialog).toHaveAttribute('data-state', 'open')
      await userEvent.clear(input)
      await touchOutside()
      await isClosed()
    })

    await step('Enter just after erasing the name lays nothing and stays in the window', async () => {
      const dialog = await openField('Signature')
      await userEvent.click(within(dialog).getByRole('tab', { name: 'Écrire' }))
      await within(dialog).findByRole('img', { name: 'Aperçu de votre signature' }, { timeout: 5000 })
      await userEvent.clear(within(dialog).getByRole('textbox', { name: 'Votre nom' }))
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Valider' })).toBeDisabled())
      await new Promise(resolve => setTimeout(resolve, 300))
      await expect(dialog).toHaveAttribute('data-state', 'open')
      await expect(posted()).toBe('{}')
    })

    await step('Nor does a photo that cannot be read, validated at once: its message stays', async () => {
      const dialog = screen.getByRole('dialog', { name: 'Signature' })
      await userEvent.click(within(dialog).getByRole('tab', { name: 'Importer' }))
      const broken = new File([new Uint8Array(2000)], 'signature.png', { type: 'image/png' })
      await userEvent.upload(dialog.querySelector<HTMLInputElement>('input[type="file"]')!, broken)
      dialog.querySelector('form')!.requestSubmit()
      await expect(await within(dialog).findByText(/signature\.png/)).toBeVisible()
      await waitFor(() => expect(dialog.querySelector('.pr-field-message--error')).toBeVisible())
      await new Promise(resolve => setTimeout(resolve, 300))
      await expect(dialog).toHaveAttribute('data-state', 'open')
      await expect(posted()).toBe('{}')
    })
  },
}
