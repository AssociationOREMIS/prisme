import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { reactive, ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrInput } from '../../../../components/atoms/Input'
import { PrFileUpload } from '../../../../components/molecules/FileUpload'
import '../../../stories.css'

const pdf = (name: string, size = 1024) => new File([new Uint8Array(size)], name, { type: 'application/pdf' })
// Drops files on the zone as a mouse drag does.
function drop(target: HTMLElement, files: File[]) {
  const dataTransfer = new DataTransfer()
  for (const file of files) dataTransfer.items.add(file)
  target.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }))
}
const fileInput = (canvasElement: HTMLElement) => canvasElement.querySelector('input[type="file"]') as HTMLInputElement

const meta = {
  title: 'Forms/FileUpload',
  component: PrFileUpload,
  tags: ['autodocs'],
  args: {
    label: 'Pièces justificatives',
    hint: '',
    error: '',
    multiple: false,
    accept: '',
    disabled: false,
  },
} satisfies Meta<typeof PrFileUpload>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])
      return { args, files }
    },
    template: '<div class="story-column"><PrFileUpload v-model="files" v-bind="args" /></div>',
  }),
}

export const Multiple: Story = {
  render: () => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])
      return { files }
    },
    template: `
      <div class="story-column">
        <PrFileUpload
          v-model="files"
          label="Documents (multiple)"
          multiple
          accept=".pdf,.docx"
          :max-size="5 * 1024 * 1024"
          :max-files="3"
          hint="PDF ou Word, max 5 Mo, jusqu'à 3 fichiers"
        />
        <output data-testid="value">{{ files.map(file => file.name).join(',') }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const input = fileInput(canvasElement)
    const value = canvas.getByTestId('value')
    const dropzone = canvas.getByRole('button', { name: /^Glisser-déposer ou choisir un fichier PDF, DOCX · 5,0 Mo maximum$/ })
    // The input does not filter by `accept` here, so the component's own check is what is tested.
    const user = userEvent.setup({ applyAccept: false })

    await step('Tab reaches the drop zone, Enter and Space open the file picker', async () => {
      await expect(dropzone).toHaveAccessibleDescription(/Documents \(multiple\).*PDF ou Word/)
      const picker = fn((event: Event) => event.preventDefault())
      input.addEventListener('click', picker)
      ;(document.activeElement as HTMLElement | null)?.blur()
      await userEvent.tab()
      await expect(dropzone).toHaveFocus()
      await userEvent.keyboard('{Enter}')
      await userEvent.keyboard(' ')
      await expect(picker).toHaveBeenCalledTimes(2)
      input.removeEventListener('click', picker)
    })

    await step('Picked files are listed', async () => {
      await user.upload(input, [pdf('statuts.pdf'), new File(['x'], 'rib.docx')])
      await waitFor(() => expect(value).toHaveTextContent('statuts.pdf,rib.docx'))
      const list = canvasElement.querySelector('.pr-file-upload__list') as HTMLElement
      await expect(within(list).getAllByRole('listitem')).toHaveLength(2)
      await expect(within(list).getByText('statuts.pdf')).toBeVisible()
      await expect(within(list).getByText('1,0 Ko')).toBeVisible()
    })

    await step('A wrong type, a file too large and one file too many are refused with a reason', async () => {
      await user.upload(input, [new File(['x'], 'photo.png', { type: 'image/png' }), pdf('scan.pdf', 6 * 1024 * 1024)])
      await expect(await canvas.findByText('photo.png refusé : Type de fichier non accepté')).toBeVisible()
      await expect(canvas.getByText(/^scan\.pdf refusé : Taille maximale dépassée \(5,0\sMo\)$/)).toBeVisible()
      await expect(value).toHaveTextContent('statuts.pdf,rib.docx')

      // Room for one more file only: the second one is refused.
      await user.upload(input, [pdf('budget.pdf'), pdf('bilan.pdf')])
      await waitFor(() => expect(value).toHaveTextContent('statuts.pdf,rib.docx,budget.pdf'))
      await expect(canvas.getByText('bilan.pdf refusé : Nombre maximum de fichiers atteint (3)')).toBeVisible()
    })

    await step('A file is removed from the keyboard, the focus goes to the next file', async () => {
      // upload() leaves the focus on the hidden input: start again from the drop zone.
      dropzone.focus()
      await userEvent.tab()
      await expect(canvas.getByRole('button', { name: 'Supprimer statuts.pdf' })).toHaveFocus()
      await userEvent.tab()
      await expect(canvas.getByRole('button', { name: 'Supprimer rib.docx' })).toHaveFocus()
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(value).toHaveTextContent('statuts.pdf,budget.pdf'))
      // Announced in the polite status region, after a short delay.
      await expect(await canvas.findByText('rib.docx supprimé')).toHaveAttribute('role', 'status')
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Supprimer budget.pdf' })).toHaveFocus())
    })

    await step('Removing the last file moves the focus to the previous one, then to the drop zone', async () => {
      await userEvent.keyboard(' ')
      await waitFor(() => expect(value).toHaveTextContent('statuts.pdf'))
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Supprimer statuts.pdf' })).toHaveFocus())
      await userEvent.click(canvas.getByRole('button', { name: 'Supprimer statuts.pdf' }))
      await waitFor(() => expect(value).toBeEmptyDOMElement())
      await expect(canvasElement.querySelector('.pr-file-upload__list')).toBeNull()
      await waitFor(() => expect(dropzone).toHaveFocus())
    })
  },
}

/** In a Blade form, without v-model: files picked over several picks are all posted, a removed one is not. */
export const InANativeForm: Story = {
  render: () => ({
    components: { PrFileUpload },
    template: `
      <form data-testid="form" class="story-column" @submit.prevent>
        <PrFileUpload label="Pièces justificatives" name="documents[]" multiple />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    const dropzone = canvas.getByRole('button', { name: 'Glisser-déposer ou choisir un fichier' })
    const posted = () => new FormData(form).getAll('documents[]').map(file => (file as File).name)

    // Dropped, not upload(): user-event mocks the input's `files` with a getter only, so the
    // component could not write the whole list back into it and FormData would see nothing.
    drop(dropzone, [pdf('statuts.pdf')])
    drop(dropzone, [pdf('budget.pdf')])
    await waitFor(() => expect(posted()).toEqual(['statuts.pdf', 'budget.pdf']))

    await userEvent.click(canvas.getByRole('button', { name: 'Supprimer statuts.pdf' }))
    await waitFor(() => expect(posted()).toEqual(['budget.pdf']))
  },
}

