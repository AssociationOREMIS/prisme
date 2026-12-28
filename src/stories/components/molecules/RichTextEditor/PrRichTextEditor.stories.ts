import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { PanelTop } from '@lucide/vue'
import { Extension, Node } from '@tiptap/core'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrRichTextEditor, type PrRichTextEditorSlashItem } from '../../../../components/molecules/RichTextEditor'
import '../../../stories.css'
import { withMediaRules } from '../../../withMediaRules'

const meta = {
  title: 'Forms/RichTextEditor',
  component: PrRichTextEditor,
  tags: ['autodocs'],
  args: {
    label: 'Contenu',
    hint: '',
    error: '',
    disabled: false,
    required: false,
    placeholder: 'Rédigez votre contenu…',
  },
} satisfies Meta<typeof PrRichTextEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Bienvenue dans <strong>PrRichTextEditor</strong>.</p>')
      return { args, value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" v-bind="args" /></div>',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    template: `
      <div class="story-column">
        <PrRichTextEditor label="Par défaut" model-value="<p>Texte modifiable.</p>" />
        <PrRichTextEditor label="Avec erreur" model-value="<p></p>" error="Le contenu est requis." />
        <PrRichTextEditor label="Désactivé" model-value="<p>Lecture seule.</p>" disabled />
      </div>
    `,
  }),
}

export const CalloutVariants: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref(`
        <div data-callout data-variant="info"><p>Encadré d'information.</p></div>
        <div data-callout data-variant="success"><p>Encadré de succès.</p></div>
        <div data-callout data-variant="warning"><p>Encadré d'avertissement.</p></div>
        <div data-callout data-variant="danger"><p>Encadré de danger.</p></div>
      `)
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Variantes de Callout" /></div>',
  }),
}

export const WithImageUpload: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Déposez ou insérez une image ci-dessous.</p>')

      // Simulates a real backend upload: progress ticks over ~600ms, then
      // resolves with the uploaded file's URL — any file named "fail.*"
      // rejects, like a real endpoint returning an error response would.
      function uploadImage(file: File, onProgress?: (percent: number) => void) {
        return new Promise<string>((resolve, reject) => {
          let percent = 0
          const interval = setInterval(() => {
            percent += 20
            onProgress?.(percent)
            if (percent >= 100) {
              clearInterval(interval)
              if (file.name.startsWith('fail')) {
                reject(new Error('Upload failed with status 500'))
              }
              else {
                resolve(`https://picsum.photos/seed/${encodeURIComponent(file.name)}/640/360`)
              }
            }
          }, 120)
        })
      }

      return { value, uploadImage }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" hint="Le bouton image insère une image factice." :upload-image="uploadImage" /></div>',
  }),
}

// A pasted screenshot is uploaded like any image, then its alternative text is asked. An address
// typed without https:// is completed, and written in the text when nothing is selected.
export const PastedImageAndTypedLink: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p></p>')
      const uploadImage = async () => 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='
      return { value, uploadImage }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" :upload-image="uploadImage" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!
    const prompt = spyOn(window, 'prompt').mockReturnValue('www.oremis.fr')

    await userEvent.click(editable)
    await userEvent.click(canvas.getByRole('button', { name: 'Lien' }))
    prompt.mockRestore()
    await waitFor(() => expect(editable.querySelector('a')).toHaveAttribute('href', 'https://www.oremis.fr'))
    await waitFor(() => expect(editable).toHaveFocus())
    await userEvent.keyboard(' est en ligne')
    await expect(editable.querySelector('a')).toHaveTextContent(/^www\.oremis\.fr$/)

    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    editable.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    await userEvent.type(await canvas.findByRole('textbox', { name: /Texte alternatif/ }), 'Le planning')
    await userEvent.click(canvas.getByRole('button', { name: 'Insérer l\'image' }))
    await waitFor(() => expect(editable.querySelector('img')).toHaveAttribute('alt', 'Le planning'))

    // « Copier l'image » in a web app: HTML nobody else could open, and the file next to it.
    const copiedImage = new DataTransfer()
    copiedImage.setData('text/html', '<img src="blob:https://web.example.org/abc-1">')
    copiedImage.items.add(new File(['x'], 'image.png', { type: 'image/png' }))
    editable.dispatchEvent(new ClipboardEvent('paste', { clipboardData: copiedImage, bubbles: true, cancelable: true }))
    await expect(await canvas.findByRole('textbox', { name: /Texte alternatif/ })).toBeVisible()
    await expect(editable.querySelector('img[src^="blob:"]')).toBeNull()
  },
}

// An app's own extension cleans the pasted text too (the site does): both filters must run.
export const PasteCleanedByTheApp: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const extensions = [Extension.create({
        name: 'appPaste',
        transformPastedHTML: (html) => html.replace('Bonjour', 'Bienvenue'),
      })]
      return { extensions }
    },
    template: '<div class="story-column"><PrRichTextEditor model-value="<p></p>" label="Contenu" :extensions="extensions" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/html', '<p>Bonjour aux bénévoles</p><img src="file:///C:/photo.png">')
    editable.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    await waitFor(() => expect(editable).toHaveTextContent('Bienvenue aux bénévoles'))
    await expect(editable.querySelector('img[src^="file:"]')).toBeNull()
  },
}

