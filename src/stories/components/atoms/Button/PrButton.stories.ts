import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ArrowRight, ChevronLeft, ChevronRight, Eye, HandHeart, Pencil, Save, Trash2 } from '@lucide/vue'
import { PrButton, prButtonActions } from '../../../../components/atoms/Button'
import '../../../stories.css'

const meta = {
  title: 'Actions/Button',
  component: PrButton,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'danger', 'link', 'cta'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    type: {
      control: 'select',
      options: ['button', 'submit', 'reset'],
    },
  },
  args: {
    variant: 'primary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
  },
} satisfies Meta<typeof PrButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrButton },
    setup() {
      return { args }
    },
    template: '<PrButton v-bind="args">Enregistrer</PrButton>',
  }),
}

export const Variants: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <div class="story-stack">
        <PrButton>Primary</PrButton>
        <PrButton variant="secondary">Secondary</PrButton>
        <PrButton variant="ghost">Ghost</PrButton>
        <PrButton variant="danger">Danger</PrButton>
        <PrButton variant="secondary" tone="danger">Secondary danger</PrButton>
        <PrButton variant="ghost" tone="danger">Ghost danger</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const border = (name: string) => getComputedStyle(canvas.getByRole('button', { name })).borderTopColor
    // Only the secondary button has an outline, whatever its tone.
    for (const name of ['Secondary', 'Secondary danger']) await expect(border(name)).not.toBe('rgba(0, 0, 0, 0)')
    for (const name of ['Primary', 'Ghost', 'Danger', 'Ghost danger']) await expect(border(name)).toBe('rgba(0, 0, 0, 0)')
  },
}

export const Sizes: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <div class="story-stack">
        <PrButton size="sm">Small</PrButton>
        <PrButton size="md">Medium</PrButton>
        <PrButton size="lg">Large</PrButton>
      </div>
    `,
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <div class="story-stack">
        <PrButton>Default</PrButton>
        <PrButton disabled>Disabled</PrButton>
        <PrButton loading>Loading</PrButton>
        <PrButton variant="danger" loading>Supprimer</PrButton>
      </div>
    `,
  }),
}

// `loading-label`: a text stays visible next to the spinner, « Connexion… » while the page leaves for the SSO.
export const LoadingLabel: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ Save, loading: ref(false) }),
    template: `
      <div class="story-stack">
        <PrButton :icon="Save" :loading="loading" loading-label="Enregistrement…" @click="loading = true">Enregistrer</PrButton>
        <PrButton loading>Supprimer</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Enregistrer' }))
    const button = await canvas.findByRole('button', { name: 'Enregistrement…' })
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toHaveFocus()
    const content = button.querySelector('.pr-button__content')!
    await expect(getComputedStyle(content).opacity).toBe('1')
    // The spinner is beside the text, not over it.
    const text = document.createRange()
    text.selectNodeContents(content.lastChild!.previousSibling!)
    await expect(content.querySelector('.pr-spinner')!.getBoundingClientRect().right).toBeLessThanOrEqual(text.getBoundingClientRect().left)

    // Without it, the spinner still covers the hidden label.
    const plain = canvas.getByRole('button', { name: 'Supprimer' })
    await expect(getComputedStyle(plain.querySelector('.pr-button__content')!).opacity).toBe('0')
  },
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrButton },
    setup() {
      return { args }
    },
    template: '<PrButton v-bind="args">Action</PrButton>',
  }),
}

// With `href`, PrButton is a real link styled as a button (navigation must not be a <button>
// inside an <a>). A disabled link loses its href and is announced as disabled.
// noinspection JSUnusedGlobalSymbols
export const AsLink: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <PrButton>Bouton</PrButton>
        <PrButton href="#fiche">Voir la fiche</PrButton>
        <PrButton href="#fiche" variant="secondary">Retour</PrButton>
        <PrButton href="#fiche" disabled>Indisponible</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const link = canvas.getByRole('link', { name: 'Voir la fiche' })
    await expect(link.tagName).toBe('A')
    await expect(link).toHaveAttribute('href', '#fiche')
    await expect(link).not.toHaveAttribute('type')
    // Same look as a real button of the same variant.
    await expect(getComputedStyle(link).backgroundColor).toBe(getComputedStyle(canvas.getByRole('button', { name: 'Bouton' })).backgroundColor)

    const disabled = canvas.getByRole('link', { name: 'Indisponible' })
    await expect(disabled).not.toHaveAttribute('href')
    await expect(disabled).toHaveAttribute('aria-disabled', 'true')
  },
}

// A button in a table column as narrow as possible keeps its words whole (« Gérer », not « Gé / rer »).
// noinspection JSUnusedGlobalSymbols
export const InNarrowColumn: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <table style="width: 1px; border-collapse: collapse;">
        <tbody><tr><td style="width: 1px; padding: 0;"><PrButton size="sm">Gérer</PrButton></td></tr></tbody>
      </table>
    `,
  }),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Gérer' })
    const lineHeight = parseFloat(getComputedStyle(button).minHeight)
    await expect(button.getBoundingClientRect().height).toBeLessThanOrEqual(lineHeight + 1)
    await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth)
  },
}

