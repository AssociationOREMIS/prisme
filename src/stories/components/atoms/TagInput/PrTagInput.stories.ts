import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrTagInput } from '../../../../components/atoms/TagInput'
import '../../../stories.css'

const meta = {
  title: 'Forms/TagInput',
  component: PrTagInput,
  tags: ['autodocs'],
  args: {
    label: 'Mots-clés',
    placeholder: 'Ajouter...',
    hint: 'Appuyez sur Entrée ou virgule pour valider',
    error: '',
    disabled: false,
    required: false,
  },
} satisfies Meta<typeof PrTagInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrTagInput },
    setup() {
      const tags = ref(['vue', 'laravel'])
      return { args, tags }
    },
    template: `
      <div class="story-column">
        <PrTagInput v-model="tags" v-bind="args" />
        <output data-testid="value">{{ tags.join(',') }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Mots-clés' })
    const value = canvas.getByTestId('value')
    // The component's live region, the story's <output> being a status too.
    const status = within(canvasElement.querySelector<HTMLElement>('.pr-tag-input')!).getByRole('status')

    await expect(input).toHaveAccessibleDescription('Appuyez sur Entrée ou virgule pour valider')

    // Each tag's remove button comes first in the tab order, then the field.
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Supprimer vue' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Supprimer laravel' })).toHaveFocus()
    await userEvent.tab()
    await expect(input).toHaveFocus()

    // Enter and comma both add the draft as a tag, and empty the field.
    await userEvent.type(input, 'nuxt{Enter}')
    await waitFor(() => expect(value).toHaveTextContent('vue,laravel,nuxt'))
    await expect(input).toHaveValue('')
    await waitFor(() => expect(status).toHaveTextContent('nuxt ajouté'))
    await userEvent.type(input, ' php ,')
    await waitFor(() => expect(value).toHaveTextContent('vue,laravel,nuxt,php'))
    await expect(input).toHaveValue('')

    // A tag already there, whatever its case, is not added twice.
    await userEvent.type(input, 'VUE{Enter}')
    await expect(value).toHaveTextContent('vue,laravel,nuxt,php')

    // Backspace in an empty field removes the last tag, not while a draft is typed.
    await userEvent.type(input, 'a{Backspace}')
    await expect(value).toHaveTextContent('vue,laravel,nuxt,php')
    await userEvent.keyboard('{Backspace}')
    await waitFor(() => expect(value).toHaveTextContent('vue,laravel,nuxt'))
    await waitFor(() => expect(status).toHaveTextContent('php supprimé'))

    // Leaving the field with a draft keeps it as a tag.
    await userEvent.type(input, 'vite')
    await userEvent.tab()
    await waitFor(() => expect(value).toHaveTextContent('vue,laravel,nuxt,vite'))

    // With the mouse: the removed tag's focus goes to the next tag's button, not to <body>.
    await userEvent.click(canvas.getByRole('button', { name: 'Supprimer laravel' }))
    await waitFor(() => expect(value).toHaveTextContent('vue,nuxt,vite'))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Supprimer nuxt' })).toHaveFocus())
    // The last one gives it to the previous button.
    await userEvent.click(canvas.getByRole('button', { name: 'Supprimer vite' }))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Supprimer nuxt' })).toHaveFocus())

    // A click anywhere in the box focuses the field.
    await userEvent.click(canvasElement.querySelector('.pr-tag-input__field')!)
    await expect(input).toHaveFocus()
  },
}

// In a plain form, without v-model: the tags are sent as hidden inputs, up to a limit.
export const InAFormWithLimit: Story = {
  render: () => ({
    components: { PrTagInput },
    template: `
      <form class="story-column" @submit.prevent>
        <PrTagInput label="Compétences" name="skills[]" :default-value="['écoute']" :max-tags="3" hint="Trois au plus." />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvasElement.querySelector('form')!
    const input = canvas.getByRole('textbox', { name: 'Compétences' })

    await expect(new FormData(form).getAll('skills[]')).toEqual(['écoute'])
    await userEvent.click(input)
    await userEvent.type(input, 'animation{Enter}médiation{Enter}')
    await waitFor(() => expect(new FormData(form).getAll('skills[]')).toEqual(['écoute', 'animation', 'médiation']))

    // At the limit the field stays focusable but read only, and its description says why.
    await expect(input).toHaveAttribute('readonly')
    await expect(input).toHaveFocus()
    await expect(input).toHaveAccessibleDescription('Trois au plus. 3 maximum atteint')
    await userEvent.type(input, 'secourisme{Enter}')
    await expect(new FormData(form).getAll('skills[]')).toEqual(['écoute', 'animation', 'médiation'])

    // Removing one frees the field again.
    await userEvent.keyboard('{Backspace}')
    await waitFor(() => expect(input).not.toHaveAttribute('readonly'))
    await expect(new FormData(form).getAll('skills[]')).toEqual(['écoute', 'animation'])
    await expect(input).toHaveAccessibleDescription('Trois au plus.')
  },
}