export const Interaction: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p></p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')
    if (!editable) throw new Error('tiptap content area not found')

    await userEvent.click(editable)
    await userEvent.type(editable, 'Bonjour Prisme')
    await expect(canvas.getByText('Bonjour Prisme')).toBeVisible()

    const boldButton = canvas.getByRole('button', { name: 'Gras' })
    await userEvent.click(boldButton)
    await expect(boldButton).toHaveAttribute('title', 'Gras')
    await waitFor(() => expect(boldButton).toHaveAttribute('aria-pressed', 'true'))

    await userEvent.type(editable, ' et en gras')
    await expect(editable.querySelector('strong')).not.toBeNull()

    const infoCalloutButton = canvas.getByRole('button', { name: 'Encadré info' })
    await userEvent.click(infoCalloutButton)
    await expect(editable.querySelector('div[data-callout][data-variant="info"]')).not.toBeNull()
  },
}

// The toolbar is one tab stop (WAI-ARIA toolbar pattern): Tab reaches its last used control, then
// the text; the arrow keys, Home and End move between controls. Toggle buttons say if they are on.
export const ToolbarKeyboard: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Texte</p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const heading = canvas.getByRole('button', { name: 'Titre' })
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await waitFor(() => expect(heading).toHaveAttribute('tabindex', '0'))
    await userEvent.tab()
    await expect(heading).toHaveFocus()
    await userEvent.tab()
    await expect(editable).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(heading).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    const italic = canvas.getByRole('button', { name: 'Italique' })
    await expect(italic).toHaveFocus()
    await expect(italic).toHaveAttribute('aria-pressed', 'false')
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('button', { name: 'Insérer un emoji' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(heading).toHaveFocus()

    // Italic on the selected text: the button says so (it never did, `isActive('pr:italic')`).
    await userEvent.click(editable)
    await userEvent.keyboard('{Control>}a{/Control}')
    await userEvent.click(italic)
    await waitFor(() => expect(italic).toHaveAttribute('aria-pressed', 'true'))
    await expect(editable.querySelector('em')).not.toBeNull()

    // Tab comes back to the control used last, once tiptap has given the focus back to the text (next frame).
    await waitFor(() => expect(editable).toHaveFocus())
    await userEvent.tab({ shift: true })
    await expect(italic).toHaveFocus()
  },
}

