import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrRubric, type PrRubricCriterion, type PrRubricPoints, type PrRubricResult } from '../../../../components/molecules/Rubric'
import '../../../stories.css'

// A practical exam or a case study, graded by an examiner: one criterion per line, one level per
// column (a table on a wide screen, stacked cards on a phone).
const criteria: PrRubricCriterion[] = [
  {
    id: 'listen',
    label: 'Écoute active',
    description: 'Laisse parler l\'élève, reformule ce qu\'il dit.',
    points: 4,
    group: 'Accueil de l\'élève',
    descriptors: {
      not_acquired: 'Coupe la parole, juge.',
      partial: 'Écoute, mais reformule peu.',
      acquired: 'Reformule et vérifie avoir compris.',
    },
  },
  {
    id: 'safety',
    label: 'Mise en sécurité',
    description: 'Repère un danger immédiat et alerte.',
    points: 6,
    eliminatory: true,
    group: 'Accueil de l\'élève',
  },
  { id: 'orient', label: 'Orientation vers un adulte relais', points: 5, group: 'Suite donnée' },
  { id: 'report', label: 'Compte rendu écrit', points: 5, group: 'Suite donnée' },
]

const meta = {
  title: 'Forms/Rubric',
  component: PrRubric,
  tags: ['autodocs'],
  argTypes: {
    thresholdUnit: { control: 'select', options: ['percent', 'points'] },
  },
  args: {
    label: 'Grille d\'évaluation',
    criteria,
    passThreshold: 60,
    thresholdUnit: 'percent',
  },
} satisfies Meta<typeof PrRubric>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrRubric },
    setup() {
      const value = ref<Record<string, string>>({ listen: 'partial' })
      const status = ref('')
      const onChange = (result: PrRubricResult) => {
        status.value = result.status
      }
      return { args, value, status, onChange }
    },
    template: `
      <div style="display: grid; gap: 1rem;">
        <PrRubric v-bind="args" v-model="value" with-comments @change="onChange" />
        <output data-testid="status">{{ status }}</output>
      </div>
    `,
  }),
}

// Grading with the keyboard: Tab enters a criterion, the arrow keys choose its level, the total and
// the verdict follow, a not acquired eliminatory criterion eliminates.
/** Points typed by hand: no level, a number from 0 to the criterion's points (half points by default). */
export const ManualPoints: Story = {
  args: { scoring: 'points' },
  render: args => ({
    components: { PrRubric },
    setup() {
      const points = ref<PrRubricPoints>({})
      return { args, points }
    },
    template: '<PrRubric v-bind="args" v-model:points="points" with-comments />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByRole('spinbutton', { name: 'Écoute active : points (sur 4)' })
    await userEvent.type(field, '2.5')
    await userEvent.tab()
    await waitFor(() => expect(canvasElement.querySelector('.pr-rubric__total')?.textContent).toContain('2,5'))
  },
}

/** A level first, then the examiner may adjust its points: a new level gives its own points again. */
export const AdjustablePoints: Story = {
  args: { scoring: 'both' },
  render: args => ({
    components: { PrRubric },
    setup() {
      const value = ref<Record<string, string>>({ listen: 'partial' })
      const points = ref<PrRubricPoints>({ listen: 2 })
      return { args, value, points }
    },
    template: '<PrRubric v-bind="args" v-model="value" v-model:points="points" />',
  }),
}

/** Each criterion its own way: here the first in points only, the others by levels. */
export const MixedScoring: Story = {
  args: {
    criteria: criteria.map((criterion, index) => (index === 0 ? { ...criterion, scoring: 'points' as const } : criterion)),
  },
}

export const Interaction: Story = {
  render: args => ({
    components: { PrRubric },
    setup: () => ({ args }),
    template: '<PrRubric v-bind="args" name="grading" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Grille d\'évaluation' })).toBeInTheDocument()

    const listen = within(canvas.getByRole('radiogroup', { name: 'Écoute active' }))
    listen.getByRole('radio', { name: /^Non acquis/ }).focus()
    await userEvent.keyboard(' ')
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(listen.getByRole('radio', { name: /^Partiel/ })).toBeChecked())
    await expect(canvasElement.querySelector('.pr-rubric__total')).toHaveTextContent('2 / 20 points')

    const safety = within(canvas.getByRole('radiogroup', { name: 'Mise en sécurité Éliminatoire' }))
    safety.getByRole('radio', { name: /^Acquis/ }).focus()
    await userEvent.keyboard(' ')
    await waitFor(() => expect(canvasElement.querySelector('.pr-rubric__total')).toHaveTextContent('8 / 20 points'))
    await expect(canvasElement.querySelector('.pr-rubric__status')).toHaveTextContent('Notation incomplète')

    // Back to « Non acquis » with the arrows: eliminated, said beside the criterion and in the verdict.
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await waitFor(() => expect(safety.getByRole('radio', { name: /^Non acquis/ })).toBeChecked())
    await expect(canvas.getByText('Critère éliminatoire non acquis')).toBeVisible()
    await expect(canvasElement.querySelector('.pr-rubric__status')).toHaveTextContent('Éliminé')

    // Polite announcement of the new total, read after a short pause.
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(/^Total : 2 \/ 20 points/))
  },
}