// An icon before the label.
// noinspection JSUnusedGlobalSymbols
export const WithIcon: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ Save }),
    template: `<PrButton :icon="Save">Enregistrer</PrButton>`,
  }),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Enregistrer' })
    const icon = button.querySelector('svg.pr-button__icon')
    await expect(icon).not.toBeNull()
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  },
}

// Row actions of a table: square icon-only buttons named by their label, shown as a tooltip,
// and a discreet red tone for destructive actions.
// noinspection JSUnusedGlobalSymbols
export const RowActions: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ Eye, Pencil, Trash2 }),
    template: `
      <div class="story-stack">
        <PrButton variant="ghost" size="sm" :icon="Eye" label="Voir" href="#fiche" />
        <PrButton variant="ghost" size="sm" :icon="Pencil" label="Modifier" />
        <PrButton variant="ghost" size="sm" tone="danger" :icon="Trash2" label="Supprimer" />
        <PrButton variant="ghost" tone="danger">Retirer</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const edit = canvas.getByRole('button', { name: 'Modifier' })
    const { width, height } = edit.getBoundingClientRect()
    await expect(width).toBeCloseTo(height, 0)
    await expect(canvas.getByRole('link', { name: 'Voir' })).toHaveAttribute('href', '#fiche')

    await userEvent.hover(edit)
    // Reka's role="tooltip" node is aria-hidden (it only feeds aria-describedby): check the visible bubble.
    await waitFor(() => expect(document.querySelector('.pr-tooltip')).toHaveTextContent('Modifier'))

    const remove = canvas.getByRole('button', { name: 'Supprimer' })
    const ghost = canvas.getByRole('button', { name: 'Modifier' })
    await expect(getComputedStyle(remove).color).not.toBe(getComputedStyle(ghost).color)
    await expect(getComputedStyle(canvas.getByRole('button', { name: 'Retirer' })).color).toBe(getComputedStyle(remove).color)
  },
}

// The tooltip of an icon-only button is mounted at the first hover or focus: it opens at once from the
// keyboard, the button stays the same element and keeps the focus, Escape closes the bubble.
// noinspection JSUnusedGlobalSymbols
export const IconOnlyTooltip: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ Pencil, Trash2, loading: ref(false) }),
    template: `
      <div class="story-stack" style="padding-top: 3rem;">
        <button type="button">Avant</button>
        <PrButton variant="ghost" :icon="Pencil" label="Modifier" href="#modifier" :loading="loading" />
        <PrButton variant="ghost" :icon="Trash2" label="Supprimer" />
        <button type="button" @click="loading = !loading">Occuper</button>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bubble = () => document.querySelector('.pr-tooltip')
    const edit = canvas.getByRole('link', { name: 'Modifier' })
    canvas.getByRole('button', { name: 'Avant' }).focus()

    await userEvent.tab()
    await waitFor(() => expect(bubble()).toHaveTextContent('Modifier'))
    await expect(edit).toHaveFocus()
    await expect(document.getElementById(edit.getAttribute('aria-describedby')!)).toHaveTextContent('Modifier')
    // Above the button, centred on it, once placed.
    await waitFor(() => {
      const box = bubble()!.getBoundingClientRect()
      const target = edit.getBoundingClientRect()
      void expect(box.bottom).toBeLessThanOrEqual(target.top)
      void expect(Math.abs(box.left + box.width / 2 - target.left - target.width / 2)).toBeLessThan(2)
    })

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(bubble()).toBeNull())
    await expect(edit).toHaveFocus()

    await userEvent.tab()
    await waitFor(() => expect(bubble()).toHaveTextContent('Supprimer'))
    await userEvent.tab()
    await waitFor(() => expect(bubble()).toBeNull())

    // A click does not open it, moving over the button does.
    const remove = canvas.getByRole('button', { name: 'Supprimer' })
    await userEvent.hover(remove)
    await waitFor(() => expect(bubble()).toHaveTextContent('Supprimer'))
    await userEvent.click(remove)
    await waitFor(() => expect(bubble()).toBeNull())

    // The bubble goes when the pointer leaves.
    await userEvent.unhover(remove)
    await userEvent.hover(remove)
    await waitFor(() => expect(bubble()).toHaveTextContent('Supprimer'))
    const { left, top } = remove.getBoundingClientRect()
    await userEvent.pointer([{ target: remove, coords: { clientX: left + 5, clientY: top + 5 } }, { target: document.body, coords: { clientX: left + 400, clientY: top + 400 } }, { target: document.body, coords: { clientX: left + 410, clientY: top + 410 } }])
    await waitFor(() => expect(bubble()).toBeNull())

    // A link that was busy is another element: its tooltip follows it.
    const toggle = canvas.getByRole('button', { name: 'Occuper' })
    await userEvent.click(toggle)
    await waitFor(() => expect(canvas.getByRole('link', { name: 'Modifier' })).not.toHaveAttribute('href'))
    await userEvent.click(toggle)
    await waitFor(() => expect(canvas.getByRole('link', { name: 'Modifier' })).toHaveAttribute('href'))
    await userEvent.hover(canvas.getByRole('link', { name: 'Modifier' }))
    await waitFor(() => expect(bubble()).toHaveTextContent('Modifier'))
  },
}

