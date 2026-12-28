import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrImageAnnotator, type PrImageAnnotatorTag, type PrImageAnnotatorZone } from '../../../../components/molecules/ImageAnnotator'
import '../../../stories.css'

/** A drawn picture as a data URL: the stories load nothing from outside and show no real person. */
const svg = (width: number, height: number, body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="sans-serif">${body}</svg>`)}`

// A fictitious screenshot of a class group chat: the case of the exam.
const capture = svg(800, 1000, `
  <rect width="800" height="1000" fill="#ffffff"/>
  <rect width="800" height="110" fill="#3b3f8f"/>
  <text x="40" y="70" font-size="36" fill="#ffffff">Groupe « 4e B »</text>
  <text x="40" y="170" font-size="22" fill="#555">Léo</text>
  <rect x="40" y="185" width="500" height="100" rx="24" fill="#e7e8f4"/>
  <text x="70" y="245" font-size="30" fill="#1b1c3a">T'as vu sa nouvelle coupe ?</text>
  <text x="760" y="330" font-size="22" fill="#555" text-anchor="end">Inès</text>
  <rect x="260" y="345" width="500" height="100" rx="24" fill="#d4f0dc"/>
  <text x="290" y="405" font-size="30" fill="#123b1f">Trop drôle, on la filme demain</text>
  <text x="40" y="500" font-size="22" fill="#555">Léo</text>
  <rect x="40" y="515" width="460" height="100" rx="24" fill="#e7e8f4"/>
  <text x="70" y="575" font-size="30" fill="#1b1c3a">Personne lui parle de toute façon</text>
  <text x="40" y="680" font-size="22" fill="#8a1c1c">Sam a été retiré du groupe par Léo</text>
  <rect x="40" y="740" width="720" height="200" rx="16" fill="#f4f1ea"/>
  <text x="70" y="800" font-size="26" fill="#444">Photo partagée (floutée)</text>`)

const alt = 'Capture fictive d’une conversation de groupe « 4e B » : des messages moqueurs sur la coiffure d’une élève, un projet de la filmer, et un élève retiré du groupe.'

const tags: PrImageAnnotatorTag[] = [
  { value: 'mockery', label: 'Moquerie', color: '#c0392b' },
  { value: 'threat', label: 'Menace', color: '#8e44ad' },
  { value: 'exclusion', label: 'Exclusion', color: '#1f6f8b' },
]

const answer: PrImageAnnotatorZone[] = [
  { id: 'z1', x: 4, y: 17, width: 64, height: 12, tag: 'mockery', comment: 'Moquerie sur l’apparence, devant tout le groupe.' },
  { id: 'z2', x: 31, y: 33, width: 66, height: 13, tag: 'threat', comment: 'Projet de filmer l’élève sans son accord : risque de diffusion.' },
  { id: 'z3', x: 4, y: 65, width: 60, height: 5, tag: 'exclusion' },
]

const meta = {
  title: 'Forms/ImageAnnotator',
  component: PrImageAnnotator,
  tags: ['autodocs'],
  args: {
    src: capture,
    alt,
    tags,
    label: 'Repérez les messages qui posent problème',
    width: 800,
    height: 1000,
    imageMaxHeight: '32rem',
  },
} satisfies Meta<typeof PrImageAnnotator>

export default meta
type Story = StoryObj<typeof meta>

// The volunteer's answer: draw zones over the image, tag them and comment on them.
export const Default: Story = {
  render: args => ({
    components: { PrImageAnnotator },
    setup() {
      const zones = ref<PrImageAnnotatorZone[]>([])
      return { args, zones }
    },
    template: `
      <div class="story-column">
        <PrImageAnnotator v-bind="args" v-model="zones" />
        <pre style="margin: 0; overflow-x: auto; font-size: 0.8125rem;">{{ JSON.stringify(zones, null, 2) }}</pre>
      </div>
    `,
  }),
}

// An answer under way, at most four zones.
export const WithZones: Story = {
  args: { defaultValue: answer, maxZones: 4 },
}

// « Agrandir »: the same zones full screen, changed there as well.
export const Expanded: Story = {
  args: { defaultValue: answer, maxZones: 4 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const expand = canvas.getByRole('button', { name: 'Agrandir' })
    await userEvent.click(expand)
    const dialog = await screen.findByRole('dialog', { name: 'Repérez les messages qui posent problème' }, { timeout: 10000 })
    await waitFor(() => expect(dialog).toBeVisible())
    await expect(within(dialog).getByRole('button', { name: 'Zone 3, Exclusion' })).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ajouter une zone' }))
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Zone 4' })).toHaveFocus())
    await expect(within(dialog).getByRole('button', { name: 'Ajouter une zone' })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(expand).toHaveFocus())
    await expect(canvas.getByText('4 zones sur 4')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Zone 4' })).toBeInTheDocument()
  },
}

// The examiner's view: the zones are shown and read, never changed.
export const ReadOnly: Story = {
  args: { defaultValue: answer, readonly: true, label: 'Réponse de Camille MARTIN' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: 'Tracer une zone' })).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Zone 2, Menace' }))
    const editor = await screen.findByRole('dialog', { name: 'Zone 2' }, { timeout: 10000 })
    await expect(within(editor).getByText(/Projet de filmer/)).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Zone 2, Menace' })).toHaveFocus())
  },
}

