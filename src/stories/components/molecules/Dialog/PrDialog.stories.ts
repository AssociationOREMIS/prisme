import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrInput } from '../../../../components/atoms/Input'
import { PrSlider } from '../../../../components/atoms/Slider'
import { PrTextarea } from '../../../../components/atoms/Textarea'
import { PrColorPicker } from '../../../../components/molecules/ColorPicker'
import { PrCombobox } from '../../../../components/molecules/Combobox'
import { PrRadioGroup } from '../../../../components/molecules/RadioGroup'
import { PrPopover } from '../../../../components/molecules/Popover'
import { PrSelect } from '../../../../components/molecules/Select'
import { PrDialog } from '../../../../components/molecules/Dialog'
import '../../../stories.css'

const meta = {
  title: 'Overlays/Dialog',
  component: PrDialog,
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl', 'full'],
    },
  },
  args: {
    size: 'md',
    title: 'Modifier le dossier',
    description: 'Mettez a jour les informations principales.',
  },
} satisfies Meta<typeof PrDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrDialog, PrInput },
    setup() {
      return { args }
    },
    template: `
      <PrDialog v-bind="args">
        <template #trigger>
          <PrButton>Ouvrir</PrButton>
        </template>
        <div class="story-column">
          <PrInput label="Nom" model-value="Dossier operationnel" />
          <PrInput label="Responsable" model-value="OREMIS" />
        </div>
        <template #footer>
          <PrButton variant="secondary">Annuler</PrButton>
          <PrButton>Enregistrer</PrButton>
        </template>
      </PrDialog>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Ouvrir' }))

    const dialog = await screen.findByRole('dialog')
    await expect(within(dialog).getByText('Modifier le dossier')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
}

export const LongScrollableContent: Story = {
  render: () => ({
    components: { PrButton, PrDialog },
    setup() {
      const paragraphs = Array.from({ length: 20 }, (_, i) => i + 1)
      return { paragraphs }
    },
    template: `
      <PrDialog title="Conditions d'utilisation" description="Merci de lire l'integralite du document avant d'accepter.">
        <template #trigger>
          <PrButton>Ouvrir un contenu long</PrButton>
        </template>
        <div class="story-column">
          <p v-for="n in paragraphs" :key="n" class="story-muted">
            Paragraphe {{ n }} — le contenu de la modale depasse la hauteur visible de l'ecran, le corps doit rester scrollable independamment de l'entete et du pied de page.
          </p>
        </div>
        <template #footer>
          <PrButton variant="secondary">Refuser</PrButton>
          <PrButton>Accepter</PrButton>
        </template>
      </PrDialog>
    `,
  }),
}

// The whole screen of a phone, nearly all of a wider one: a document or an image to look at closely.
export const FullSize: Story = {
  args: { size: 'full', title: 'Dossier de l\'etude de cas', description: undefined },
  render: (args) => ({
    components: { PrButton, PrDialog },
    setup() {
      const paragraphs = Array.from({ length: 30 }, (_, i) => i + 1)
      return { args, paragraphs }
    },
    template: `
      <PrDialog v-bind="args">
        <template #trigger>
          <PrButton>Ouvrir en plein ecran</PrButton>
        </template>
        <div class="story-column">
          <p v-for="n in paragraphs" :key="n" class="story-muted">
            Paragraphe {{ n }} : le corps defile, l'en-tete reste en place.
          </p>
        </div>
      </PrDialog>
    `,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Ouvrir en plein ecran' }))
    const dialog = await screen.findByRole('dialog', { name: 'Dossier de l\'etude de cas' })
    const rect = dialog.getBoundingClientRect()
    // Nearly the whole window, whatever its width.
    await expect(rect.height).toBeGreaterThan(window.innerHeight * 0.8)
    await expect(rect.width).toBeGreaterThan(window.innerWidth * 0.8)
    const body = dialog.querySelector<HTMLElement>('.pr-dialog__body')!
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
}

// A click beside the dialog closes it until a field was changed: what was typed or chosen is not lost.
export const KeptOpenOnceEdited: Story = {
  args: { title: 'Rejeter le recu', description: undefined },
  render: (args) => ({
    components: { PrButton, PrCombobox, PrDialog, PrInput, PrSelect, PrSlider },
    setup() {
      const options = [{ label: 'Date manquante', value: 'date' }, { label: 'Montant illisible', value: 'amount' }]
      return { args, options }
    },
    template: `
      <PrDialog v-bind="args">
        <template #trigger>
          <PrButton>Rejeter</PrButton>
        </template>
        <div class="story-column">
          <PrSelect label="Raison" :options="options" />
          <PrCombobox label="Autre raison" :options="options" />
          <PrSlider label="Urgence" :default-value="20" />
          <PrInput label="Motif" />
        </div>
      </PrDialog>
    `,
  }),
  play: async ({ canvasElement }) => {
    // Outside the dialog the page takes no pointer events: the click lands on the overlay.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const clickOutside = () => user.click(document.querySelector('.pr-dialog__overlay')!)
    const open = async () => {
      await user.click(within(canvasElement).getByRole('button', { name: 'Rejeter' }))
      const dialog = await screen.findByRole('dialog')
      // reka-ui listens to the document one task after the opening.
      await new Promise(resolve => setTimeout(resolve, 50))
      return dialog
    }
    const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const optionsClosed = () => waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())

    // Untouched, or a list opened and closed without a choice.
    let dialog = await open()
    await user.click(within(dialog).getByRole('combobox', { name: 'Raison' }))
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')
    await optionsClosed()
    await clickOutside()
    await closed()

    const changes = [
      async () => {
        await user.click(within(dialog).getByRole('combobox', { name: 'Raison' }))
        await user.click(await screen.findByRole('option', { name: 'Date manquante' }))
        await optionsClosed()
      },
      async () => {
        await user.click(within(dialog).getByRole('combobox', { name: 'Autre raison' }))
        await user.keyboard('{ArrowDown}')
        await user.click(await screen.findByRole('option', { name: 'Montant illisible' }))
        await optionsClosed()
      },
      async () => {
        within(dialog).getByRole('slider').focus()
        await user.keyboard('{ArrowRight}')
      },
      async () => {
        await user.type(within(dialog).getByRole('textbox', { name: 'Motif' }), 'Illisible')
      },
    ]
    for (const change of changes) {
      dialog = await open()
      await change()
      await clickOutside()
      // Longer than the closing animation.
      await new Promise(resolve => setTimeout(resolve, 300))
      await expect(screen.getByRole('dialog')).toBeInTheDocument()
      await user.keyboard('{Escape}')
      await closed()
    }
  },
}

// A color picked in a popover counts too, and a form that was sent has nothing left to lose.
export const PopoverAndSentForm: Story = {
  args: { title: 'Modifier le bouton', description: undefined },
  render: (args) => ({
    components: { PrButton, PrColorPicker, PrDialog, PrInput, PrPopover },
    setup() {
      const color = ref<string | null>('#ffffff')
      const colorOpen = ref(false)
      const sent = ref(false)
      return { args, color, colorOpen, sent }
    },
    template: `
      <PrDialog v-bind="args" @update:open="sent = false">
        <template #trigger>
          <PrButton>Modifier</PrButton>
        </template>
        <p v-if="sent">Bouton enregistre</p>
        <form v-else class="story-column" @submit.prevent="sent = true">
          <PrPopover v-model:open="colorOpen" title="Couleur">
            <template #trigger><PrButton type="button" variant="secondary">Couleur {{ color }}</PrButton></template>
            <PrColorPicker v-model="color" label="Couleur" :allow-none="false" @pick="colorOpen = false" />
          </PrPopover>
          <PrInput label="Texte" />
          <PrButton type="submit">Enregistrer</PrButton>
        </form>
      </PrDialog>
    `,
  }),
  play: async ({ canvasElement }) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const clickOutside = () => user.click(document.querySelector('.pr-dialog__overlay')!)
    await user.click(within(canvasElement).getByRole('button', { name: 'Modifier' }))
    const dialog = await screen.findByRole('dialog', { name: 'Modifier le bouton' })
    // reka-ui listens to the document one task after the opening.
    await new Promise(resolve => setTimeout(resolve, 50))

    await user.click(within(dialog).getByRole('button', { name: /Couleur/ }))
    await waitFor(() => expect(document.querySelector('.pr-popover')).toBeVisible())
    await user.click(document.querySelector('.pr-color-picker__swatch[aria-pressed="false"]')!)
    await waitFor(() => expect(document.querySelector('.pr-popover')).toBeNull())
    await clickOutside()
    // Longer than the closing animation.
    await new Promise(resolve => setTimeout(resolve, 300))
    await expect(dialog).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    await within(dialog).findByText('Bouton enregistre')
    await clickOutside()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
}

/** The text of the browser at 200 % (a 32 px root) for one story. */
function largeText() {
  document.documentElement.style.fontSize = '32px'
  return () => { document.documentElement.style.fontSize = '' }
}

const cancelStudy: Story['render'] = args => ({
  components: { PrButton, PrDialog, PrTextarea },
  setup: () => ({ args }),
  template: `
    <PrDialog v-bind="args" default-open>
      <template #trigger><PrButton>Ouvrir</PrButton></template>
      <PrTextarea label="Motif" />
      <template #footer>
        <PrButton variant="secondary">Retour</PrButton>
        <PrButton variant="danger">Annuler cette étude de cas</PrButton>
      </template>
    </PrDialog>
  `,
})
const cancelStudyArgs = {
  title: 'Annuler cette étude de cas ?',
  description: 'Camille MARTIN ne pourra plus la terminer, et ses réponses ne seront pas corrigées. Une nouvelle étude de cas pourra lui être proposée plus tard. Le motif lui sera envoyé par courriel.',
}

// A large text on a phone: the title and the description alone are taller than the screen. The whole
// dialog scrolls, its body keeping a usable height, instead of leaving no room for the field and the buttons.
export const LargeTextOnPhone: Story = {
  args: cancelStudyArgs,
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '844px' } } } } },
  globals: { viewport: { value: 'phone' } },
  beforeEach: largeText,
  render: cancelStudy,
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.getAnimations()).toHaveLength(0))
    const body = dialog.querySelector<HTMLElement>('.pr-dialog__body')!
    await expect(body.clientHeight).toBeGreaterThan(200)
    await expect(getComputedStyle(dialog).overflowY).toBe('auto')
    await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth)
    dialog.scrollTop = dialog.scrollHeight
    const button = within(dialog).getByRole('button', { name: 'Annuler cette étude de cas' })
    await expect(button.getBoundingClientRect().bottom).toBeLessThanOrEqual(dialog.getBoundingClientRect().bottom)
    // WCAG 1.4.12, the spacing a reader may add: nothing sticks out on the side either.
    dialog.style.letterSpacing = '0.12em'
    dialog.style.wordSpacing = '0.16em'
    await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth)
    dialog.style.letterSpacing = ''
    dialog.style.wordSpacing = ''
    dialog.scrollTop = 0
  },
}

// A phone held sideways, normal text: the header and the buttons stay in place, only the body scrolls,
// and a hidden element far down in it (a native file input) does not make the dialog itself scroll.
export const PhoneSideways: Story = {
  args: { title: 'Modifier la fiche', description: undefined },
  parameters: { viewport: { options: { sideways: { name: 'Sideways', styles: { width: '844px', height: '390px' } } } } },
  globals: { viewport: { value: 'sideways' } },
  render: args => ({
    components: { PrButton, PrDialog, PrInput },
    setup: () => ({ args }),
    template: `
      <PrDialog v-bind="args" default-open>
        <template #trigger><PrButton>Ouvrir</PrButton></template>
        <div class="story-column">
          <PrInput v-for="n in 8" :key="n" :label="'Champ ' + n" />
          <span class="pr:sr-only">Fin de la fiche</span>
        </div>
        <template #footer><PrButton>Enregistrer</PrButton></template>
      </PrDialog>
    `,
  }),
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.getAnimations()).toHaveLength(0))
    const body = dialog.querySelector<HTMLElement>('.pr-dialog__body')!
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await expect(dialog.scrollHeight).toBe(dialog.clientHeight)
    const save = within(dialog).getByRole('button', { name: 'Enregistrer' })
    await expect(save.getBoundingClientRect().bottom).toBeLessThan(dialog.getBoundingClientRect().bottom)
  },
}

// A short dialog is as tall as its content: the height kept for the body of a long one adds nothing to it.
export const ShortContent: Story = {
  args: { title: 'Renvoyer le courriel ?', description: undefined },
  render: args => ({
    components: { PrButton, PrDialog },
    setup: () => ({ args }),
    template: `
      <PrDialog v-bind="args" default-open>
        <template #trigger><PrButton>Ouvrir</PrButton></template>
        <span data-testid="text">Camille MARTIN le recevra dans quelques minutes.</span>
        <template #footer><PrButton>Renvoyer</PrButton></template>
      </PrDialog>
    `,
  }),
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.getAnimations()).toHaveLength(0))
    const body = dialog.querySelector<HTMLElement>('.pr-dialog__body')!
    await expect(body.clientHeight).toBeLessThan(100)
    await expect(body.scrollHeight).toBe(body.clientHeight)
    await expect(dialog.scrollHeight).toBe(dialog.clientHeight)
  },
}

// The focus goes to the first field, except when a long text comes before it: the field is then out of
// sight, and a key pressed would change it unseen.
// noinspection JSUnusedGlobalSymbols
export const InitialFocus: Story = {
  args: { title: 'Refuser la demande', description: undefined },
  render: args => ({
    components: { PrButton, PrDialog, PrTextarea },
    setup: () => ({ args }),
    template: `
      <div>
        <PrDialog v-for="[name, lines, autofocus] in [['court', 1], ['long', 60], ['choisi', 60, true]]" :key="name" v-bind="args">
          <template #trigger><PrButton>Ouvrir {{ name }}</PrButton></template>
          <p v-for="line in lines" :key="line">Le motif sera envoye par courriel.</p>
          <PrTextarea label="Motif" :autofocus="autofocus" />
          <template #footer><PrButton variant="danger">Refuser</PrButton></template>
        </PrDialog>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Ouvrir court' }))
    let dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).getByRole('textbox', { name: 'Motif' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await userEvent.click(canvas.getByRole('button', { name: 'Ouvrir long' }))
    dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Fermer' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    // The app chose this field: it is scrolled into view.
    await userEvent.click(canvas.getByRole('button', { name: 'Ouvrir choisi' }))
    dialog = await screen.findByRole('dialog')
    const field = within(dialog).getByRole('textbox', { name: 'Motif' })
    await waitFor(() => expect(field).toHaveFocus())
    const body = dialog.querySelector('.pr-dialog__body')!.getBoundingClientRect()
    await expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(body.top)
    await expect(field.getBoundingClientRect().top).toBeLessThan(body.bottom)
  },
}

