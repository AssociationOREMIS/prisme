import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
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