// The emoji button opens a menu: arrow keys between emoji (named in French), Escape closes it and
// gives the focus back. The play leaves it open, an emoji focused, for the accessibility check.
export const EmojiPickerKeyboard: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Texte</p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Insérer un emoji' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')

    trigger.focus()
    await userEvent.keyboard('{Enter}')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const menu = await canvas.findByRole('menu')
    await expect(canvas.getByRole('menuitem', { name: 'Ampoule' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('menuitem', { name: 'Coche' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('menuitem', { name: 'Visage souriant' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await expect(menu).not.toBeInTheDocument()
    await expect(trigger).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowRight}')
    const focused = canvas.getByRole('menuitem', { name: 'Coche' })
    await expect(focused).toHaveFocus()
    await expect(getComputedStyle(focused).outlineStyle).toBe('solid')
  },
}

// Text color: a closed palette in a menu button, colors readable on light and dark backgrounds,
// picked from the keyboard (ArrowDown opens the menu, the arrows move, Enter picks).
export const TextColorPalette: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Texte</p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /><output data-testid="html">{{ value }}</output></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('[contenteditable="true"]')!
    await waitFor(() => expect(editable).toBeTruthy())
    await userEvent.click(editable)
    await userEvent.keyboard('{Control>}a{/Control}')

    const trigger = canvas.getByRole('button', { name: 'Couleur du texte' })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    const menu = await waitFor(() => canvas.getByRole('menu'))
    const colors = within(menu).getAllByRole('menuitemradio')
    await expect(colors.map(color => color.textContent?.trim())).toEqual(['Rouge', 'Orange', 'Vert', 'Bleu', 'Violet', 'Gris'])
    await expect(colors[0]).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}')
    await waitFor(() => expect(canvas.getByTestId('html').textContent).toContain('color: rgb(29, 78, 216)'))
    await expect(canvas.queryByRole('menu')).toBeNull()
    // The color applied, the focus goes back to the text.
    await waitFor(() => expect(editable).toHaveFocus())

    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(within(await waitFor(() => canvas.getByRole('menu'))).getByRole('menuitemradio', { name: 'Bleu' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{Escape}')
    await expect(trigger).toHaveFocus()
  },
}

const longText = Array.from({ length: 18 }, (_, line) => `<p>Ligne ${line + 1} de la leçon.</p>`).join('')
const longEditor = (props = '') => () => ({
  components: { PrRichTextEditor },
  setup: () => ({ value: ref(longText) }),
  template: `<PrRichTextEditor v-model="value" label="Leçon" ${props} />`,
})

/** The menu is whole: the point at each of its corners belongs to it, not to what would cut or cover it. */
async function expectWholeMenu(menu: HTMLElement) {
  const box = menu.getBoundingClientRect()
  await expect(box.left).toBeGreaterThanOrEqual(0)
  await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
  for (const [x, y] of [[box.left + 12, box.top + 12], [box.right - 12, box.bottom - 12]]) {
    await expect(menu.contains(document.elementFromPoint(x, y))).toBe(true)
  }
}

// A phone with its keyboard open: the toolbar stuck to the top is one row that scrolls sideways, and
// leaves the screen to the text. Every button is reached with the arrow keys, and the menus are not cut.
export const ToolbarOnPhone: Story = {
  parameters: { viewport: { options: { phoneKeyboard: { name: 'Phone, keyboard open', styles: { width: '390px', height: '450px' } } } } },
  globals: { viewport: { value: 'phoneKeyboard' } },
  render: longEditor(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toolbar = await canvas.findByRole('toolbar')
    await expect(toolbar.getBoundingClientRect().height).toBeLessThan(80)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
    window.scrollTo(0, 400)
    await waitFor(() => expect(Math.round(toolbar.getBoundingClientRect().top)).toBe(0))

    const buttons = within(toolbar).getAllByRole<HTMLButtonElement>('button').filter(button => !button.disabled)
    const row = toolbar.getBoundingClientRect()
    buttons[0].focus()
    for (const button of buttons) {
      await expect(button).toHaveFocus()
      const box = button.getBoundingClientRect()
      await expect(box.left >= row.left && box.right <= row.right).toBe(true)
      await userEvent.keyboard('{ArrowRight}')
    }

    for (const name of ['Couleur du texte', 'Insérer un emoji']) {
      within(toolbar).getByRole('button', { name }).focus()
      await userEvent.keyboard('{ArrowDown}')
      await expectWholeMenu(await canvas.findByRole('menu'))
      await userEvent.keyboard('{Escape}')
    }
  },
}

// At 320 px a button in the middle of the row was brought into view but for its last 3 pixels, and its
// outline was cut.
export const ToolbarOnSmallPhone: Story = {
  parameters: { viewport: { options: { smallPhone: { name: 'Small phone', styles: { width: '320px', height: '568px' } } } } },
  globals: { viewport: { value: 'smallPhone' } },
  render: longEditor(),
  play: async ({ canvasElement }) => {
    const toolbar = await within(canvasElement).findByRole('toolbar')
    const buttons = within(toolbar).getAllByRole<HTMLButtonElement>('button').filter(button => !button.disabled)
    const row = toolbar.getBoundingClientRect()
    buttons[0].focus()
    // There and back; 4 px for the outline.
    for (const [key, order] of [['ArrowRight', buttons], ['ArrowLeft', [buttons[0], ...buttons.slice(1).reverse()]]] as const) {
      for (const button of order) {
        await expect(button).toHaveFocus()
        const box = button.getBoundingClientRect()
        await expect(box.left - 4).toBeGreaterThanOrEqual(row.left)
        await expect(box.right + 4).toBeLessThanOrEqual(row.right)
        await userEvent.keyboard(`{${key}}`)
      }
    }
  },
}

// The same row under the tabs of the blocks variant.
export const BlocksToolbarOnPhone: Story = {
  parameters: ToolbarOnPhone.parameters,
  globals: ToolbarOnPhone.globals,
  render: longEditor('variant="blocks"'),
  play: async ({ canvasElement }) => {
    const toolbar = await within(canvasElement).findByRole('toolbar')
    await expect(toolbar.getBoundingClientRect().height).toBeLessThan(80)
  },
}

// On a computer the toolbar wraps: every button is in view, and a menu opens under its button.
export const ToolbarOnComputer: Story = {
  parameters: { viewport: { options: { computer: { name: 'Computer', styles: { width: '900px', height: '700px' } } } } },
  globals: { viewport: { value: 'computer' } },
  render: longEditor(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toolbar = await canvas.findByRole('toolbar')
    await expect(toolbar.getBoundingClientRect().height).toBeGreaterThan(80)
    await expect(toolbar.scrollWidth).toBeLessThanOrEqual(toolbar.clientWidth)
    const trigger = canvas.getByRole('button', { name: 'Couleur du texte' })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    const menu = await canvas.findByRole('menu')
    await expectWholeMenu(menu)
    await expect(menu.getBoundingClientRect().left).toBeCloseTo(trigger.getBoundingClientRect().left, 0)
    await expect(menu.getBoundingClientRect().top).toBeCloseTo(trigger.getBoundingClientRect().bottom + 4, 0)
  },
}

// colors="extended": any color for the text and the highlight, from the brand, a wide palette, the
// recent colors or a code, each said readable or not; the text sits on white paper in both themes.
export const ExtendedColors: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Une newsletter en <span style="color: #093272">bleu marine</span>, <mark data-color="#fef9c3" style="background-color: #fef9c3">surlignée</mark>.</p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Message" colors="extended" /><output data-testid="html">{{ value }}</output></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    const editable = canvasElement.querySelector<HTMLElement>('[contenteditable="true"]')!
    await waitFor(() => expect(editable).toBeTruthy())
    await userEvent.click(editable)
    await userEvent.keyboard('{Control>}a{/Control}')

    await userEvent.click(canvas.getByRole('button', { name: 'Couleur du texte' }))
    await userEvent.click(await waitFor(() => body.getByRole('button', { name: 'Rose foncé' })))
    await waitFor(() => expect(canvas.getByTestId('html').textContent).toContain('color: rgb(190, 24, 93)'))
    await waitFor(() => expect(body.queryByRole('button', { name: 'Rose foncé' })).toBeNull())
  },
}

// Table caption (RGAA 5.4) and column width from the keyboard: the "Légende et colonnes du tableau"
// button, active in a table, opens a panel; Escape closes it, Enter in the caption field saves.
export const TableCaptionAndColumns: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Planning</p><table><tbody><tr><th>Jour</th><th>Bénévole</th></tr><tr><td>Lundi</td><td>Camille MARTIN</td></tr></tbody></table>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /><output data-testid="html">{{ value }}</output></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Légende et colonnes du tableau' })
    await expect(button).toBeDisabled()

    // The caret in a cell (a click does not move it in a contenteditable, a DOM range does: ProseMirror
    // follows the document's selection).
    const cell = await waitFor(() => canvas.getByText('Camille MARTIN'))
    cell.closest<HTMLElement>('[contenteditable="true"]')!.focus()
    const range = document.createRange()
    range.setStart(cell.firstChild!, 3)
    range.collapse(true)
    document.getSelection()!.removeAllRanges()
    document.getSelection()!.addRange(range)
    await waitFor(() => expect(button).toBeEnabled())
    await userEvent.click(button)

    const caption = await waitFor(() => canvas.getByRole('textbox', { name: 'Légende du tableau' }))
    await expect(caption).toHaveFocus()
    await expect(canvas.getByRole('button', { name: 'Automatique' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Large' }))
    await userEvent.type(caption, 'Permanences de la semaine{Enter}')

    await waitFor(() => expect(canvas.getByTestId('html').textContent).toContain('<caption>Permanences de la semaine</caption>'))
    await expect(canvas.getByTestId('html').textContent).toContain('colwidth="320"')
    await expect(canvas.queryByRole('textbox', { name: 'Légende du tableau' })).toBeNull()
    await expect(canvasElement.querySelector('[contenteditable] caption')).toHaveTextContent('Permanences de la semaine')
  },
}

// What the editor writes for assistive technologies: alternative text of images, `scope` of table
// headers, names of checklist boxes, a text prefix in callouts (hidden visually), underlined links.
export const AccessibleContent: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const image = URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120"><rect width="320" height="120" fill="#2f5bea"/></svg>'], { type: 'image/svg+xml' }))
      const value = ref(`
        <p>Un <a href="https://www.oremis.fr">lien vers le site</a> dans le texte.</p>
        <img src="${image}" alt="Bandeau bleu de la formation">
        <table><tbody><tr><th>Bénévole</th><th>Mission</th></tr><tr><td>Camille MARTIN</td><td>Accueil</td></tr></tbody></table>
        <ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Préparer la salle</p></li></ul>
        <div data-callout data-variant="warning"><p>Fermé le lundi.</p></div>
        <details><summary>Pour aller plus loin</summary><div data-type="detailsContent"><p>Ressources.</p></div></details>
      `)
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await expect(canvas.getByRole('img', { name: 'Bandeau bleu de la formation' })).toBeInTheDocument()
    await expect(editable.querySelectorAll('th[scope="col"]')).toHaveLength(2)
    await expect(canvas.getByRole('checkbox', { name: 'Préparer la salle' })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Déplier la section' })).toBeInTheDocument()

    const prefix = editable.querySelector<HTMLElement>('[data-callout-prefix]')!
    await expect(prefix).toHaveTextContent('Attention :')
    await expect(prefix.getBoundingClientRect().width).toBeLessThanOrEqual(1)

    const link = canvas.getByRole('link', { name: 'lien vers le site' })
    await expect(getComputedStyle(link).textDecorationLine).toBe('underline')
  },
}

// After the upload, the editor asks for the image's alternative text (or "decorative") before
// inserting it. The play inserts one, then opens the panel again on it for the accessibility check.
export const ImageAlternativeText: Story = {
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup() {
      const value = ref('<p>Texte</p>')
      const editorRef = ref<InstanceType<typeof PrRichTextEditor> | null>(null)
      const image = URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120"><rect width="320" height="120" fill="#2f5bea"/></svg>'], { type: 'image/svg+xml' }))
      const uploadImage = async () => image

      function simulateUpload() {
        editorRef.value?.insertImageFromFile(new File(['image'], 'atelier.svg', { type: 'image/svg+xml' }))
      }

      return { value, editorRef, uploadImage, simulateUpload }
    },
    template: `
      <div class="story-column">
        <PrButton variant="secondary" @click="simulateUpload">Simuler l'envoi d'une image</PrButton>
        <PrRichTextEditor ref="editorRef" v-model="value" label="Contenu" :upload-image="uploadImage" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await userEvent.click(canvas.getByRole('button', { name: 'Simuler l\'envoi d\'une image' }))
    const altInput = await canvas.findByRole('textbox', { name: 'Texte alternatif' })
    await expect(altInput).toHaveFocus()

    await userEvent.click(canvas.getByRole('button', { name: 'Insérer l\'image' }))
    await expect(canvas.getByText('Saisissez un texte alternatif, ou cochez « Image décorative ».')).toBeVisible()
    await expect(editable.querySelector('img')).toBeNull()

    await userEvent.type(canvas.getByRole('textbox', { name: 'Légende (facultative)' }), 'Atelier du 12 mars')
    await userEvent.type(altInput, 'Atelier de sensibilisation{Enter}')
    await waitFor(() => expect(editable.querySelector('img')).toHaveAttribute('alt', 'Atelier de sensibilisation'))
    // The caption, shown under the image (and written as the figure's figcaption).
    await expect(editable.querySelector('.pr-editor-image-caption')).toHaveTextContent('Atelier du 12 mars')

    // A second upload leaves the panel open for the accessibility check.
    await userEvent.click(canvas.getByRole('button', { name: 'Simuler l\'envoi d\'une image' }))
    await canvas.findByRole('textbox', { name: 'Texte alternatif' })
  },
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Terrain de jeu.</p>')
      return { args, value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" v-bind="args" /></div>',
  }),
}

// Bullet and numbered lists keep their markers and indent, in the editor as in a read-only render.
// noinspection JSUnusedGlobalSymbols
export const Lists: Story = {
  render: () => ({
    template: `
      <div class="pr-editor-content">
        <ul><li>Premier point<ul><li>Sous-point</li></ul></li><li>Second point</li></ul>
        <ol><li>Etape un</li><li>Etape deux</li></ol>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [bullets, nested] = canvasElement.querySelectorAll('ul')
    const numbers = canvasElement.querySelector('ol')!
    await expect(getComputedStyle(bullets).listStyleType).toBe('disc')
    await expect(getComputedStyle(nested).listStyleType).toBe('circle')
    await expect(getComputedStyle(numbers).listStyleType).toBe('decimal')
    await expect(parseFloat(getComputedStyle(bullets).paddingLeft)).toBeGreaterThan(0)
  },
}

const blocksContent = `
  <h2>Journée de sensibilisation</h2>
  <p>Merci à toutes et tous pour votre venue. Voici <strong>le programme</strong> de la journée.</p>
  <ul><li><p>Accueil à 9 h</p></li><li><p>Ateliers en petits groupes</p></li></ul>
  <div data-callout data-variant="info"><p>Le repas est offert.</p></div>
`

// The Notion-like variant: "/" inserts a block, the handle (or "Options du bloc") moves it, a
// toolbar appears over selected text, and the tabs show the preview and the HTML code.
export const Blocks: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref(blocksContent)
      const uploadImage = async (file: File) => `https://picsum.photos/seed/${encodeURIComponent(file.name)}/640/360`
      return { value, uploadImage }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" variant="blocks" label="Article" :upload-image="uploadImage" /></div>',
  }),
}

