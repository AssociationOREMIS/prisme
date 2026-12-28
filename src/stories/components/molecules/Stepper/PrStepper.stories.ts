import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrStepper } from '../../../../components/molecules/Stepper'
import '../../../stories.css'

const steps = [
  { label: 'Informations', description: 'Identité et coordonnées' },
  { label: 'Documents', description: 'Pièces justificatives' },
  { label: 'Validation', description: 'Vérification finale' },
  { label: 'Confirmation', description: 'Récapitulatif' },
]

const meta = {
  title: 'Navigation/Stepper',
  component: PrStepper,
  tags: ['autodocs'],
  args: {
    steps,
    orientation: 'horizontal',
    linear: false,
  },
} satisfies Meta<typeof PrStepper>

export default meta
type Story = StoryObj<typeof meta>

// The item (not its button) carries aria-current="true" for the active step.
const itemOf = (trigger: HTMLElement) => trigger.closest('.pr-stepper__item') as HTMLElement

export const Default: Story = {
  render: (args) => ({
    components: { PrStepper },
    setup() {
      const step = ref(2)
      return { args, step }
    },
    template: `
      <div style="display: grid; gap: 1rem;">
        <PrStepper v-model="step" v-bind="args" />
        <output data-testid="value">{{ step }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Étapes' })
    const [first, second, third] = ['Informations', 'Documents', 'Validation']
      .map((label, index) => within(group).getByRole('button', { name: `Étape ${index + 1} ${label}` }))
    const value = canvas.getByTestId('value')

    await step('The current step is marked', async () => {
      await expect(itemOf(second)).toHaveAttribute('aria-current', 'true')
      await expect(itemOf(first)).not.toHaveAttribute('aria-current')
      await expect(itemOf(first)).toHaveAttribute('data-state', 'completed')
      await expect(second).toHaveAccessibleDescription('Pièces justificatives')
      // The French status is read by screen readers (sr-only, not display: none), reka's English one is hidden.
      const statuses = Array.from(canvasElement.querySelectorAll<HTMLElement>('[role="status"]'))
      const french = statuses.find(status => status.hasAttribute('data-pr-stepper-status'))!
      await expect(french).toHaveTextContent('Étape 2 sur 4')
      await expect(getComputedStyle(french).display).not.toBe('none')
      for (const other of statuses.filter(status => status !== french)) await expect(getComputedStyle(other).display).toBe('none')
      // An upcoming step has the muted indicator of its state (reka's `inactive`).
      await expect(itemOf(third)).toHaveAttribute('data-state', 'inactive')
      await expect(getComputedStyle(itemOf(third).querySelector('.pr-stepper__indicator')!).backgroundColor).not.toBe(getComputedStyle(itemOf(second).querySelector('.pr-stepper__indicator')!).backgroundColor)
    })

    await step('Tab reaches the first step, arrows move between steps without selecting', async () => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      await userEvent.tab()
      await expect(first).toHaveFocus()
      await userEvent.keyboard('{ArrowRight}')
      await expect(second).toHaveFocus()
      await userEvent.keyboard('{ArrowRight}')
      await expect(third).toHaveFocus()
      await expect(value).toHaveTextContent('2')
    })

    await step('Enter goes to the focused step', async () => {
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(value).toHaveTextContent('3'))
      await expect(itemOf(third)).toHaveAttribute('aria-current', 'true')
      await expect(itemOf(second)).not.toHaveAttribute('aria-current')
      await expect(itemOf(second)).toHaveAttribute('data-state', 'completed')
      await expect(third).toHaveFocus()
    })

    await step('Arrows stop at the first step (no wrap), Space selects it', async () => {
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
      await expect(first).toHaveFocus()
      await userEvent.keyboard(' ')
      await waitFor(() => expect(value).toHaveTextContent('1'))
      await expect(itemOf(first)).toHaveAttribute('aria-current', 'true')
    })

    await step('A click on a step selects it', async () => {
      await userEvent.click(second)
      await waitFor(() => expect(value).toHaveTextContent('2'))
      await expect(itemOf(second)).toHaveAttribute('aria-current', 'true')
    })
  },
}

/** `linear`: only the steps already reached and the next one can be chosen. */
export const Linear: Story = {
  render: () => ({
    components: { PrStepper },
    setup() {
      const step = ref(1)
      return { step, steps }
    },
    template: `
      <div style="display: grid; gap: 1rem;">
        <PrStepper v-model="step" :steps="steps" linear />
        <output data-testid="value">{{ step }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const value = canvas.getByTestId('value')
    const next = canvas.getByRole('button', { name: 'Étape 2 Documents' })
    const later = canvas.getByRole('button', { name: 'Étape 3 Validation' })

    // Steps beyond the next one are disabled buttons, out of the tab order.
    await expect(next).toBeEnabled()
    await expect(later).toBeDisabled()

    await userEvent.click(next)
    await waitFor(() => expect(value).toHaveTextContent('2'))
    // Reaching step 2 unlocks step 3.
    await waitFor(() => expect(later).toBeEnabled())
    await expect(canvas.getByRole('button', { name: 'Étape 4 Confirmation' })).toBeDisabled()
  },
}

export const States: Story = {
  render: () => ({
    components: { PrStepper },
    setup() {
      return { steps }
    },
    template: `
      <div class="story-column">
        <div>
          <p style="margin: 0 0 0.75rem; font-size: var(--pr-font-size-sm); color: var(--pr-color-text-muted)">Étape 1, début</p>
          <PrStepper :model-value="1" :steps="steps" />
        </div>
        <div>
          <p style="margin: 0 0 0.75rem; font-size: var(--pr-font-size-sm); color: var(--pr-color-text-muted)">Étape 3, en cours</p>
          <PrStepper :model-value="3" :steps="steps" />
        </div>
        <div>
          <p style="margin: 0 0 0.75rem; font-size: var(--pr-font-size-sm); color: var(--pr-color-text-muted)">Terminé</p>
          <PrStepper :model-value="5" :steps="steps" />
        </div>
      </div>
    `,
  }),
}

export const Vertical: Story = {
  render: () => ({
    components: { PrStepper },
    setup() {
      const step = ref(2)
      return { step, steps }
    },
    template: '<PrStepper v-model="step" :steps="steps" orientation="vertical" />',
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrStepper },
    setup() {
      const step = ref(2)
      return { args, step }
    },
    template: '<PrStepper v-model="step" v-bind="args" />',
  }),
}

// The steps share the width: the line of each one reaches the next circle, and the descriptions never touch.
export const SharedWidth: Story = {
  render: () => ({
    components: { PrStepper },
    setup: () => ({ steps }),
    template: '<div style="width: 56rem; max-width: 100%;"><PrStepper :model-value="2" :steps="steps" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const boxes = (selector: string) => Array.from(canvasElement.querySelectorAll(selector)).map(element => element.getBoundingClientRect())
    const circles = boxes('.pr-stepper__indicator')
    const lines = boxes('.pr-stepper__separator')
    const descriptions = boxes('.pr-stepper__description')
    await expect(lines).toHaveLength(3)
    for (const [index, line] of lines.entries()) {
      await expect(line.left - circles[index].right).toBeLessThanOrEqual(8)
      await expect(Math.abs(circles[index + 1].left - line.right)).toBeLessThanOrEqual(8)
      await expect(descriptions[index + 1].left - descriptions[index].right).toBeGreaterThanOrEqual(8)
    }
  },
}

// In a narrow column the row scrolls: it opens on the current step. Four short steps fit without scrolling.
export const CurrentStepInView: Story = {
  render: () => ({
    components: { PrStepper },
    setup: () => ({
      short: ['Modèle', 'Contenu', 'Signature', 'Diffusion'].map(label => ({ label })),
      long: ['Informations', 'Coordonnées', 'Documents', 'Disponibilités', 'Validation', 'Confirmation'].map(label => ({ label })),
    }),
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; width: 288px; max-width: 100%;">
        <PrStepper :model-value="6" :steps="long" aria-label="Inscription" />
        <PrStepper :model-value="4" :steps="short" aria-label="Arrêté" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas.getByRole('group', { name: 'Inscription' })
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth)
    const current = row.querySelector('[aria-current="true"]')!.getBoundingClientRect()
    await expect(current.left).toBeGreaterThanOrEqual(row.getBoundingClientRect().left)
    await expect(current.right).toBeLessThanOrEqual(row.getBoundingClientRect().right + 1)

    const short = canvas.getByRole('group', { name: 'Arrêté' })
    await expect(short.scrollWidth).toBeLessThanOrEqual(short.clientWidth)
  },
}

// The page re-renders with a new array of the same steps: the row stays where the person scrolled it.
export const KeepsManualScroll: Story = {
  render: () => ({
    components: { PrStepper },
    setup: () => ({ count: ref(0), labels: ['Informations', 'Coordonnées', 'Documents', 'Disponibilités', 'Validation', 'Confirmation'] }),
    template: `
      <div style="width: 18rem; max-width: 100%;">
        <button type="button" @click="count++">Compteur {{ count }}</button>
        <PrStepper :model-value="1" :steps="labels.map(label => ({ label }))" aria-label="Inscription" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas.getByRole('group', { name: 'Inscription' })
    await document.fonts.ready
    row.scrollLeft = 80
    await expect(row.scrollLeft).toBe(80)
    await userEvent.click(canvas.getByRole('button', { name: 'Compteur 0' }))
    await expect(canvas.getByRole('button', { name: 'Compteur 1' })).toBeVisible()
    await expect(row.scrollLeft).toBe(80)
  },
}