export const States: Story = {
  render: () => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])
      return { files }
    },
    template: `
      <div class="story-column">
        <PrFileUpload v-model="files" label="Par défaut" />
        <PrFileUpload v-model="files" label="Avec erreur" error="Le fichier dépasse la taille autorisée." />
        <PrFileUpload v-model="files" label="Désactivé" disabled hint="Dépôt de fichiers fermé" />
      </div>
    `,
  }),
}

export const WithUpload: Story = {
  render: () => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])

      // Simulates a real backend call: progress ticks over ~1s, and any file
      // whose name contains "fail" rejects like a Laravel 422 response would.
      function upload(file: File, onProgress: (percent: number) => void) {
        return new Promise<void>((resolve, reject) => {
          let percent = 0
          const interval = setInterval(() => {
            percent += 20
            onProgress(percent)
            if (percent >= 100) {
              clearInterval(interval)
              if (file.name.includes('fail')) {
                reject({ response: { data: { errors: { file: ['Ce fichier est corrompu.'] } } } })
              }
              else {
                resolve()
              }
            }
          }, 200)
        })
      }

      return { files, upload }
    },
    template: `
      <div class="story-column">
        <PrFileUpload v-model="files" label="Documents" multiple :upload="upload" hint="Nommez un fichier avec 'fail' pour simuler une erreur serveur" />
      </div>
    `,
  }),
}

// A small SVG drawing, read by the browser like a photo: real thumbnails without image files.
const drawing = (name: string, color: string) => new File(
  [`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120"><rect width="160" height="120" fill="${color}"/><circle cx="80" cy="60" r="30" fill="#fff"/></svg>`],
  name,
  { type: 'image/svg+xml' },
)

/** Thumbnails before images, an icon of its type before any other file. */
export const Previews: Story = {
  render: () => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([drawing('plan-du-college.svg', '#2f5bea'), pdf('compte-rendu.pdf'), new File(['x'], 'temoignage.mp4', { type: 'video/mp4' })])
      return { files }
    },
    template: '<div class="story-column"><PrFileUpload v-model="files" label="Pièces du dossier" multiple previews /></div>',
  }),
}

interface ImageDetails {
  caption: string
  alt: string
}

/**
 * The gallery of a case study: thumbnails, a new order, and for each image a caption and a required
 * alternative text, posted as `images[0][caption]`, `images[0][alt]`... in the files' order.
 */