// A level suggested by the app (an automatic pre-grading): marked, never chosen for the examiner.
export const Suggested: Story = {
  args: {
    suggested: { listen: 'acquired', orient: 'partial' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const listen = within(canvas.getByRole('radiogroup', { name: 'Écoute active' }))
    const suggested = listen.getByRole('radio', { name: /Suggéré$/ })
    await expect(suggested).not.toBeChecked()
    await expect(suggested).toHaveAccessibleName('Acquis 4 points Suggéré')
  },
}

// The result shown to the candidate: the level obtained on each criterion, no field.
export const ReadOnly: Story = {
  args: {
    readonly: true,
    modelValue: { listen: 'acquired', safety: 'acquired', orient: 'partial', report: 'not_acquired' },
    comments: { report: 'Le compte rendu n\'a pas été rendu.' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('radio')).toBeNull()
    await expect(canvas.queryByRole('textbox')).toBeNull()
    await expect(canvasElement.querySelector('.pr-rubric__total')).toHaveTextContent('12,5 / 20 points')
    await expect(canvasElement.querySelector('.pr-rubric__status')).toHaveTextContent('Réussi')
    await expect(canvas.getByText('Le compte rendu n\'a pas été rendu.')).toBeVisible()
  },
}

// In a Blade form, without v-model: each criterion posts its level, its points and its comment.
export const InANativeForm: Story = {
  render: args => ({
    components: { PrRubric },
    setup: () => ({ args }),
    template: `
      <form data-testid="form" @submit.prevent>
        <PrRubric
          v-bind="args"
          name="grading"
          points-name="grading_points"
          comments-name="grading_comments"
          :default-value="{ listen: 'acquired' }"
        />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    await expect(new FormData(form).get('grading[listen]')).toBe('acquired')
    await expect(new FormData(form).get('grading_points[listen]')).toBe('4')

    await userEvent.click(within(canvas.getByRole('radiogroup', { name: 'Compte rendu écrit' })).getByRole('radio', { name: /^Partiel/ }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Commentaire : Compte rendu écrit' }), 'Incomplet')
    await waitFor(() => expect(new FormData(form).get('grading[report]')).toBe('partial'))
    await expect(new FormData(form).get('grading_points[report]')).toBe('2.5')
    await expect(new FormData(form).get('grading_comments[report]')).toBe('Incomplet')
  },
}

// Four levels of its own, a threshold in points.
export const CustomLevels: Story = {
  args: {
    criteria: criteria.slice(2),
    levels: [
      { value: 'absent', label: 'Absent', factor: 0, description: 'Rien n\'est fait.' },
      { value: 'start', label: 'Débutant', factor: 0.25 },
      { value: 'ok', label: 'Satisfaisant', factor: 0.75 },
      { value: 'expert', label: 'Expert', factor: 1, description: 'Pourrait le montrer à d\'autres.' },
    ],
    passThreshold: 6,
    thresholdUnit: 'points',
    defaultValue: { orient: 'ok', report: 'start' },
  },
}

// WCAG 1.4.10: at 320 px (a small phone, or 400 % zoom), the criteria are stacked cards and nothing
// makes the page scroll sideways.
export const Narrow: Story = {
  render: args => ({
    components: { PrRubric },
    setup: () => ({ args }),
    template: `
      <div data-testid="column" style="box-sizing: border-box; width: 320px; max-width: 100%;">
        <PrRubric v-bind="args" with-comments :suggested="{ listen: 'partial' }" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const column = canvas.getByTestId('column')
    await waitFor(() => expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth))
    const box = column.getBoundingClientRect()
    const sticking = Array.from(column.querySelectorAll<HTMLElement>('*')).filter((element) => {
      const rect = element.getBoundingClientRect()
      return rect.width > 1 && (rect.right > box.right + 1 || rect.left < box.left - 1) && !element.closest('.pr\\:sr-only, [class*="sr-only"]')
    })
    await expect(sticking.map(element => element.className)).toEqual([])
    // Stacked: the column headers of the wide layout are not shown.
    await expect(canvasElement.querySelector('.pr-rubric__head')).not.toBeVisible()
  },
}
