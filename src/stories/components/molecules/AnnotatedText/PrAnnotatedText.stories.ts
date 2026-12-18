import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrSwitch } from '../../../../components/atoms/Switch'
import { PrAnnotatedText, type PrAnnotation, type PrAnnotationTag } from '../../../../components/molecules/AnnotatedText'
import '../../../stories.css'

// A fictitious message of a case study: no real person.
const message = `
  <h2>Message reçu sur la ligne d’écoute, lundi 21 h 40</h2>
  <p>Bonjour. Je sais pas trop pourquoi j’écris ici. Depuis la rentrée, personne ne me parle dans ma classe.</p>
  <p>Hier, deux élèves m’ont poussée dans l’escalier et ont filmé. La vidéo tourne sur un groupe.</p>
  <p>J’ai plus envie d’aller au collège. Parfois je me dis que ce serait plus simple si je disparaissais.</p>
  <p>Ma mère travaille tard, je veux pas l’inquiéter. Merci de m’avoir lue.</p>
`

const tags: PrAnnotationTag[] = [
  { value: 'fact', label: 'Fait' },
  { value: 'feeling', label: 'Ressenti' },
  { value: 'alert', label: 'Signal d’alerte', color: 'red' },
  { value: 'resource', label: 'Ressource' },
]

const annotations: PrAnnotation[] = [
  {
    id: 'a1',
    quote: { exact: 'deux élèves m’ont poussée dans l’escalier et ont filmé', prefix: 'Hier, ', suffix: '. La vidéo' },
    tag: 'fact',
    comment: 'Violence physique, avec diffusion : cyberharcèlement.',
  },
  {
    id: 'a2',
    quote: { exact: 'Parfois je me dis que ce serait plus simple si je disparaissais', prefix: 'collège. ' },
    tag: 'alert',
    comment: 'Idées suicidaires possibles : évaluer le risque, ne pas raccrocher.',
  },
  { id: 'a3', quote: { exact: 'Ma mère' }, tag: 'resource' },
]

/**
 * Selects `passage` in `element` through the browser's Selection, as a drag of the mouse does:
 * the simulated keyboard of the tests does not move the caret of an editable text.
 */
function selectText(element: HTMLElement, passage: string, collapseAt?: number) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const start = node.textContent?.indexOf(passage) ?? -1
    if (start === -1) continue
    element.focus()
    if (collapseAt !== undefined) window.getSelection()?.collapse(node, start + collapseAt)
    else window.getSelection()?.setBaseAndExtent(node, start, node, start + passage.length)
    return
  }
  throw new Error(`"${passage}" not found`)
}

const meta = {
  title: 'Forms/AnnotatedText',
  component: PrAnnotatedText,
  tags: ['autodocs'],
  args: {
    content: message,
    tags,
    label: 'Message reçu',
    selectBy: 'text',
    readonly: false,
    list: true,
  },
} satisfies Meta<typeof PrAnnotatedText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrAnnotatedText },
    setup() {
      const value = ref<PrAnnotation[]>(annotations.slice(0, 2))
      return { args, value }
    },
    template: `
      <div class="story-column">
        <PrAnnotatedText v-bind="args" v-model="value" />
        <details>
          <summary>Annotations enregistrées (JSON)</summary>
          <pre style="white-space: pre-wrap; font-size: 0.75rem">{{ JSON.stringify(value, null, 2) }}</pre>
        </details>
      </div>
    `,
  }),
}