const galleryRender = (width?: string) => () => ({
  components: { PrButton, PrFileUpload, PrInput },
  setup() {
    const images = ref<File[]>([])
    // One entry per File, created on first use. A WeakMap: a removed image takes its texts with it.
    const store = new WeakMap<File, ImageDetails>()
    const details = (file: File): ImageDetails => {
      let entry = store.get(file)
      if (!entry) {
        entry = reactive({ caption: '', alt: '' })
        store.set(file, entry)
      }
      return entry
    }
    const submitted = ref(false)
    const altError = (file: File) => (submitted.value && !details(file).alt.trim() ? `Saisissez le texte alternatif de ${file.name}.` : undefined)
    return { images, details, submitted, altError, width }
  },
  template: `
    <form class="story-column" data-testid="form" novalidate :style="width ? { width } : undefined" @submit.prevent="submitted = true">
      <PrFileUpload
        v-model="images"
        label="Images de l'étude de cas"
        name="fichiers[]"
        multiple
        accept="image/*"
        previews
        sortable
        hint="Captures fictives, plans... L'ordre est celui de la galerie."
      >
        <template #file="{ file, index }">
          <PrInput
            v-model="details(file).caption"
            label="Légende"
            :name="'images[' + index + '][caption]'"
          />
          <PrInput
            v-model="details(file).alt"
            label="Texte alternatif"
            :name="'images[' + index + '][alt]'"
            required
            hint="Ce que l'image apporte, pour qui ne la voit pas."
            :error="altError(file)"
          />
        </template>
      </PrFileUpload>
      <output data-testid="value">{{ images.map(file => file.name).join(',') }}</output>
      <PrButton type="submit">Enregistrer</PrButton>
    </form>
  `,
})

export const Gallery: Story = {
  render: galleryRender(),
}

/** Two images picked, their thumbnails, a new order from the keyboard, then the alternative texts. */
export const Interaction: Story = {
  render: galleryRender(),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const value = canvas.getByTestId('value')
    const form = canvas.getByTestId('form') as HTMLFormElement

    await step('Two images are picked and shown as thumbnails', async () => {
      await userEvent.upload(fileInput(canvasElement), [drawing('plan-du-college.svg', '#2f5bea'), drawing('capture-messagerie.svg', '#c2410c')])
      await waitFor(() => expect(value).toHaveTextContent('plan-du-college.svg,capture-messagerie.svg'))
      const thumbnails = Array.from(canvasElement.querySelectorAll<HTMLImageElement>('.pr-file-upload__thumbnail'))
      await expect(thumbnails).toHaveLength(2)
      for (const thumbnail of thumbnails) {
        await expect(thumbnail).toHaveAttribute('alt', '')
        await expect(thumbnail.src).toMatch(/^blob:/)
        await waitFor(() => expect(thumbnail.naturalWidth).toBeGreaterThan(0))
      }
      await expect(canvas.getByRole('list', { name: "Fichiers choisis : Images de l'étude de cas" })).toBeVisible()
    })

    await step('The second image moves up with the keyboard, and it is announced', async () => {
      const grip = canvas.getByRole('button', { name: 'Déplacer capture-messagerie.svg' })
      grip.focus()
      await userEvent.keyboard(' ')
      await userEvent.keyboard('{ArrowUp}')
      await userEvent.keyboard(' ')
      await waitFor(() => expect(value).toHaveTextContent('capture-messagerie.svg,plan-du-college.svg'))
      await expect(await canvas.findByText('Déplacement terminé : capture-messagerie.svg, position 1 sur 2.')).toHaveAttribute('role', 'status')
    })

    await step('Saving without alternative texts shows an error on each', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Enregistrer' }))
      await expect(await canvas.findByText('Saisissez le texte alternatif de capture-messagerie.svg.')).toBeVisible()
      await expect(canvas.getByText('Saisissez le texte alternatif de plan-du-college.svg.')).toBeVisible()
    })

    await step('The fields of each image are named by its file and posted in the new order', async () => {
      const first = canvas.getByRole('group', { name: 'capture-messagerie.svg' })
      const alt = within(first).getByRole('textbox', { name: /Texte alternatif/ })
      await expect(alt).toHaveAttribute('name', 'images[0][alt]')
      await userEvent.type(alt, 'Message moqueur envoyé à un élève sur la messagerie du collège')
      await userEvent.type(within(first).getByRole('textbox', { name: 'Légende' }), 'Capture fictive')
      await waitFor(() => expect(canvas.queryByText('Saisissez le texte alternatif de capture-messagerie.svg.')).toBeNull())

      const second = canvas.getByRole('group', { name: 'plan-du-college.svg' })
      await userEvent.type(within(second).getByRole('textbox', { name: /Texte alternatif/ }), 'Plan du collège, la cour et le préau')
      const posted = new FormData(form)
      await expect(posted.get('images[0][alt]')).toBe('Message moqueur envoyé à un élève sur la messagerie du collège')
      await expect(posted.get('images[0][caption]')).toBe('Capture fictive')
      await expect(posted.get('images[1][alt]')).toBe('Plan du collège, la cour et le préau')
    })
  },
}

