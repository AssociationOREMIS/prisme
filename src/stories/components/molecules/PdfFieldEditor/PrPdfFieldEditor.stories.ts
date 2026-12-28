import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrPdfFieldEditor, type PrPdfField, type PrPdfRecipient } from '../../../../components/molecules/PdfFieldEditor'
import { agreement } from '../../../assets/pdf/samplePdf'
import '../../../stories.css'

const recipients: PrPdfRecipient[] = [
  { value: 'camille', label: 'Camille MARTIN' },
  { value: 'alex', label: 'Alex DURAND' },
]
const fields: PrPdfField[] = [
  { id: 'f1', type: 'signature', page: 2, x: 10, y: 24, width: 30, height: 7, recipient: 'camille' },
  { id: 'f2', type: 'date', page: 2, x: 10, y: 33, width: 18, height: 3, recipient: 'camille' },
  { id: 'f3', type: 'text', page: 1, x: 10, y: 30, width: 30, height: 3, recipient: 'alex', label: 'Fonction', required: false },
]

const meta = {
  title: 'Forms/PdfFieldEditor',
  component: PrPdfFieldEditor,
  tags: ['autodocs'],
  args: { src: agreement, label: 'Convention de partenariat', recipients, height: '36rem' },
} satisfies Meta<typeof PrPdfFieldEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrPdfFieldEditor },
    setup: () => ({ args, fields: ref<PrPdfField[]>([]) }),
    template: '<PrPdfFieldEditor v-bind="args" v-model="fields" />',
  }),
}

export const WithFields: Story = { args: { defaultValue: fields } }

export const ReadOnly: Story = {
  args: { defaultValue: fields, readonly: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByRole('button', { name: /^Signature, Camille MARTIN/ }, { timeout: 20000 })
    await expect(canvas.queryByRole('button', { name: /^Ajouter/ })).not.toBeInTheDocument()
  },
}