// Typing "/" lists the blocks, filtered by what follows; arrows and Enter choose one. The play
// leaves the menu open for the accessibility check.
export const BlocksSlashMenu: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p></p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await userEvent.click(editable)
    await userEvent.keyboard('/tit')
    const listbox = await canvas.findByRole('listbox', { name: 'Insérer un bloc' })
    await expect(within(listbox).getAllByRole('option').map(option => option.querySelector('.pr-rich-text-editor__slash-title')?.textContent)).toEqual(['Titre', 'Sous-titre'])
    await expect(editable).toHaveFocus()
    await waitFor(() => expect(editable).toHaveAttribute('aria-activedescendant', `${listbox.id}-option-0`))

    await userEvent.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(editable.querySelector('h3')).not.toBeNull())
    await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull())

    await userEvent.keyboard('Programme{Enter}/encadré')
    const callouts = await canvas.findByRole('listbox', { name: 'Insérer un bloc' })
    await expect(within(callouts).getAllByRole('option')).toHaveLength(4)
    const box = callouts.getBoundingClientRect()
    await expect(box.left).toBeGreaterThanOrEqual(8)
    await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth - 8)
  },
}

// The keyboard alternative to dragging (WCAG 2.5.7): Alt+arrows move the current block, and the
// "Options du bloc" button opens the block menu. The play leaves the menu open.
export const BlocksKeyboard: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Premier</p><p>Deuxième</p><p>Troisième</p>')
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await userEvent.click(editable.querySelector('p')!)
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(Array.from(editable.querySelectorAll('p')).map(p => p.textContent)).toEqual(['Deuxième', 'Premier', 'Troisième']))
    await waitFor(() => expect(canvasElement.textContent).toContain('Bloc descendu'))

    const handle = canvasElement.querySelector<HTMLElement>('.pr-rich-text-editor__block-handle')!
    await expect(handle).toBeVisible()
    await expect(handle.getBoundingClientRect().width).toBeGreaterThanOrEqual(24)

    const optionsButton = canvas.getByRole('button', { name: 'Options du bloc' })
    await userEvent.click(optionsButton)
    const menu = await canvas.findByRole('menu', { name: 'Options du bloc' })
    await expect(within(menu).getByRole('menuitem', { name: /Monter/ })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(menu).not.toBeInTheDocument()
    await expect(optionsButton).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await canvas.findByRole('menu', { name: 'Options du bloc' })
  },
}