/** In a 288px column (a 320px screen with its margins): no sideways scroll, 44px buttons. */
export const GalleryAt320px: Story = {
  render: galleryRender('288px'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.upload(fileInput(canvasElement), [drawing('un-nom-de-fichier-plutot-long-pour-la-galerie.svg', '#2f5bea'), drawing('b.svg', '#15803d')])
    await waitFor(() => expect(canvasElement.querySelectorAll('.pr-file-upload__thumbnail')).toHaveLength(2))
    const form = canvas.getByTestId('form')
    await expect(form.scrollWidth).toBeLessThanOrEqual(form.clientWidth)
    for (const element of Array.from(form.querySelectorAll<HTMLElement>('*'))) {
      await expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(form.getBoundingClientRect().right + 0.5)
    }
    const buttons = [
      canvas.getByRole('button', { name: 'Déplacer b.svg' }),
      canvas.getByRole('button', { name: 'Monter b.svg' }),
      canvas.getByRole('button', { name: 'Descendre b.svg' }),
      canvas.getByRole('button', { name: 'Supprimer b.svg' }),
    ]
    for (const button of buttons) {
      const { width, height } = button.getBoundingClientRect()
      await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
    }
  },
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])
      return { args, files }
    },
    template: '<div class="story-column"><PrFileUpload v-model="files" v-bind="args" /></div>',
  }),
}

// A long file name on a small phone is cut, and the button that removes the file stays on the screen.
export const LongNameOnPhone: Story = {
  parameters: { viewport: { options: { smallPhone: { name: 'Small phone', styles: { width: '320px', height: '568px' } } } } },
  globals: { viewport: { value: 'smallPhone' } },
  play: async ({ canvasElement }) => {
    await userEvent.upload(fileInput(canvasElement), pdf('extrait-de-casier-judiciaire-bulletin-numero-3.pdf'))
    const remove = await within(canvasElement).findByRole('button', { name: /^Supprimer extrait/ })
    await expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth)
  },
}

// « Réessayer » keeps the focus of the click. The person goes on to the rest of the form meanwhile:
// the end of the upload moves the focus to the file's name without bringing the page back up.
export const RetryKeepsScroll: Story = {
  render: () => ({
    components: { PrFileUpload },
    setup() {
      const files = ref<File[]>([])
      let attempts = 0
      const upload = () => new Promise<void>((resolve, reject) => {
        attempts += 1
        if (attempts === 1) reject(new Error('Coupure'))
        else setTimeout(resolve, 400)
      })
      return { files, upload }
    },
    template: '<div class="story-column" style="min-height: 3000px"><PrFileUpload v-model="files" label="Justificatif" :upload="upload" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.upload(fileInput(canvasElement), pdf('justificatif.pdf'))
    const retry = await canvas.findByRole('button', { name: /^Réessayer/ })
    await userEvent.click(retry)
    await expect(retry).toHaveFocus()
    window.scrollTo({ top: 1500, behavior: 'instant' })
    await expect(window.scrollY).toBe(1500)
    await waitFor(() => expect(canvas.getByText('justificatif.pdf')).toHaveFocus())
    await expect(window.scrollY).toBe(1500)
    window.scrollTo({ top: 0, behavior: 'instant' })

    // The outline of the name stays off the text of the size, just under it.
    const name = canvas.getByText('justificatif.pdf')
    const { outlineOffset, outlineWidth } = getComputedStyle(name)
    const size = document.createRange()
    size.selectNodeContents(name.nextElementSibling!)
    const outlineBottom = name.getBoundingClientRect().bottom + parseFloat(outlineOffset) + parseFloat(outlineWidth)
    await expect(outlineBottom - size.getBoundingClientRect().top).toBeLessThanOrEqual(2)
  },
}
