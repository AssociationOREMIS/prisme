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
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
    // The text is there to select and to be read by a screen reader.
    await expect(await canvas.findByText('Convention de partenariat')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Page suivante' }))
    await expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('2')
    const field = canvas.getByRole('textbox', { name: 'Page' })
    await userEvent.clear(field)
    await userEvent.type(field, '4{Enter}')
    await expect(field).toHaveValue('4')
    await waitFor(() => expect(drawn(canvasElement, 4)).toBeTruthy(), { timeout: 20000 })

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
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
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
    await waitFor(() => expect(canvasElement).toHaveTextContent('Cette page est une image'), { timeout: 20000 })
  },
}

export const Unreadable: Story = {
  args: { src: new TextEncoder().encode('pas un PDF') },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Ce document ne peut pas être affiché'), { timeout: 20000 })
  },
}

// Turning the page leaves the focus on the button: the page is said, but not while scrolling by hand.
export const PageAnnouncements: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Not the one of the spinner shown while the document loads.
    const status = canvasElement.querySelector('.pr-pdf-viewer > [role="status"]')!
    await waitFor(() => expect(status).toHaveTextContent('Convention de partenariat, Page 1 sur 4'), { timeout: 20000 })

    const next = canvas.getByRole('button', { name: 'Page suivante' })
    await userEvent.click(next)
    await waitFor(() => expect(status).toHaveTextContent(/^Page 2 sur 4$/))
    await expect(next).toHaveFocus()

    const scroller = canvas.getByRole('region', { name: 'Convention de partenariat' })
    scroller.scrollTop = 0
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('1'))
    await new Promise(resolve => setTimeout(resolve, 200))
    await expect(status).toHaveTextContent(/^Page 2 sur 4$/)

    const field = canvas.getByRole('textbox', { name: 'Page' })
    await userEvent.clear(field)
    await userEvent.type(field, '9{Enter}')
    await waitFor(() => expect(status).toHaveTextContent(/^Page 4 sur 4$/))
  },
}

// The hidden status text stays in the viewer: the page around a scrolling container does not get longer.
export const InScrollingContainer: Story = {
  render: args => ({
    components: { PrPdfViewer },
    setup: () => ({ args }),
    template: '<div data-testid="scroller" style="height: 100vh; overflow: auto"><div style="height: 1500px">Contenu</div><PrPdfViewer v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const status = canvasElement.querySelector('.pr-pdf-viewer > [role="status"]')!
    await waitFor(() => expect(status).toHaveTextContent('Page 1 sur 4'), { timeout: 20000 })
    const scroller = within(canvasElement).getByTestId('scroller')
    await expect(scroller.scrollHeight).toBeGreaterThan(1500)
    // The page ends with the container (and the story's own padding).
    await expect(document.documentElement.scrollHeight).toBeLessThan(window.innerHeight + 200)
  },
}
