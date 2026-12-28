import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import { PrPageHeader } from '../../../../components/layouts/PageHeader'
import '../../../stories.css'

const meta = {
  title: 'Layout/PageHeader',
  component: PrPageHeader,
  tags: ['autodocs'],
  args: {
    title: 'Camille MARTIN',
    description: 'Bénévole depuis mars 2024, antenne de Lyon.',
    backHref: '#benevoles',
    backLabel: 'Retour aux bénévoles',
  },
} satisfies Meta<typeof PrPageHeader>

export default meta
type Story = StoryObj<typeof meta>

// Link back, h1, description and actions on the right, below the title when there is no room.
// In Blade: <pr-page-header title="..." back-href="{{ route('users.index') }}"><template #actions>...</template></pr-page-header>
// noinspection JSUnusedGlobalSymbols
export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrPageHeader },
    setup: () => ({ args }),
    template: `
      <div style="display: grid; gap: 2rem;">
        <PrPageHeader v-bind="args" data-testid="wide">
          <template #actions>
            <PrButton action="edit" variant="secondary" href="#modifier">Modifier</PrButton>
            <PrButton action="add">Nouvelle sanction</PrButton>
          </template>
        </PrPageHeader>
        <div style="width: min(320px, 100%);">
          <PrPageHeader title="Nouvelle sanction" data-testid="narrow">
            <template #actions>
              <PrButton action="back" variant="secondary">Annuler</PrButton>
            </template>
          </PrPageHeader>
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 1, name: 'Camille MARTIN' })).toBeTruthy()
    await expect(canvas.getByRole('link', { name: 'Retour aux bénévoles' })).toHaveAttribute('href', '#benevoles')

    const box = (id: string, selector: string) => canvas.getByTestId(id).querySelector(selector)!.getBoundingClientRect()
    // Beside the title only when there is room for the heading (20rem at least) and the actions:
    // on a phone the wide header wraps too, which is the expected layout there.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
    const actions = box('wide', '.pr-page-header__actions')
    if (canvas.getByTestId('wide').clientWidth >= 20 * rem + actions.width + rem) {
      await expect(actions.top).toBeLessThan(box('wide', '.pr-page-header__title').bottom)
    }
    await expect(box('narrow', '.pr-page-header__actions').top).toBeGreaterThanOrEqual(box('narrow', '.pr-page-header__title').bottom)
  },
}

// The room left on a 360 px wide phone: a long word or an e-mail address wraps, the page never
// scrolls sideways, and the description and actions stay on the screen.
export const LongTitle: Story = {
  render: () => ({
    components: { PrButton, PrPageHeader },
    setup: () => ({ titles: ['Établissements', 'Accompagnement personnalisé', 'camille.martin@oremis.fr'] }),
    template: `
      <div v-for="title in titles" :key="title" data-column style="width: 258px; margin-bottom: 2rem;">
        <PrPageHeader :title="title" description="Demandes suivies par votre antenne, de la plus récente à la plus ancienne.">
          <template #actions><PrButton action="add">Ajouter</PrButton></template>
        </PrPageHeader>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    for (const column of Array.from(canvasElement.querySelectorAll('[data-column]'))) {
      for (const part of Array.from(column.querySelectorAll('*'))) {
        await expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(column.getBoundingClientRect().right + 0.5)
      }
      await expect(column.scrollWidth).toBeLessThanOrEqual(258)
    }
  },
}

// Several buttons beside a title: they go below before a word of the title is cut. Only a word longer
// than the whole header breaks.
export const LongWordBesideActions: Story = {
  render: () => ({
    components: { PrButton, PrPageHeader },
    setup: () => ({
      rows: [
        { title: "Conseil d'administration", word: "d'administration", width: 800 },
        { title: 'Communication locale', word: 'Communication', width: 800 },
        { title: 'camille.martin@example.org', word: 'camille.martin@example.org', width: 900 },
        { title: 'camille.martin@example.org', word: '', width: 258 },
      ],
    }),
    template: `
      <div v-for="row in rows" :key="row.title + row.width" :data-word="row.word" :style="{ width: row.width + 'px', maxWidth: '100%', marginBottom: '2rem' }">
        <PrPageHeader :title="row.title" description="Antenne de Lyon">
          <template #actions>
            <PrButton variant="secondary">Modifier</PrButton>
            <PrButton variant="secondary">Dupliquer la fiche</PrButton>
            <PrButton>Ajouter un membre</PrButton>
          </template>
        </PrPageHeader>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    for (const row of Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-word]'))) {
      const title = row.querySelector('h1')!
      const word = row.dataset.word!
      if (word) {
        const text = Array.from(title.childNodes).find(node => node.textContent?.includes(word))!
        const start = text.textContent!.indexOf(word)
        const range = document.createRange()
        range.setStart(text, start)
        range.setEnd(text, start + word.length)
        await expect(range.getClientRects()).toHaveLength(1)
      }
      await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
      await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth)
    }
  },
}