/** A choice to make first: the focus is on it, not on the field after it. */
export const InitialFocusOnChoice: Story = {
  args: { title: 'Reviser le rapport', description: undefined, defaultOpen: true },
  render: args => ({
    components: { PrDialog, PrRadioGroup, PrTextarea },
    setup: () => ({ args, options: [{ label: 'Valider', value: 'yes' }, { label: 'Renvoyer', value: 'no' }] }),
    template: `
      <PrDialog v-bind="args">
        <PrRadioGroup label="Decision" :options="options" model-value="no" />
        <PrTextarea label="Commentaire" />
      </PrDialog>
    `,
  }),
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).getByRole('radio', { name: 'Renvoyer' })).toHaveFocus())
  },
}

/** Opened again after a refusal of the server: the field to correct, scrolled into view, not the first one. */
export const InitialFocusOnError: Story = {
  args: { title: 'Refuser la demande', description: undefined, defaultOpen: true },
  render: args => ({
    components: { PrDialog, PrInput, PrTextarea },
    setup: () => ({ args }),
    template: `
      <PrDialog v-bind="args">
        <PrInput label="Objet" model-value="Demande" />
        <p v-for="line in 60" :key="line">Le motif sera envoye par courriel.</p>
        <PrTextarea label="Motif" error="Saisissez un motif." />
      </PrDialog>
    `,
  }),
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    const field = within(dialog).getByRole('textbox', { name: 'Motif' })
    await waitFor(() => expect(field).toHaveFocus())
    const body = dialog.querySelector('.pr-dialog__body')!.getBoundingClientRect()
    await expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(body.top)
    await expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(body.bottom)
  },
}