// "Écrire", "Aperçu", "Code HTML": the code is one block per line, loaded back when going back to
// "Écrire". The play ends on the preview.
export const BlocksTabs: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref(blocksContent)
      return { value }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" variant="blocks" label="Article" name="article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole('tab', { name: 'Code HTML' }))
    const code = canvas.getByRole('textbox', { name: 'Code HTML : Article' }) as HTMLTextAreaElement
    await expect(code.value.split('\n')[0]).toBe('<h2>Journée de sensibilisation</h2>')

    await userEvent.clear(code)
    await userEvent.type(code, '<h2>Nouveau titre</h2>')
    await userEvent.click(canvas.getByRole('tab', { name: 'Écrire' }))
    await waitFor(() => expect(canvasElement.querySelector('.tiptap')).toHaveFocus())
    await waitFor(() => expect(canvasElement.querySelector('.tiptap h2')).toHaveTextContent('Nouveau titre'))
    await waitFor(() => expect(canvasElement.querySelector<HTMLInputElement>('input[name="article"]')!.value).toContain('Nouveau titre'))

    const preview = canvas.getByRole('tab', { name: 'Aperçu' })
    preview.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await waitFor(() => expect(canvas.getByRole('tab', { name: 'Écrire' })).toHaveFocus())
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(preview).toHaveAttribute('aria-selected', 'true'))
    await expect(preview).toHaveFocus()
    await expect(canvas.getByRole('tabpanel', { name: 'Aperçu' })).toHaveTextContent('Nouveau titre')
  },
}