export const EmailList: Story = {
  render: () => ({
    components: { PrTagInput },
    setup() {
      const emails = ref(['admin@oremis.fr'])
      return { emails }
    },
    template: `
      <div class="story-column">
        <PrTagInput
          v-model="emails"
          label="Destinataires"
          placeholder="Ajouter une adresse email..."
          hint="Appuyez sur Entrée pour ajouter"
        />
      </div>
    `,
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrTagInput },
    setup() {
      const t1 = ref(['design', 'dev'])
      const t2 = ref(['tag1'])
      const t3 = ref(['lecture seule'])
      return { t1, t2, t3 }
    },
    template: `
      <div class="story-column">
        <PrTagInput v-model="t1" label="Par défaut" placeholder="Ajouter..." />
        <PrTagInput v-model="t2" label="Avec erreur" error="Au moins 2 tags sont requis." />
        <PrTagInput v-model="t3" label="Désactivé" disabled />
      </div>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrTagInput },
    setup() {
      const tags = ref<string[]>([])
      return { args, tags }
    },
    template: '<div class="story-column"><PrTagInput v-model="tags" v-bind="args" /></div>',
  }),
}

// Android keyboards send no key name for a comma: the text of the field alone tells that a tag is over.
export const AndroidKeyboard: Story = {
  render: () => ({
    components: { PrTagInput },
    template: `
      <form class="story-column" @submit.prevent>
        <PrTagInput label="Compétences" name="skills[]" :max-tags="4" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole<HTMLInputElement>('textbox', { name: 'Compétences' })
    const tags = () => new FormData(canvasElement.querySelector('form')!).getAll('skills[]')

    await userEvent.click(input)
    await fireEvent.input(input, { target: { value: 'écoute, ani' } })
    await waitFor(() => expect(tags()).toEqual(['écoute']))
    await expect(input).toHaveValue('ani')

    // While the keyboard composes a word the text is left alone; leaving the field still splits it.
    await fireEvent.compositionStart(input)
    input.value = 'animation, médiation'
    await fireEvent(input, new InputEvent('input', { bubbles: true, isComposing: true }))
    await expect(input).toHaveValue('animation, médiation')
    await expect(tags()).toEqual(['écoute'])
    await fireEvent.compositionEnd(input)
    await waitFor(() => expect(tags()).toEqual(['écoute', 'animation']))
    await expect(input).toHaveValue('médiation')
    await userEvent.tab()
    await waitFor(() => expect(tags()).toEqual(['écoute', 'animation', 'médiation']))

    // Up to the limit, without leaving a draft in a field now read only.
    await fireEvent.input(input, { target: { value: 'dessin, chant, danse' } })
    await waitFor(() => expect(tags()).toEqual(['écoute', 'animation', 'médiation', 'dessin']))
    await expect(input).toHaveValue('')
  },
}

/** In a narrow column the first tag does not make the field grow. */
export const TagsInNarrowColumn: Story = {
  render: () => ({
    components: { PrTagInput },
    template: `
      <div style="display: grid; gap: 1rem; width: 281px;">
        <PrTagInput label="Vide" />
        <PrTagInput label="Un mot" :default-value="['Harcèlement scolaire']" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [empty, one] = [...canvasElement.querySelectorAll('.pr-tag-input__field')].map(field => field.getBoundingClientRect().height)
    await expect(Math.abs(one - empty)).toBeLessThanOrEqual(1)
  },
}