// In a Blade form: the zones are posted as JSON in `name`.
export const InForm: Story = {
  args: { name: 'zones', defaultValue: answer.slice(0, 1) },
  render: args => ({
    components: { PrImageAnnotator },
    setup: () => ({ args }),
    template: `
      <form class="story-column" onsubmit="event.preventDefault()">
        <PrImageAnnotator v-bind="args" />
      </form>
    `,
  }),
}

export const Interaction: Story = {
  args: { defaultValue: [], name: 'zones' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="zones"]')!.value) as PrImageAnnotatorZone[]
    const items = () => canvasElement.querySelectorAll('.pr-image-annotator__item')

    // Drawing with the pointer, in the drawing mode.
    const draw = canvas.getByRole('button', { name: 'Tracer une zone' })
    await userEvent.click(draw)
    await expect(draw).toHaveAttribute('aria-pressed', 'true')
    const layer = canvasElement.querySelector<HTMLElement>('.pr-image-annotator__layer')!
    const box = layer.getBoundingClientRect()
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: layer, coords: { clientX: box.left + box.width * 0.1, clientY: box.top + box.height * 0.1 } },
      { target: layer, coords: { clientX: box.left + box.width * 0.3, clientY: box.top + box.height * 0.2 } },
      { target: layer, coords: { clientX: box.left + box.width * 0.4, clientY: box.top + box.height * 0.3 } },
      { keys: '[/MouseLeft]', target: layer },
    ])
    await waitFor(() => expect(items()).toHaveLength(1))
    await expect(posted()[0]).toMatchObject({ x: expect.closeTo(10, 0), y: expect.closeTo(10, 0), width: expect.closeTo(30, 0), height: expect.closeTo(20, 0) })
    await userEvent.click(draw)
    await expect(draw).toHaveAttribute('aria-pressed', 'false')

    // Adding from the keyboard: a zone in the middle, focused.
    canvas.getByRole('button', { name: 'Ajouter une zone' }).focus()
    await userEvent.keyboard('{Enter}')
    const second = canvas.getByRole('button', { name: 'Zone 2' })
    await waitFor(() => expect(second).toHaveFocus())
    await expect(second.style.left).toBe('44%')

    // The arrows move it, Shift and the arrows resize it.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    await expect(second.style.left).toBe('47%')
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}')
    await expect(second.style.height).toBe('21%')
    await waitFor(() => expect(canvasElement).toHaveTextContent('Zone 2 redimensionnée : 20 % de large, 21 % de haut'))

    // Enter: its tag and comment.
    await userEvent.keyboard('{Enter}')
    const editor = await screen.findByRole('dialog', { name: 'Zone 2' }, { timeout: 10000 })
    await userEvent.click(within(editor).getByRole('radio', { name: 'Exclusion' }))
    await userEvent.type(within(editor).getByRole('textbox', { name: 'Commentaire' }), 'Élève retiré du groupe')
    await userEvent.click(within(editor).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Zone 2, Exclusion' })).toHaveFocus())
    await expect(items()[1]).toHaveTextContent('Élève retiré du groupe')
    await expect(posted()[1]).toMatchObject({ tag: 'exclusion', comment: 'Élève retiré du groupe' })

    // Delete removes it; the focus goes back to the zone before.
    await userEvent.keyboard('{Delete}')
    await waitFor(() => expect(items()).toHaveLength(1))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Zone 1' })).toHaveFocus())
    await waitFor(() => expect(canvasElement).toHaveTextContent('Zone 2 supprimée'))

    // The list's button deletes too, the last zone sends the focus to the add button.
    await userEvent.click(canvas.getByRole('button', { name: 'Supprimer la zone 1' }))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Ajouter une zone' })).toHaveFocus())
    await expect(canvas.getByText('Aucune zone pour l’instant.')).toBeVisible()
    await expect(posted()).toEqual([])
  },
}