export const Interaction: Story = {
  args: { name: 'fields', defaultValue: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="fields"]')!.value) as PrPdfField[]
    await waitFor(() => expect(canvasElement.querySelector('[data-pr-pdf-page="1"] canvas')).toBeTruthy(), { timeout: 20000 })
    await expect(canvas.getByText(/Pas encore de champ signature pour : Camille MARTIN, Alex DURAND/)).toBeVisible()

    // One session for the whole drag: it remembers that the button is down.
    const user = userEvent.setup()
    // Dragging a type onto the page drops a field centred under the pointer.
    const sheet = canvasElement.querySelector<HTMLElement>('[data-pr-pdf-page="1"]')!
    const box = sheet.getBoundingClientRect()
    const signature = canvas.getByRole('button', { name: 'Ajouter : Signature' })
    const from = signature.getBoundingClientRect()
    const target = { clientX: box.left + box.width * 0.5, clientY: box.top + 200 }
    await user.pointer([
      { keys: '[MouseLeft>]', target: signature, coords: { clientX: from.left + 10, clientY: from.top + 10 } },
      { target: signature, coords: { clientX: from.left + 60, clientY: from.top + 30 } },
      { target: signature, coords: target },
    ])
    await expect(canvasElement.querySelector('.pr-pdf-field-editor__ghost')).toBeTruthy()
    await user.pointer([{ keys: '[/MouseLeft]', target: signature, coords: target }])
    await waitFor(() => expect(posted()).toHaveLength(1))
    const [first] = posted()
    await expect(first).toMatchObject({ type: 'signature', page: 1, recipient: 'camille', required: true })
    await expect(first.x + first.width / 2).toBeCloseTo(50, 0)
    await expect(first.y + first.height / 2).toBeCloseTo(200 / box.height * 100, 0)

    // The keyboard: the arrows move, Page down sends it to the next page, where it keeps the focus.
    const placed = () => canvas.getByRole('button', { name: /^Signature, Camille MARTIN/ })
    await waitFor(() => expect(placed()).toHaveFocus())
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(posted()[0].x).toBeCloseTo(first.x + 1, 1)
    await userEvent.keyboard('{PageDown}')
    await waitFor(() => expect(placed()).toHaveAccessibleName('Signature, Camille MARTIN, page 2'))
    await waitFor(() => expect(placed()).toHaveFocus())

    // Enter: its settings. Another recipient, then back on the field.
    await userEvent.keyboard('{Enter}')
    const settings = await screen.findByRole('dialog', { name: 'Réglages du champ Signature' })
    await userEvent.click(within(settings).getByRole('combobox', { name: 'À remplir par' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Alex DURAND' }))
    await waitFor(() => expect(posted()[0].recipient).toBe('alex'))
    // While the list of the select closes, the rest is hidden from assistive technology.
    await userEvent.click(await within(settings).findByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Signature, Alex DURAND, page 2' })).toHaveFocus())

    // A click on a type, without dragging, puts it in view; Delete removes it.
    await userEvent.click(canvas.getByRole('button', { name: 'Ajouter : Date' }))
    await waitFor(() => expect(posted()).toHaveLength(2))
    await waitFor(() => expect(canvas.getByRole('button', { name: /^Date, Camille/ })).toHaveFocus())
    await userEvent.keyboard('{Delete}')
    await waitFor(() => expect(posted()).toHaveLength(1))
  },
}

// Dragging a field from one page to another with the pointer.
export const DragAcrossPages: Story = {
  args: { name: 'fields', defaultValue: [{ ...fields[0], page: 1, y: 88 }], height: '44rem' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="fields"]')!.value) as PrPdfField[]
    const field = await canvas.findByRole('button', { name: /^Signature, Camille/ }, { timeout: 20000 })
    const scroller = canvasElement.querySelector<HTMLElement>('.pr-pdf-viewer__scroll')!
    // The pages take their final size once drawn: measured before, the field is dropped beside the target.
    for (const page of [1, 2]) {
      await waitFor(() => expect(canvasElement.querySelector(`[data-pr-pdf-page="${page}"] canvas`)).toBeTruthy(), { timeout: 20000 })
    }
    const second = canvasElement.querySelector<HTMLElement>('[data-pr-pdf-page="2"]')!
    scroller.scrollTop = second.offsetTop - 300
    const user = userEvent.setup()
    const from = field.getBoundingClientRect()
    const to = { clientX: from.left + 20, clientY: second.getBoundingClientRect().top + 100 }
    await user.pointer([
      { keys: '[MouseLeft>]', target: field, coords: { clientX: from.left + 20, clientY: from.top + 10 } },
      { target: field, coords: { clientX: from.left + 20, clientY: from.top + 30 } },
    ])
    // The root follows the pointer: the field itself is drawn again under its new page.
    const root = canvasElement.querySelector<HTMLElement>('.pr-pdf-field-editor')!
    await user.pointer([{ target: root, coords: to }, { keys: '[/MouseLeft]', target: root, coords: to }])
    await waitFor(() => expect(canvasElement).toHaveTextContent(/Page 2, 10 % depuis la gauche/))
    await expect(posted()[0].page).toBe(2)
    await expect(posted()[0].x).toBeCloseTo(10, 0)
    await expect(posted()[0]).toMatchObject({ width: 30, height: 7 })
  },
}

// A check box, smaller than its own handles: dragged from its middle it moves, its handles around it resize it.
export const SmallField: Story = {
  args: { name: 'fields', defaultValue: [{ id: 'c1', type: 'checkbox', page: 1, x: 40, y: 20, width: 3, height: 2 }] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => (JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="fields"]')!.value) as PrPdfField[])[0]
    const field = await canvas.findByRole('button', { name: /^Case à cocher/ }, { timeout: 20000 })
    await waitFor(() => expect(canvasElement.querySelector('[data-pr-pdf-page="1"] canvas')).toBeTruthy(), { timeout: 20000 })
    field.focus()
    await waitFor(() => expect(field.querySelector('[data-corner]')).toBeTruthy())

    const root = canvasElement.querySelector<HTMLElement>('.pr-pdf-field-editor')!
    const user = userEvent.setup()
    async function drag(from: { x: number, y: number }, dx: number, dy: number) {
      const at = (x: number, y: number) => ({ clientX: from.x + x, clientY: from.y + y })
      await user.pointer([
        { keys: '[MouseLeft>]', target: document.elementFromPoint(from.x, from.y)!, coords: at(0, 0) },
        { target: root, coords: at(dx / 2, dy / 2) },
        { target: root, coords: at(dx, dy) },
        { keys: '[/MouseLeft]', target: root, coords: at(dx, dy) },
      ])
    }
    const middle = (element: Element) => {
      const box = element.getBoundingClientRect()
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    }

    await drag(middle(field), 60, 40)
    await waitFor(() => expect(posted().x).toBeGreaterThan(45))
    await expect(posted()).toMatchObject({ width: 3, height: 2 })

    // The corner follows the pointer from where it was: it does not jump to the handle.
    const before = field.getBoundingClientRect()
    await drag(middle(field.querySelector('[data-corner="se"]')!), 30, 20)
    await waitFor(() => expect(posted().width).toBeGreaterThan(3))
    await expect(field.getBoundingClientRect().width).toBeCloseTo(before.width + 30, 0)
    await expect(field.getBoundingClientRect().left).toBeCloseTo(before.left, 0)
  },
}