// Keyboard only: Shift + arrows select a passage, Tab reaches its menu, Enter tags it; the menu of
// the new highlight then takes a comment. Escape closes the menu and goes back to the text.
export const Interaction: Story = {
  args: { list: true },
  render: args => ({
    components: { PrAnnotatedText },
    setup() {
      const value = ref<PrAnnotation[]>([])
      return { args, value }
    },
    template: '<div class="story-column"><PrAnnotatedText v-bind="args" v-model="value" content="<p>Je me sens seul. Personne ne me parle.</p>" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const text = await canvas.findByRole('textbox', { name: 'Message reçu' })
    await expect(text).toHaveAttribute('aria-readonly', 'true')

    // The caret moves in the text (the keyboard of the test cannot: see `selectText`).
    selectText(text, 'Je me sens')

    // Typing never changes the text.
    await userEvent.keyboard('x')
    await expect(text).toHaveTextContent('Je me sens seul. Personne ne me parle.')

    const menu = await canvas.findByRole('group', { name: 'Surligner le passage' })
    await expect(menu).toHaveTextContent('« Je me sens »')

    await userEvent.tab()
    const fact = within(menu).getByRole('button', { name: 'Fait' })
    await expect(fact).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    const mark = await waitFor(() => {
      const element = text.querySelector('mark[data-annotation-id]')
      if (!element) throw new Error('no highlight yet')
      return element
    })
    await expect(mark).toHaveTextContent('Je me sens')
    await expect(mark).toHaveAttribute('aria-description', 'Fait')
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Passage surligné : Fait'))

    const view = canvas.getByRole('group', { name: 'Passage 1, Fait' })
    const addComment = within(view).getByRole('button', { name: 'Ajouter un commentaire' })
    await waitFor(() => expect(addComment).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    const comment = within(view).getByRole('textbox', { name: 'Commentaire' })
    await waitFor(() => expect(comment).toHaveFocus())
    await userEvent.type(comment, 'Isolement')
    await userEvent.click(within(view).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(mark).toHaveAttribute('aria-description', 'Fait. Commentaire : Isolement'))

    await userEvent.keyboard('{Escape}')
    await expect(canvas.queryByRole('group', { name: 'Passage 1, Fait' })).toBeNull()
    await expect(text).toHaveFocus()

    // Enter on the highlight opens it again; the list goes to it too.
    selectText(text, 'Je me sens', 2)
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByRole('group', { name: 'Passage 1, Fait' })).toHaveTextContent('Isolement')
    await userEvent.keyboard('{Escape}')
    await userEvent.click(canvas.getByRole('button', { name: /Passage 1, Fait/ }))
    await waitFor(() => expect(within(canvas.getByRole('group', { name: 'Passage 1, Fait' })).getByRole('button', { name: 'Modifier le commentaire' })).toHaveFocus())
  },
}

// For touch screens and the keyboard: a tap or the arrows take a whole sentence.
export const BySentence: Story = {
  args: { selectBy: 'sentence', list: true },
  render: args => ({
    components: { PrAnnotatedText, PrSwitch },
    setup() {
      const value = ref<PrAnnotation[]>([])
      const bySentence = ref(true)
      return { args, value, bySentence }
    },
    template: `
      <div class="story-column">
        <PrSwitch v-model="bySentence" label="Choisir par phrase" />
        <PrAnnotatedText v-bind="args" v-model="value" :select-by="bySentence ? 'sentence' : 'text'" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const text = await canvas.findByRole('textbox', { name: 'Message reçu' })

    selectText(text, 'Message reçu', 0)
    await userEvent.keyboard('{Home}{ArrowDown}')
    const menu = await canvas.findByRole('group', { name: 'Surligner le passage' })
    await expect(menu).toHaveTextContent('« Bonjour. »')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(menu).toHaveTextContent('« Je sais pas trop pourquoi j’écris ici. »'))

    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(within(menu).getByRole('button', { name: 'Fait' })).toHaveFocus())
    await userEvent.click(within(menu).getByRole('button', { name: 'Ressenti' }))
    await waitFor(() => expect(text.querySelector('mark[data-annotation-id]')).toHaveTextContent('Je sais pas trop pourquoi j’écris ici.'))

    // A tap on a sentence takes all of it.
    const word = [...text.querySelectorAll('p')].find(paragraph => paragraph.textContent?.startsWith('Hier'))!
    const box = word.getBoundingClientRect()
    await userEvent.pointer({ keys: '[MouseLeft]', target: word, coords: { clientX: box.left + 40, clientY: box.top + 8 } })
    await waitFor(() => expect(canvas.getByRole('group', { name: 'Surligner le passage' })).toHaveTextContent('« Hier, deux élèves m’ont poussée dans l’escalier et ont filmé. »'))
  },
}

// The examiner's comments shown to the candidate: nothing to add or change, every comment readable.
export const Readonly: Story = {
  args: { readonly: true, label: 'Copie corrigée' },
  render: args => ({
    components: { PrAnnotatedText },
    setup() {
      return { args, annotations }
    },
    template: '<div class="story-column"><PrAnnotatedText v-bind="args" :model-value="annotations" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('button', { name: /Passage 2, Signal d’alerte/ }))
    const view = await canvas.findByRole('group', { name: 'Passage 2, Signal d’alerte' })
    await expect(view).toHaveTextContent('évaluer le risque')
    await expect(within(view).queryByRole('button', { name: 'Supprimer' })).toBeNull()
  },
}

// The text changed since the annotations were made: the passages not found are listed, not drawn at random.
export const Orphans: Story = {
  render: args => ({
    components: { PrAnnotatedText },
    setup() {
      const value = ref<PrAnnotation[]>([
        ...annotations,
        { id: 'lost', quote: { exact: 'je reste dans ma chambre tout le week-end' }, tag: 'fact', comment: 'Repli sur soi.' },
      ])
      const orphans = ref<PrAnnotation[]>([])
      return { args, value, orphans }
    },
    template: `
      <div class="story-column">
        <PrAnnotatedText v-bind="args" v-model="value" @orphans="orphans = $event" />
        <p>Événement <code>orphans</code> : {{ orphans.map(item => item.id).join(', ') || 'aucune' }}</p>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText('Passages introuvables')).toBeVisible()
    await waitFor(() => expect(canvas.getByText(/orphans/).parentElement).toHaveTextContent('lost'))
  },
}

// Without tags: « Surligner » and « Commenter » only, no key.
export const WithoutTags: Story = {
  args: { tags: [], list: false, label: 'Compte rendu' },
  render: args => ({
    components: { PrAnnotatedText },
    setup() {
      const value = ref<PrAnnotation[]>([{ id: 'c1', quote: { exact: 'personne ne me parle dans ma classe' }, comment: 'À relier au groupe de la vidéo.' }])
      return { args, value }
    },
    template: '<div class="story-column"><PrAnnotatedText v-bind="args" v-model="value" /></div>',
  }),
}
