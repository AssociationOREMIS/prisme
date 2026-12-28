import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrBadge } from '../../../../components/atoms/Badge'
import { PrButton } from '../../../../components/atoms/Button'
import { PrTable } from '../../../../components/atoms/Table'
import '../../../stories.css'

const meta = {
  title: 'Data Display/Table',
  component: PrTable,
  tags: ['autodocs'],
  args: {
    caption: 'Dossiers recents',
  },
} satisfies Meta<typeof PrTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrTable },
    setup() {
      return { args }
    },
    template: `
      <PrTable v-bind="args">
        <thead><tr><th>Nom</th><th>Statut</th><th>Priorite</th></tr></thead>
        <tbody>
          <tr><td>Dossier A</td><td>Actif</td><td>Normale</td></tr>
          <tr><td>Dossier B</td><td>En revue</td><td>Haute</td></tr>
        </tbody>
      </PrTable>
    `,
  }),
}

export const Borderless: Story = {
  args: {
    caption: 'Signalements recents',
    variant: 'borderless',
  },
  render: (args) => ({
    components: { PrTable },
    setup() {
      return { args }
    },
    template: `
      <PrTable v-bind="args">
        <thead><tr><th>Nom</th><th>Statut</th><th>Priorite</th></tr></thead>
        <tbody>
          <tr><td>Dossier A</td><td>Actif</td><td>Normale</td></tr>
          <tr><td>Dossier B</td><td>En revue</td><td>Haute</td></tr>
          <tr><td>Dossier C</td><td>Clos</td><td>Basse</td></tr>
        </tbody>
      </PrTable>
    `,
  }),
}

const wideRows = `
  <thead><tr><th>Bénévole</th><th>E-mail</th><th>Antenne</th><th>Statut</th><th>Demandé le</th></tr></thead>
  <tbody>
    <tr><td>Camille MARTIN</td><td>camille.martin@oremis.fr</td><td>Lyon</td><td>En attente</td><td>12/09/2026</td></tr>
    <tr><td>Alex DURAND</td><td>alex.durand@oremis.fr</td><td>Marseille</td><td>Validé</td><td>03/10/2026</td></tr>
  </tbody>
`