// A tap outside the editor (to put the phone's keyboard away) saves what was written; « Annuler » discards it.
export const DismissedEditor: Story = {
  args: { defaultValue: answer.slice(0, 1), name: 'zones' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const comment = () => (JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="zones"]')!.value) as PrImageAnnotatorZone[])[0].comment
    async function write(text: string) {
      await userEvent.click(canvas.getByRole('button', { name: 'Modifier la zone 1' }))
      const field = within(await screen.findByRole('dialog', { name: 'Zone 1' }, { timeout: 10000 })).getByRole('textbox', { name: 'Commentaire' })
      await userEvent.clear(field)
      await userEvent.type(field, text)
    }
    const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await write('Écrit puis touché à côté')
    // The page behind takes no pointer while the editor is open: the tap lands on the document.
    await userEvent.pointer({ keys: '[TouchA]', target: document.documentElement })
    await closed()
    await waitFor(() => expect(comment()).toBe('Écrit puis touché à côté'))

    await write('À jeter')
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    await closed()
    await expect(comment()).toBe('Écrit puis touché à côté')
  },
}

// A zone smaller than its own handles: they stay around it, the middle is left to move it.
export const SmallZone: Story = {
  args: { defaultValue: [{ id: 's1', x: 40, y: 40, width: 4, height: 3 }], name: 'zones' },
  play: async ({ canvasElement }) => {
    const zone = within(canvasElement).getByRole('button', { name: 'Zone 1' })
    await waitFor(() => expect(zone.getBoundingClientRect().width).toBeGreaterThan(5))
    zone.focus()
    await waitFor(() => expect(zone.querySelector('[data-corner]')).toBeTruthy())
    const box = zone.getBoundingClientRect()
    const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)!
    await expect(zone.contains(under)).toBe(true)
    await expect(under.closest('[data-corner]')).toBeNull()
    for (const handle of zone.querySelectorAll('[data-corner]')) {
      const at = handle.getBoundingClientRect()
      await expect(handle.contains(document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2))).toBe(true)
    }
  },
}

// Small zones drawn one after the other: the handles of the first one do not catch the start of the next.
export const SmallNeighbours: Story = {
  args: { defaultValue: [], name: 'zones' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const posted = () => JSON.parse(canvasElement.querySelector<HTMLInputElement>('input[name="zones"]')!.value) as PrImageAnnotatorZone[]
    const layer = canvasElement.querySelector<HTMLElement>('.pr-image-annotator__layer')!
    await waitFor(() => expect(layer.getBoundingClientRect().height).toBeGreaterThan(200))
    const draw = canvas.getByRole('button', { name: 'Tracer une zone' })
    await userEvent.click(draw)
    layer.scrollIntoView({ block: 'center' })

    // Pressed on whatever is really under the pointer, a handle included.
    async function trace(from: number, to: number) {
      const box = layer.getBoundingClientRect()
      const at = (offset: number) => ({ clientX: box.left + 100 + offset, clientY: box.top + 100 + offset })
      const start = at(from)
      await userEvent.pointer([
        { keys: '[MouseLeft>]', target: document.elementFromPoint(start.clientX, start.clientY)!, coords: start },
        { target: layer, coords: at(to) },
        { keys: '[/MouseLeft]', target: layer, coords: at(to) },
      ])
    }

    await trace(0, 20)
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Zone 1' })).toHaveFocus())
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-corner]')).toHaveLength(4))
    const first = posted()[0]
    await trace(38, 58)
    await waitFor(() => expect(posted()).toHaveLength(2))
    await expect(posted()[0]).toEqual(first)

    // Once the drawing is over, the middle of a small zone moves it.
    await userEvent.click(draw)
    const second = canvas.getByRole('button', { name: 'Zone 2' })
    second.focus()
    await waitFor(() => expect(second.querySelector('[data-corner]')).toBeTruthy())
    const box = second.getBoundingClientRect()
    await expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)!.closest('[data-corner]')).toBeNull()
  },
}