// Selecting text shows a formatting toolbar over it; Alt+F10 reaches it from the keyboard and
// Escape goes back to the text. The play leaves it shown.
export const BlocksSelectionToolbar: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Un texte à mettre en forme.</p>')
      return { value }
    },
    template: '<div class="story-column" style="padding-top: 4rem"><PrRichTextEditor v-model="value" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await userEvent.click(editable)
    await userEvent.keyboard('{Control>}a{/Control}')
    const toolbar = await canvas.findByRole('toolbar', { name: 'Mise en forme de la sélection' })
    await waitFor(() => expect(toolbar).toBeVisible())

    await userEvent.keyboard('{Alt>}{F10}{/Alt}')
    const bold = within(toolbar).getByRole('button', { name: 'Gras' })
    await expect(bold).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(editable.querySelector('strong')).not.toBeNull())
    await waitFor(() => expect(bold).toHaveAttribute('aria-pressed', 'true'))
    await waitFor(() => expect(editable).toHaveFocus())

    await userEvent.keyboard('{Alt>}{F10}{/Alt}')
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(toolbar).getByRole('button', { name: 'Italique' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(editable).toHaveFocus())
    await expect(toolbar).toBeVisible()
  },
}

// On a small phone, the toolbar over the selected text wraps and stays in the screen, wherever the text is.
export const BlocksSelectionToolbarOnSmallPhone: Story = {
  parameters: ToolbarOnSmallPhone.parameters,
  globals: ToolbarOnSmallPhone.globals,
  render: () => ({
    components: { PrRichTextEditor },
    setup: () => ({ value: ref('<p>Un texte à mettre en forme.</p>') }),
    template: '<div class="story-column" style="padding-top: 4rem"><PrRichTextEditor v-model="value" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.tiptap')!)
    await userEvent.keyboard('{Control>}a{/Control}')
    const toolbar = await canvas.findByRole('toolbar', { name: 'Mise en forme de la sélection' })
    // Placed: it is measured, then moved into the screen.
    await waitFor(() => expect(toolbar.style.left).not.toBe(''))
    const box = toolbar.getBoundingClientRect()
    await expect(box.left).toBeGreaterThanOrEqual(0)
    await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
}

// An app's own block: a tiptap node (`extensions`) and its entry in the "/" menu (`slashItems`),
// listed after the editor's blocks under its group.
const Banner = Node.create({
  name: 'banner',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'section[data-banner]' }],
  renderHTML: () => ['section', { 'data-banner': '', 'style': 'padding: 1rem; border-radius: 0.5rem; background: var(--pr-color-surface-subtle); font-weight: 700' }, 0],
})

