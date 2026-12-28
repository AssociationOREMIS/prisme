import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ref } from 'vue'
import { configurePrPdf, PrPdfViewer } from '../../../../components/molecules/PdfViewer'
import { agreement, blankScan, makePdf } from '../../../assets/pdf/samplePdf'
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
    await expect(within(canvasElement).queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument()
  },
}

// An address that does not answer is not a bad file: said so, with a button that loads it again.
export const Unreachable: Story = {
  args: { src: '/convention.pdf', onError: fn(), onLoad: fn() },
  beforeEach: () => {
    const original = window.fetch
    let attempts = 0
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (!url.endsWith('/convention.pdf')) return original(input, init)
      attempts += 1
      // As slow as a network: PDF.js leaves a rejection unhandled when the answer comes before its worker listens.
      await new Promise(resolve => setTimeout(resolve, 200))
      if (attempts === 1) throw new TypeError('Failed to fetch')
      if (attempts === 2) return new Response('', { status: 404 })
      return new Response(agreement.slice(), { headers: { 'Content-Type': 'application/pdf' } })
    }
    return () => {
      window.fetch = original
    }
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('alert', {}, { timeout: 20000 })).toHaveTextContent('Le document n’a pas pu être chargé')
    await expect(canvasElement).not.toHaveTextContent('sur 0')
    // Apps still get the reason they know.
    await expect(args.onError).toHaveBeenLastCalledWith('invalid', expect.anything())

    await userEvent.click(canvas.getByRole('button', { name: 'Réessayer' }))
    await waitFor(() => expect(args.onError).toHaveBeenCalledTimes(2), { timeout: 20000 })
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Le document n’a pas pu être chargé')

    await userEvent.click(canvas.getByRole('button', { name: 'Réessayer' }))
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
    await expect(args.onLoad).toHaveBeenCalledTimes(1)
    await expect(canvas.getByRole('region', { name: 'Convention de partenariat' })).toHaveFocus()
  },
}

// PDF.js's own worker did not arrive: PDF.js must not see it, or it would refuse every PDF until a reload.
export const WorkerUnreachable: Story = {
  args: { src: `data:application/pdf;base64,${btoa(String.fromCharCode(...agreement))}`, onError: fn() },
  beforeEach: () => {
    const original = window.fetch
    // An address of its own: the one of the other stories may have been reached already.
    const address = `${workerSrc}${workerSrc.includes('?') ? '&' : '?'}unreachable-once=${Date.now()}`
    let failed = false
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (failed || !url.includes('unreachable-once')) return original(input, init)
      failed = true
      throw new TypeError('Failed to fetch')
    }
    configurePrPdf({ workerSrc: address })
    return () => {
      window.fetch = original
      configurePrPdf({ workerSrc })
    }
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('button', { name: 'Réessayer' }, { timeout: 20000 }))
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
    await expect(args.onError).toHaveBeenCalledTimes(1)
  },
}

// An address that answers with something else than a PDF: trying again would change nothing.
export const UnreadableAddress: Story = {
  args: { src: `data:application/pdf;base64,${btoa('pas un PDF')}` },
  play: Unreadable.play,
}

// The small pages are one stop of the Tab key: 30 pages do not stand between the toolbar and the document.
export const ThumbnailsKeyboard: Story = {
  render: args => ({
    components: { PrPdfViewer },
    setup: () => ({ args }),
    template: '<div style="width: 60rem; max-width: 100%"><PrPdfViewer v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
    const thumbnail = (page: number) => canvas.getByRole('button', { name: `Page ${page}` })
    const region = canvas.getByRole('region', { name: 'Convention de partenariat' })

    canvas.getByRole('button', { name: 'Zoom avant' }).focus()
    await userEvent.tab()
    await expect(thumbnail(1)).toHaveFocus()
    await userEvent.tab()
    await expect(region).toHaveFocus()
    await userEvent.tab({ shift: true })

    // The arrows move the focus without turning the page, Enter turns it.
    await userEvent.keyboard('{ArrowUp}{ArrowDown}{ArrowDown}')
    await expect(thumbnail(3)).toHaveFocus()
    await expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('1')
    await userEvent.keyboard('{End}{ArrowDown}')
    await expect(thumbnail(4)).toHaveFocus()
    await userEvent.keyboard('{Home}{ArrowDown}{Enter}')
    await expect(canvas.getByRole('textbox', { name: 'Page' })).toHaveValue('2')

    // Left on another small page, the column is entered again at the page shown.
    await userEvent.keyboard('{End}')
    await userEvent.tab()
    await expect(region).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(thumbnail(2)).toHaveFocus()
  },
}

// Firefox sends no blur when the focused small page goes away with its document: the column stays reachable.
export const ThumbnailsNewDocument: Story = {
  render: args => ({
    components: { PrPdfViewer },
    setup: () => {
      const src = ref(args.src)
      const short = makePdf([1, 2].map(page => ({ width: 595, height: 842, lines: [`Page ${page}`] })))
      return { args, src, short }
    },
    template: '<div style="width: 60rem; max-width: 100%"><button type="button" @click="src = short">Autre document</button><PrPdfViewer v-bind="args" :src="src" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const thumbnail = (page: number) => canvas.getByRole('button', { name: `Page ${page}` })
    await waitFor(() => expect(drawn(canvasElement, 1)).toBeTruthy(), { timeout: 20000 })
    thumbnail(4).focus()
    await waitFor(() => expect(thumbnail(4)).toHaveAttribute('tabindex', '0'))

    // Chromium does send it: kept from the viewer, as in Firefox.
    const swallow = (event: Event) => event.stopImmediatePropagation()
    window.addEventListener('blur', swallow, true)
    try {
      canvas.getByRole('button', { name: 'Autre document' }).click()
      await waitFor(() => expect(canvas.queryByRole('group', { name: 'Page 1 sur 2' })).toBeInTheDocument(), { timeout: 20000 })
    } finally {
      window.removeEventListener('blur', swallow, true)
    }
    await expect(thumbnail(1)).toHaveAttribute('tabindex', '0')
    await expect(thumbnail(2)).toHaveAttribute('tabindex', '-1')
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