// On a phone, the edge fades out on the side where columns are hidden. The frame takes the keyboard
// focus only when it scrolls and has no link nor button inside: no useless Tab stop elsewhere.
export const ScrollHint: Story = {
  render: () => ({
    components: { PrButton, PrTable },
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem;">
        <div data-testid="text" style="width: 320px;"><PrTable caption="Vérifications" caption-hidden>${wideRows}</PrTable></div>
        <div data-testid="buttons" style="width: 320px;">
          <PrTable caption="Établissements" caption-hidden style="white-space: nowrap;">
            <thead><tr><th>Établissement</th><th>Ville</th><th>Académie</th><th>Actions</th></tr></thead>
            <tbody><tr><td>Collège Jean Moulin</td><td>Villefranche-sur-Saône</td><td>Lyon</td><td><PrButton size="sm" variant="secondary">Voir</PrButton></td></tr></tbody>
          </PrTable>
        </div>
        <div data-testid="fits" style="width: 320px;"><PrTable caption="Antennes" caption-hidden><tbody><tr><td>Lyon</td><td>12</td></tr></tbody></PrTable></div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const frame = (id: string) => canvas.getByTestId(id).querySelector<HTMLElement>('.pr-table-wrap')!

    const text = frame('text')
    await waitFor(() => expect(text).toHaveAttribute('data-scroll-more', 'right'))
    await expect(getComputedStyle(text).maskImage).toContain('gradient')
    await expect(canvas.getByRole('region', { name: 'Vérifications' })).toBe(text)
    await expect(text).toHaveAttribute('tabindex', '0')
    text.scrollLeft = 60
    await waitFor(() => expect(text).toHaveAttribute('data-scroll-more', 'both'))
    text.scrollLeft = text.scrollWidth
    await waitFor(() => expect(text).toHaveAttribute('data-scroll-more', 'left'))
    text.scrollLeft = 0
    await waitFor(() => expect(text).toHaveAttribute('data-scroll-more', 'right'))

    await expect(frame('buttons')).toHaveAttribute('data-scroll-more', 'right')
    await expect(frame('buttons')).not.toHaveAttribute('tabindex')
    await expect(frame('fits')).not.toHaveAttribute('data-scroll-more')
    await expect(frame('fits')).not.toHaveAttribute('tabindex')
  },
}

// The frame only exists once `stacked` is off: the hint must follow the scroll there too.
export const StackedTurnedOff: Story = {
  render: () => ({
    components: { PrButton, PrTable },
    setup: () => ({ stacked: ref(true) }),
    template: `
      <div style="display: grid; gap: 1rem; width: 320px;">
        <PrButton size="sm" variant="secondary" @click="stacked = !stacked">Changer l'affichage</PrButton>
        <PrTable caption="Vérifications" caption-hidden :stacked="stacked">${wideRows}</PrTable>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Changer l\'affichage' }))
    const frame = canvasElement.querySelector<HTMLElement>('.pr-table-wrap')!
    await waitFor(() => expect(frame).toHaveAttribute('data-scroll-more', 'right'))
    frame.scrollLeft = frame.scrollWidth
    await waitFor(() => expect(frame).toHaveAttribute('data-scroll-more', 'left'))
  },
}

// `stacked`: in a narrow column, a card per row, so the buttons are never out of sight. A `data-label`
// on a cell shows the name of its column. The same table keeps its columns when there is room.
export const Stacked: Story = {
  render: () => ({
    components: { PrBadge, PrButton, PrTable },
    setup: () => ({ widths: ['320px', '800px'] }),
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;">
        <div v-for="width in widths" :key="width" :data-testid="width" :style="{ width }">
          <PrTable :caption="'Certificats, ' + width" caption-hidden stacked>
            <thead><tr><th>Titulaire</th><th>Examen</th><th>Réussi le</th><th>Statut</th><th><span class="pr:sr-only">Actions</span></th></tr></thead>
            <tbody>
              <tr v-for="name in ['Camille MARTIN', 'Alex DURAND']" :key="name">
                <td><strong>{{ name }}</strong></td>
                <td>Accompagnement des élèves</td>
                <td data-label="Réussi le">12/09/2026</td>
                <td data-label="Statut"><PrBadge variant="warning">En attente de signature</PrBadge></td>
                <td><div style="display: flex; justify-content: flex-end; gap: 0.5rem;"><PrButton size="sm" variant="secondary">Voir</PrButton><PrButton size="sm">Signer</PrButton></div></td>
              </tr>
            </tbody>
          </PrTable>
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const narrow = canvas.getByTestId('320px')
    const box = narrow.getBoundingClientRect()
    for (const button of within(narrow).getAllByRole('button')) {
      await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(box.right)
    }
    const [first, second] = Array.from(narrow.querySelectorAll<HTMLElement>('tbody tr'))
    await expect(second.getBoundingClientRect().top).toBeGreaterThan(first.getBoundingClientRect().bottom)
    await expect(getComputedStyle(narrow.querySelector('td[data-label]')!, '::before').content).toContain('Réussi le')
    await expect(narrow.querySelector('.pr-table-wrap')).not.toHaveAttribute('data-scroll-more')

    const cells = Array.from(canvas.getByTestId('800px').querySelectorAll('tbody tr:first-child td'))
    await expect(new Set(cells.map(cell => cell.getBoundingClientRect().top)).size).toBe(1)
    await expect(getComputedStyle(cells[2], '::before').content).toBe('none')
  },
}

// A class of the app on a cell wins over the default alignment and padding (its Tailwind utilities are in a layer).
export const AlignedByClass: Story = {
  render: () => ({
    components: { PrTable },
    template: `
      <component is="style">@layer utilities { .app-right { text-align: right; } .app-center { text-align: center; } .app-py-6 { padding-block: 1.5rem; } }</component>
      <PrTable caption="Heures par antenne">
        <thead><tr><th>Antenne</th><th class="app-right">Heures</th></tr></thead>
        <tbody>
          <tr><td>Lyon</td><td class="app-right">128</td></tr>
          <tr><td class="app-center app-py-6" colspan="2">Aucune autre antenne</td></tr>
        </tbody>
      </PrTable>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [name, hours, empty] = Array.from(canvasElement.querySelectorAll('td')).map(cell => getComputedStyle(cell))
    const [first, second] = Array.from(canvasElement.querySelectorAll('th')).map(cell => getComputedStyle(cell))
    await expect([first.textAlign, second.textAlign]).toEqual(['left', 'right'])
    await expect([name.textAlign, hours.textAlign, empty.textAlign]).toEqual(['left', 'right', 'center'])
    await expect([name.paddingTop, empty.paddingTop, empty.paddingLeft]).toEqual(['12px', '24px', '12px'])
  },
}

// `min-width`: fixed columns are no longer squeezed on a phone, the table scrolls in its frame. A
// table without it keeps the width of its frame, and the cards of `stacked` ignore it.
export const MinWidth: Story = {
  render: () => ({
    components: { PrButton, PrTable },
    setup: () => ({
      tables: [
        { id: 'default', props: {} },
        { id: 'min-width', props: { minWidth: '36rem' } },
        { id: 'stacked', props: { minWidth: '36rem', stacked: true } },
      ],
    }),
    template: `
      <component is="style">.fixed-columns table { table-layout: fixed; }</component>
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; width: 358px; max-width: 100%;">
        <div v-for="table in tables" :key="table.id" :data-testid="table.id">
          <PrTable v-bind="table.props" class="fixed-columns" caption="Équipe" caption-hidden variant="borderless">
            <thead><tr><th style="width: 34%">Bénévole</th><th style="width: 26%">Postes</th><th style="width: 22%">Dernière connexion</th><th style="width: 18%"><span class="pr:sr-only">Fiche</span></th></tr></thead>
            <tbody><tr><td>Camille MARTIN</td><td>Formatrice</td><td>12/09/2026 à 14:05</td><td><PrButton size="sm" variant="ghost">Voir dans PIO</PrButton></td></tr></tbody>
          </PrTable>
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const width = (id: string) => canvas.getByTestId(id).querySelector('table')!.getBoundingClientRect().width
    await expect(width('default')).toBe(358)
    await expect(width('min-width')).toBe(576)
    await expect(width('stacked')).toBe(358)
    await waitFor(() => expect(canvas.getByTestId('min-width').querySelector('.pr-table-wrap')).toHaveAttribute('data-scroll-more', 'right'))
    await expect(canvas.getByTestId('min-width').getBoundingClientRect().width).toBe(358)
  },
}