export const BlocksCustomBlock: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<section data-banner="">Bienvenue sur le site</section><p></p>')
      const extensions = [Banner]
      const slashItems: PrRichTextEditorSlashItem[] = [{
        title: 'Bannière',
        hint: 'Un grand bandeau d\'accueil',
        icon: PanelTop,
        keywords: 'banniere bandeau accueil',
        group: 'Mise en page',
        command: editor => editor.chain().focus().setNode('banner').run(),
      }]
      return { value, extensions, slashItems }
    },
    template: `
      <div class="story-column">
        <PrRichTextEditor v-model="value" variant="blocks" label="Page d'accueil" :extensions="extensions" :slash-items="slashItems" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!
    await expect(editable.querySelector('section[data-banner]')).toHaveTextContent('Bienvenue sur le site')

    await userEvent.click(editable.querySelector('p')!)
    await userEvent.keyboard('/bandeau')
    const listbox = await canvas.findByRole('listbox', { name: 'Insérer un bloc' })
    await expect(within(listbox).getByRole('group', { name: 'Mise en page' })).toBeInTheDocument()
    await userEvent.keyboard('{Enter}Nos actions')
    await waitFor(() => expect(editable.querySelectorAll('section[data-banner]')).toHaveLength(2))

    // Left open, short enough not to scroll, for the accessibility check.
    await userEvent.keyboard('{Enter}/ban')
    await canvas.findByRole('listbox', { name: 'Insérer un bloc' })
  },
}

// iOS zooms into the page when a field under 16 px takes the focus.
export const SourceTouchFontSize: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    template: '<div class="story-column"><PrRichTextEditor model-value="<p>Bonjour</p>" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('tab', { name: 'Code HTML' }))
    await withMediaRules('(pointer: coarse)', async () => {
      const field = canvasElement.querySelector('.pr-rich-text-editor__source-field')!
      await expect(Number.parseFloat(getComputedStyle(field).fontSize)).toBeGreaterThanOrEqual(16)
    })
  },
}

// The description is written, the form is sent without « Insérer l'image »: the image goes with the text.
export const ImageSentWithTheForm: Story = {
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup() {
      const uploadImage = async () => 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='
      const sent = ref('')
      const submit = (event: Event) => {
        sent.value = String(new FormData(event.target as HTMLFormElement).get('body'))
      }
      return { uploadImage, sent, submit }
    },
    template: `
      <form class="story-column" @submit.prevent="submit">
        <PrRichTextEditor model-value="<p>Bonjour</p>" name="body" label="Contenu" :upload-image="uploadImage" />
        <PrButton type="submit">Enregistrer</PrButton>
        <output data-testid="sent">{{ sent }}</output>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    canvasElement.querySelector('.tiptap')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    const alt = await canvas.findByRole('textbox', { name: /Texte alternatif/ })
    const submit = canvas.getByRole('button', { name: 'Enregistrer' })

    await userEvent.click(submit)
    await expect(canvas.getByTestId('sent')).toBeEmptyDOMElement()

    await userEvent.type(alt, 'Le planning')
    await userEvent.click(submit)
    await waitFor(() => expect(canvas.getByTestId('sent')).toHaveTextContent('alt="Le planning"'))
    await expect(submit).toHaveFocus()
  },
}

