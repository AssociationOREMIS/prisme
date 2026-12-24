import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrPdfViewer } from '../../../../components/molecules/PdfViewer'
import { agreement, blankScan } from '../../../assets/pdf/samplePdf'
import '../../../stories.css'

const meta = {
  title: 'Media/PdfViewer',
  component: PrPdfViewer,
  tags: ['autodocs'],
  args: { src: agreement, label: 'Convention de partenariat', height: '34rem' },
} satisfies Meta<typeof PrPdfViewer>

export default meta
type Story = StoryObj<typeof meta>

const drawn = (root: HTMLElement, page: number) => root.querySelector(`[data-pr-pdf-page="${page}"] canvas`)

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 10000 })
    // The text is there to select and to be read by a screen reader.
    await expect(await canvas.findByText('Convention de partenariat')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Page suivante' }))
    await expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('2')
    const field = canvas.getByRole('textbox', { name: 'Page' })
    await userEvent.clear(field)
    await userEvent.type(field, '4{Enter}')
    await expect(field).toHaveValue('4')
    await waitFor(() => expect(drawn(canvasElement, 4)).toBeTruthy(), { timeout: 10000 })

    // Page 4 is portrait in the file and turned by the PDF: shown in landscape, its text over its drawing.
    const box = canvas.getByRole('group', { name: 'Page 4 sur 4' }).getBoundingClientRect()
    await expect(box.width).toBeGreaterThan(box.height)
    const text = (await canvas.findByText('Annexe 2, plan')).getBoundingClientRect()
    await expect(text.height).toBeGreaterThan(text.width)
    await expect(text.left).toBeGreaterThan(box.left + box.width / 2)
    await expect(text.right).toBeLessThanOrEqual(box.right)
    await expect(text.top).toBeGreaterThanOrEqual(box.top)
  },
}

export const Zoom: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 10000 })
    const page = canvas.getByRole('group', { name: 'Page 1 sur 4' })
    const before = page.getBoundingClientRect().width
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom avant' }))
    await waitFor(() => expect(page.getBoundingClientRect().width).toBeCloseTo(before * 1.5, 0))
    await userEvent.click(canvas.getByRole('button', { name: /ajuster à la largeur/ }))
    await waitFor(() => expect(page.getBoundingClientRect().width).toBeCloseTo(before, 0))
  },
}

// A scan has no text: a screen reader user is told, rather than left with silence.
export const Scan: Story = {
  args: { src: blankScan, label: 'Document scanné' },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Cette page est une image'), { timeout: 10000 })
  },
}

export const Unreadable: Story = {
  args: { src: new TextEncoder().encode('pas un PDF') },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Ce document ne peut pas être affiché'), { timeout: 10000 })
  },
}
