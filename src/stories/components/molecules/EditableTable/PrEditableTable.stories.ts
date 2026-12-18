import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrEditableTable, type PrEditableTableColumn, type PrEditableTableRow } from '../../../../components/molecules/EditableTable'
import '../../../stories.css'

// A table to fill in, for a case study: the timeline of a situation, the actors and their roles.
// A real table on a wide screen; a card per row, each field with its label, in a narrow space.
const columns: PrEditableTableColumn[] = [
  { key: 'date', label: 'Date', type: 'date', required: true, width: '11rem' },
  { key: 'event', label: 'Événement', type: 'textarea', required: true, hint: 'Ce qui s\'est passé, en une ou deux phrases.' },
  {
    key: 'actor',
    label: 'Qui agit',
    type: 'select',
    width: '12rem',
    options: [
      { label: 'Élève', value: 'pupil' },
      { label: 'Famille', value: 'family' },
      { label: 'CPE', value: 'cpe' },
      { label: 'Enseignant', value: 'teacher' },
    ],
  },
  { key: 'days', label: 'Jours après', type: 'number', min: 0, width: '8rem' },
]

const filled: PrEditableTableRow[] = [
  { date: '2026-09-14', event: 'Moqueries répétées en récréation, signalées par une camarade.', actor: 'pupil', days: 0 },
  { date: '2026-09-18', event: 'Entretien de la CPE avec l\'élève.', actor: 'cpe', days: 4 },
]

const meta = {
  title: 'Forms/EditableTable',
  component: PrEditableTable,
  tags: ['autodocs'],
  args: {
    columns,
    caption: 'Chronologie des faits',
    defaultValue: filled,
    minRows: 1,
    maxRows: 8,
  },
} satisfies Meta<typeof PrEditableTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Add a row (the focus goes into it), fill it, remove another one (the focus goes to its neighbour), undo. */
export const Interaction: Story = {
  render: (args) => ({
    components: { PrEditableTable },
    setup() {
      const rows = ref<PrEditableTableRow[]>(filled.map((row) => ({ ...row })))
      return { args, rows }
    },
    template: `
      <div class="story-column" style="max-width: 60rem">
        <PrEditableTable v-bind="args" v-model="rows" :default-value="undefined" />
        <p data-testid="count">{{ rows.length }} lignes, dernier événement : {{ rows[rows.length - 1]?.event || 'aucun' }}</p>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole('button', { name: 'Ajouter une ligne' }))
    const date = canvas.getByRole('textbox', { name: 'Événement, ligne 3' })
    await waitFor(() => expect(canvas.getByLabelText('Date, ligne 3')).toHaveFocus())
    await userEvent.type(date, 'Rencontre avec la famille')
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Qui agit, ligne 3' }), 'family')
    await expect(canvas.getByTestId('count')).toHaveTextContent('3 lignes, dernier événement : Rencontre avec la famille')

    await userEvent.click(canvas.getByRole('button', { name: 'Supprimer la ligne 1' }))
    await expect(canvas.getByTestId('count')).toHaveTextContent('2 lignes')
    await waitFor(() => expect(canvas.getByLabelText('Date, ligne 1')).toHaveFocus())
    await expect(canvas.getByLabelText('Date, ligne 1')).toHaveValue('2026-09-18')

    await userEvent.click(canvas.getByRole('button', { name: 'Annuler la suppression' }))
    await expect(canvas.getByTestId('count')).toHaveTextContent('3 lignes')
    await expect(canvas.getByLabelText('Date, ligne 1')).toHaveValue('2026-09-14')
  },
}

/** A narrow space (a side panel, a phone): a card per row, each field with its visible label. */
export const Narrow: Story = {
  render: (args) => ({
    components: { PrEditableTable },
    setup: () => ({ args }),
    template: '<div style="max-width: 20rem"><PrEditableTable v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Ligne 1')).toBeVisible()
    const visibleLabel = canvasElement.querySelector<HTMLLabelElement>('label.pr-editable-table__label')
    await expect(visibleLabel).toBeVisible()
    // No sideways scroll: the cards fit the space.
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth + 1)
  },
}

/** In a Blade form, without v-model: each cell posts as `timeline[0][date]`, Laravel's errors land on their cells. */
export const InAForm: Story = {
  args: {
    name: 'timeline',
    errors: {
      'timeline.1.date': ['La date doit suivre celle de la ligne précédente.'],
      'timeline.1.days': 'Le nombre de jours doit être positif.',
    },
  },
  render: (args) => ({
    components: { PrEditableTable },
    setup: () => ({ args }),
    template: '<form class="story-column" style="max-width: 60rem" @submit.prevent><PrEditableTable v-bind="args" /></form>',
  }),
}

/** The answer as submitted, or its correction: text only, no field. */
export const Readonly: Story = {
  args: { readonly: true },
}

/** Nothing yet: the add button is the way in. */
export const Empty: Story = {
  args: { defaultValue: [], minRows: 0, emptyText: 'Aucun événement pour le moment.' },
}