// Sent from the bottom of a long text: the browser brings the empty field back, under the toolbar stuck to
// the top, not behind it.
export const ImageToDescribeUnderTheToolbar: Story = {
  parameters: ToolbarOnComputer.parameters,
  globals: ToolbarOnComputer.globals,
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup: () => ({ text: longText.repeat(3), uploadImage: async () => 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=' }),
    template: `
      <form @submit.prevent>
        <PrRichTextEditor :model-value="text" name="body" label="Contenu" :upload-image="uploadImage" />
        <PrButton type="submit">Enregistrer</PrButton>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    canvasElement.querySelector('.tiptap')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    const alt = await canvas.findByRole('textbox', { name: /Texte alternatif/ })
    const submit = canvas.getByRole('button', { name: 'Enregistrer' })
    submit.focus()
    submit.scrollIntoView({ block: 'end' })
    await expect(alt.getBoundingClientRect().bottom).toBeLessThan(0)

    await userEvent.click(submit)
    await waitFor(() => expect(alt).toHaveFocus())
    // The field and its label.
    const toolbar = canvas.getByRole('toolbar').getBoundingClientRect()
    await waitFor(() => expect(alt.closest('.pr-input')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(toolbar.bottom))
    await expect(alt.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
  },
}

// The same when the upload ends on another tab: the toolbar, hidden there, had no height to measure.
export const ImageUploadedOnAnotherTab: Story = {
  parameters: ToolbarOnComputer.parameters,
  globals: ToolbarOnComputer.globals,
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup() {
      const finish = ref<((url: string) => void) | null>(null)
      const uploadImage = () => new Promise<string>((resolve) => { finish.value = resolve })
      return { text: longText.repeat(3), uploadImage, finish }
    },
    template: `
      <form @submit.prevent>
        <PrButton :disabled="!finish" @click="finish('data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=')">Terminer l'envoi</PrButton>
        <PrRichTextEditor :model-value="text" variant="blocks" name="body" label="Contenu" :upload-image="uploadImage" />
        <PrButton type="submit">Enregistrer</PrButton>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    canvasElement.querySelector('.tiptap')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    const finish = canvas.getByRole('button', { name: 'Terminer l\'envoi' })
    await waitFor(() => expect(finish).toBeEnabled())
    await userEvent.click(canvas.getByRole('tab', { name: 'Aperçu' }))
    await userEvent.click(finish)
    const alt = await canvas.findByRole('textbox', { name: /Texte alternatif/, hidden: true })
    await userEvent.click(canvas.getByRole('tab', { name: 'Écrire' }))
    await waitFor(() => expect(alt).toBeVisible())

    const submit = canvas.getByRole('button', { name: 'Enregistrer' })
    submit.focus()
    submit.scrollIntoView({ block: 'end' })
    await expect(alt.getBoundingClientRect().bottom).toBeLessThan(0)
    await userEvent.click(submit)
    await waitFor(() => expect(alt).toHaveFocus())
    const toolbar = canvas.getByRole('toolbar').getBoundingClientRect()
    await waitFor(() => expect(alt.closest('.pr-input')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(toolbar.bottom))
    await expect(alt.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
  },
}

// Sent from « Code HTML » with the image not described: the browser cannot point at a field hidden by the tab.
export const ImageToDescribeFromAnotherTab: Story = {
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup() {
      const uploadImage = async () => 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='
      const sent = ref(false)
      return { uploadImage, sent }
    },
    template: `
      <form class="story-column" @submit.prevent="sent = true">
        <PrRichTextEditor model-value="<p>Bonjour</p>" variant="blocks" name="body" label="Contenu" :upload-image="uploadImage" />
        <PrButton type="submit">Enregistrer</PrButton>
        <output data-testid="sent">{{ sent ? 'Envoyé' : '' }}</output>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    canvasElement.querySelector('.tiptap')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    const alt = await canvas.findByRole('textbox', { name: /Texte alternatif/ })

    await userEvent.click(canvas.getByRole('tab', { name: 'Code HTML' }))
    await expect(alt).not.toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => expect(alt).toHaveFocus())
    await expect(canvas.getByText(/Saisissez un texte alternatif/)).toBeVisible()
    await expect(canvas.getByTestId('sent')).toBeEmptyDOMElement()
  },
}

// The form is sent while the image is still uploading: it waits, and the editor says why.
export const FormSentDuringAnUpload: Story = {
  render: () => ({
    components: { PrButton, PrRichTextEditor },
    setup() {
      const uploading = ref<((url: string) => void) | null>(null)
      const uploadImage = () => new Promise<string>((resolve) => { uploading.value = resolve })
      const finish = () => uploading.value?.('data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=')
      const sent = ref(false)
      return { uploadImage, uploading, finish, sent }
    },
    template: `
      <form class="story-column" @submit.prevent="sent = true">
        <PrRichTextEditor model-value="<p>Bonjour</p>" name="body" label="Contenu" :upload-image="uploadImage" />
        <PrButton type="submit">Enregistrer</PrButton>
        <PrButton variant="ghost" :disabled="!uploading" @click="finish">Terminer l'envoi</PrButton>
        <output data-testid="sent">{{ sent ? 'Envoyé' : '' }}</output>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File(['x'], 'capture.png', { type: 'image/png' }))
    canvasElement.querySelector('.tiptap')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    const finish = canvas.getByRole('button', { name: 'Terminer l\'envoi' })
    await waitFor(() => expect(finish).toBeEnabled())

    await userEvent.click(canvas.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(canvas.getByRole('alert')).toBeVisible())
    await expect(canvas.getByRole('alert')).toHaveTextContent('Votre image est encore en cours d\'envoi')
    await expect(canvas.getByTestId('sent')).toBeEmptyDOMElement()

    await userEvent.click(finish)
    await canvas.findByRole('textbox', { name: /Texte alternatif/ })
    await expect(canvas.queryByRole('alert')).toBeNull()
  },
}

// "/zzz" matches nothing: said to screen readers, and the menu closes when Tab leaves the text.
export const BlocksSlashMenuLeft: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    template: '<div class="story-column"><PrRichTextEditor model-value="<p></p>" variant="blocks" label="Article" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const editable = canvasElement.querySelector<HTMLElement>('.tiptap')!

    await userEvent.click(editable)
    await userEvent.keyboard('/zzz')
    await expect(await canvas.findByRole('listbox')).toHaveTextContent('Aucun bloc ne correspond')
    await waitFor(() => expect(canvas.getAllByRole('status')[0]).toHaveTextContent('Aucun bloc ne correspond'))

    await userEvent.tab()
    await expect(editable).not.toHaveFocus()
    await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull())

    // Back in the text, it stays closed (as after Escape) until another "/".
    await userEvent.click(editable)
    await expect(editable).toHaveFocus()
    await expect(canvas.queryByRole('listbox')).toBeNull()
  },
}

// The colors of the code arrive after the editor: they do not change the text.
export const CodeColors: Story = {
  render: () => ({
    components: { PrRichTextEditor },
    setup() {
      const value = ref('<p>Bonjour 😀 <span data-name="tada" data-type="emoji">🎉</span></p><pre><code class="language-php">$name = \'Camille\';</code></pre>')
      const changes = ref(0)
      return { value, changes }
    },
    template: '<div class="story-column"><PrRichTextEditor v-model="value" label="Contenu" @update:model-value="changes++" /><output data-testid="changes">{{ changes }}</output></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvasElement.querySelector('.tiptap .hljs-string')).toHaveTextContent('\'Camille\''), { timeout: 10_000 })
    await expect(canvasElement.querySelector('.tiptap [data-name="tada"]')).toHaveTextContent('🎉')
    await expect(canvas.getByTestId('changes')).toHaveTextContent('0')
  },
}
