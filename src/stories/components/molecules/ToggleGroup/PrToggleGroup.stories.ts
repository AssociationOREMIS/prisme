import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrToggleGroup } from '../../../../components/molecules/ToggleGroup'
import '../../../stories.css'

const items = [
  { label: 'Jour', value: 'day' },
  { label: 'Semaine', value: 'week' },
  { label: 'Mois', value: 'month' },
]

const meta = {
  title: 'Actions/ToggleGroup',
  component: PrToggleGroup,
  tags: ['autodocs'],
  args: {
    items,
    type: 'single',
    ariaLabel: 'Vue',
  },
} satisfies Meta<typeof PrToggleGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrToggleGroup },
    setup() {
      const value = ref('week')
      return { args, value }
    },
    template: '<PrToggleGroup v-model="value" v-bind="args" />',
  }),
  // The colored block is exactly behind the selected item, the last one included.
  play: async ({ canvasElement }) => {
    const last = within(canvasElement).getByRole('button', { name: 'Mois' })
    await userEvent.click(last)
    const group = last.parentElement!
    await waitFor(() => {
      // `translate` is a percentage of the block's width.
      const block = getComputedStyle(group, '::before')
      const left = group.getBoundingClientRect().left + group.clientLeft + parseFloat(block.left) + parseFloat(block.width) * parseFloat(block.translate) / 100
      expect(Math.abs(left - last.getBoundingClientRect().left)).toBeLessThan(1)
      expect(Math.abs(parseFloat(block.width) - last.getBoundingClientRect().width)).toBeLessThan(1)
    })
  },
}

export const Multiple: Story = {
  render: () => ({
    components: { PrToggleGroup },
    setup() {
      const value = ref(['day', 'week'])
      return { items, value }
    },
    template: '<PrToggleGroup v-model="value" type="multiple" :items="items" aria-label="Vues affichees" />',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrToggleGroup },
    setup() {
      const disabledValue = ref('week')
      const errorValue = ref('')
      return { items, disabledValue, errorValue }
    },
    template: `
      <div class="story-column">
        <PrToggleGroup v-model="disabledValue" :items="items" disabled aria-label="Vue (desactive)" />
        <PrToggleGroup v-model="errorValue" :items="items" error="Merci de choisir une vue." aria-label="Vue (erreur)" />
        <PrToggleGroup v-model="disabledValue" :items="items" hint="La vue par defaut est Semaine." aria-label="Vue (astuce)" />
      </div>
    `,
  }),
}

// A field like the others: a visible label names the group for screen readers (no aria-label needed).
export const WithLabel: Story = {
  render: () => ({
    components: { PrToggleGroup },
    setup() {
      return { items: [{ label: 'Collège', value: 'college' }, { label: 'Lycée', value: 'lycee' }] }
    },
    template: '<PrToggleGroup label="Établissement" :items="items" required hint="Celui de l\'élève accompagné" />',
  }),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'Établissement' })).toBeTruthy()
  },
}
