import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrRadioGroup } from '../../../../components/molecules/RadioGroup'
import '../../../stories.css'

const options = [
  { label: 'Faible', value: 'low', description: 'Traitement standard.' },
  { label: 'Normale', value: 'normal', description: 'Priorite par defaut.' },
  { label: 'Haute', value: 'high', description: 'A traiter rapidement.' },
]

// reka checks the radio a tick after the focus moves, only while the arrow key is still down
// (a person holds it longer than that): press, wait for the value, then release.
async function pressArrow(key: 'ArrowDown' | 'ArrowUp', check: () => Promise<void>) {
  await userEvent.keyboard(`{${key}>}`)
  await waitFor(check)
  await userEvent.keyboard(`{/${key}}`)
}

const meta = {
  title: 'Forms/RadioGroup',
  component: PrRadioGroup,
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal'],
    },
  },
  args: {
    label: 'Priorite',
    options,
    orientation: 'vertical',
    disabled: false,
    required: false,
  },
} satisfies Meta<typeof PrRadioGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrRadioGroup },
    setup() {
      const value = ref('normal')
      return { args, value }
    },
    template: `
      <div style="display: grid; gap: 1rem; max-width: 28rem;">
        <PrRadioGroup v-model="value" v-bind="args" />
        <output data-testid="value">{{ value }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('radiogroup', { name: 'Priorite' })
    const low = within(group).getByRole('radio', { name: 'Faible' })
    const normal = within(group).getByRole('radio', { name: 'Normale' })
    const high = within(group).getByRole('radio', { name: 'Haute' })

    await step('Tab enters the group on the checked radio', async () => {
      // Start from the page, not from a radio, so Tab really enters the group.
      ;(document.activeElement as HTMLElement | null)?.blur()
      await userEvent.tab()
      await expect(normal).toHaveFocus()
      await expect(normal).toHaveAttribute('aria-checked', 'true')
      await expect(normal).toHaveAccessibleDescription('Priorite par defaut.')
    })

    await step('Arrow keys move the focus and select', async () => {
      const value = canvas.getByTestId('value')
      await pressArrow('ArrowDown', () => expect(value).toHaveTextContent('high'))
      await expect(high).toHaveFocus()
      await expect(high).toHaveAttribute('aria-checked', 'true')
      await expect(normal).toHaveAttribute('aria-checked', 'false')
      // The last radio wraps around to the first one.
      await pressArrow('ArrowDown', () => expect(value).toHaveTextContent('low'))
      await expect(low).toHaveFocus()
      await pressArrow('ArrowUp', () => expect(value).toHaveTextContent('high'))
      await expect(high).toHaveFocus()
    })

    await step('Tab leaves the group in one stop, Shift+Tab comes back on the checked radio', async () => {
      await userEvent.tab()
      await expect(group).not.toContainElement(document.activeElement as HTMLElement)
      await userEvent.tab({ shift: true })
      await expect(high).toHaveFocus()
    })

    await step('A click on the text of an option selects it', async () => {
      await userEvent.click(canvas.getByText('Traitement standard.'))
      await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('low'))
      await expect(low).toHaveAttribute('aria-checked', 'true')
    })
  },
}

export const States: Story = {
  render: () => ({
    components: { PrRadioGroup },
    setup() {
      return { options }
    },
    template: `
      <div class="story-column">
        <PrRadioGroup model-value="normal" label="Vertical" :options="options" />
        <PrRadioGroup model-value="high" label="Horizontal" :options="options" orientation="horizontal" />
        <PrRadioGroup model-value="low" label="Desactive" :options="options" disabled />
        <PrRadioGroup model-value="" label="Avec erreur" :options="options" error="Merci de choisir une priorite." />
      </div>
    `,
  }),
}

/** In a Blade form, without v-model: `name` posts the checked value, a disabled option is skipped by the arrows. */
export const InANativeForm: Story = {
  render: () => ({
    components: { PrRadioGroup },
    setup: () => ({
      options: [
        { label: 'Faible', value: 'low' },
        { label: 'Normale', value: 'normal', disabled: true },
        { label: 'Haute', value: 'high' },
      ],
    }),
    template: `
      <form data-testid="form" @submit.prevent>
        <PrRadioGroup label="Priorite" name="priority" default-value="low" :options="options" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    await expect(new FormData(form).get('priority')).toBe('low')
    await expect(canvas.getByRole('radio', { name: 'Normale' })).toBeDisabled()

    await userEvent.click(canvas.getByRole('radio', { name: 'Faible' }))
    // The disabled "Normale" is skipped: the focus and the value go to "Haute".
    await pressArrow('ArrowDown', () => expect(new FormData(form).get('priority')).toBe('high'))
    await expect(canvas.getByRole('radio', { name: 'Haute' })).toHaveFocus()
  },
}