/** On a touch screen, a dialog whose field in error is under `lines` paragraphs. */
const errorOnTouchScreen = (lines: number): Story => ({
  args: InitialFocusOnError.args,
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '700px' } } } } },
  globals: { viewport: { value: 'phone' } },
  beforeEach: () => {
    const matchMedia = window.matchMedia.bind(window)
    const spy = spyOn(window, 'matchMedia').mockImplementation(query => matchMedia(query === '(pointer: coarse)' ? 'all' : query))
    return () => spy.mockRestore()
  },
  render: args => ({
    components: { PrDialog, PrInput, PrTextarea },
    setup: () => ({ args, lines }),
    template: `
      <PrDialog v-bind="args">
        <p v-for="line in lines" :key="line">Le motif sera envoye par courriel.</p>
        <PrInput label="Objet" model-value="Demande" />
        <PrTextarea label="Motif" error="Saisissez un motif." />
        <p v-for="line in 20" :key="line">La personne peut repondre au courriel.</p>
      </PrDialog>
    `,
  }),
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog).toHaveFocus())
    const body = dialog.querySelector('.pr-dialog__body')!
    const message = within(dialog).getByText('Saisissez un motif.')
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await expect(message.getBoundingClientRect().bottom).toBeLessThanOrEqual(body.getBoundingClientRect().bottom)
    if (lines > 10) await expect(body.scrollTop).toBeGreaterThan(0)
    else await expect(body.scrollTop).toBe(0)
  },
})

/** The field in error is already on the screen: the beginning of the text stays there too. */
export const ErrorShownOnTouchScreen: Story = errorOnTouchScreen(5)

/** Under a long text, the field in error is brought to the screen with its message. */
export const ErrorUnderTextOnTouchScreen: Story = errorOnTouchScreen(40)