// An icon-only button's root is its tooltip: listeners and attributes must still reach the <button>.
// noinspection JSUnusedGlobalSymbols
export const IconOnlyListeners: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ Pencil, clicks: ref(0) }),
    template: `
      <div class="story-stack">
        <PrButton variant="ghost" size="sm" :icon="Pencil" label="Monter" data-row="3" class="row-action" @click="clicks++" />
        <output>{{ clicks }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Monter' })
    await expect(button).toHaveAttribute('data-row', '3')
    await expect(button).toHaveClass('row-action')

    await userEvent.click(button)
    await expect(canvasElement.querySelector('output')).toHaveTextContent('1')
  },
}

// Usual actions, ready to use with `action`: icon, label (accessible name and tooltip) and tone.
// In Blade: <pr-button action="edit" href="{{ route('users.edit', $user) }}"></pr-button>
// noinspection JSUnusedGlobalSymbols
export const Actions: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ actions: Object.entries(prButtonActions) }),
    template: `
      <div style="display: grid; gap: 1.5rem;">
        <div class="story-stack">
          <PrButton v-for="[name] in actions" :key="name" :action="name" size="sm" />
        </div>
        <div class="story-stack">
          <PrButton v-for="[name] in actions" :key="name" :action="name" variant="secondary" />
        </div>
        <div class="story-stack">
          <PrButton action="add" variant="primary">Ajouter un bénévole</PrButton>
          <PrButton action="download" variant="secondary">Exporter en CSV</PrButton>
          <PrButton action="delete" variant="danger">Supprimer le compte</PrButton>
        </div>
        <table class="story-table" style="border-collapse: collapse;">
          <tbody>
            <tr>
              <td style="padding: 0.5rem 1rem 0.5rem 0;">Camille MARTIN</td>
              <td style="padding: 0.5rem 0; white-space: nowrap;">
                <PrButton action="view" size="sm" href="#fiche" />
                <PrButton action="edit" size="sm" href="#modifier" />
                <PrButton action="delete" size="sm" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const preset of Object.values(prButtonActions)) {
      await expect(canvas.getAllByRole('button', { name: preset.label }).length + canvas.queryAllByRole('link', { name: preset.label }).length).toBeGreaterThan(0)
    }
    const [deleteButton] = canvas.getAllByRole('button', { name: 'Supprimer' })
    const [editButton] = canvas.getAllByRole('button', { name: 'Modifier' })
    await expect(getComputedStyle(deleteButton).color).not.toBe(getComputedStyle(editButton).color)
    await expect(getComputedStyle(editButton).backgroundColor).toBe('rgba(0, 0, 0, 0)')

    const add = canvas.getByRole('button', { name: 'Ajouter un bénévole' })
    await expect(add.querySelector('svg.pr-button__icon')).not.toBeNull()
    await expect(canvas.getByRole('link', { name: 'Voir' })).toHaveAttribute('href', '#fiche')
  },
}

// Text in the primary color, the arrow after the label: « Lire l'article → ».
export const LinkWithIconAtEnd: Story = {
  render: () => ({
    components: { PrButton },
    setup() {
      return { ArrowRight }
    },
    template: `
      <div class="story-stack">
        <PrButton variant="link" href="#" :icon="ArrowRight" icon-position="end">Lire l'article</PrButton>
        <PrButton variant="link" :icon="ArrowRight" icon-position="end">Voir tous les signalements</PrButton>
        <PrButton variant="link" tone="danger">Retirer</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const link = canvas.getByRole('link', { name: "Lire l'article" })
    const content = link.querySelector('.pr-button__content')!
    // The icon comes after the label.
    await expect(content.lastElementChild?.classList.contains('pr-button__icon--end')).toBe(true)
    await expect(getComputedStyle(link).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  },
}

// The call to action of a public page: a pill in a primary gradient, in capitals. `pulse` adds a
// halo that draws the eye; it plays once when the user asks for less motion. One per page.
export const CallToAction: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ HandHeart }),
    template: `
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--pr-space-8); padding: var(--pr-space-8);">
        <PrButton variant="cta" size="lg" href="#adherer" pulse>Adhérer à OREMIS</PrButton>
        <PrButton variant="cta" :icon="HandHeart" href="#don">Faire un don</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const cta = within(canvasElement).getByRole('link', { name: 'Adhérer à OREMIS' })
    await expect(cta.classList.contains('pr-button--pulse')).toBe(true)
  },
}

// `shape="round"`: a circle for an icon-only button, the arrows of a carousel, and a pill with a
// label. Its position stays with the app: a class placing it over a row of cards is not overridden.
export const Round: Story = {
  render: () => ({
    components: { PrButton },
    setup: () => ({ ChevronLeft, ChevronRight }),
    template: `
      <div style="position: relative; height: 6rem; border: 1px dashed var(--pr-color-border); border-radius: var(--pr-radius-lg);">
        <PrButton variant="secondary" shape="round" :icon="ChevronLeft" label="Témoignage précédent" style="position: absolute; top: 50%; left: var(--pr-space-2); translate: 0 -50%;" />
        <PrButton variant="secondary" shape="round" :icon="ChevronRight" label="Témoignage suivant" style="position: absolute; top: 50%; right: var(--pr-space-2); translate: 0 -50%;" />
      </div>
      <div class="story-stack" style="margin-top: var(--pr-space-4);">
        <PrButton shape="round">Adhérer</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const next = within(canvasElement).getByRole('button', { name: 'Témoignage suivant' })
    await expect(getComputedStyle(next).position).toBe('absolute')
    await expect(getComputedStyle(next).width).toBe(getComputedStyle(next).height)
  },
}

// A label on several lines keeps some room above and below; on one line, the height is the one of the size.
export const TwoLines: Story = {
  render: () => ({
    components: { PrButton },
    template: `
      <div v-for="size in ['sm', 'md', 'lg']" :key="size" style="display: grid; justify-items: start; gap: 0.5rem; width: 14rem; margin-bottom: 1rem;">
        <PrButton :size="size" :data-testid="size">Voir</PrButton>
        <PrButton :size="size" :data-testid="size + '-long'">Enregistrer l'inscription du bénévole</PrButton>
        <PrButton variant="cta" :size="size" :data-testid="size + '-cta'">Adhérer</PrButton>
        <PrButton variant="cta" :size="size" :data-testid="size + '-cta-long'">Devenir bénévole à nos côtés</PrButton>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const [size, height, room] of [['sm', 32, 4], ['md', 38, 4], ['lg', 44, 6]] as const) {
      await expect(canvas.getByTestId(size).getBoundingClientRect().height).toBe(height)
      const long = canvas.getByTestId(`${size}-long`)
      const content = long.querySelector('.pr-button__content')!
      await expect(content.getBoundingClientRect().height).toBeGreaterThan(height - 2 * room)
      await expect(content.getBoundingClientRect().top - long.getBoundingClientRect().top).toBeGreaterThanOrEqual(room)
    }
    for (const [size, height, room] of [['sm', 32, 4], ['md', 48, 4], ['lg', 56, 6]] as const) {
      await expect(canvas.getByTestId(`${size}-cta`).getBoundingClientRect().height).toBe(height)
      const { paddingTop, paddingBottom } = getComputedStyle(canvas.getByTestId(`${size}-cta-long`))
      await expect([paddingTop, paddingBottom]).toEqual([`${room}px`, `${room}px`])
    }
  },
}
