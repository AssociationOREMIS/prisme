import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrTextarea } from '../../../../components/atoms/Textarea'
import { PrSaveStatus } from '../../../../components/molecules/SaveStatus'
import { usePrAutosave } from '../../../../composables/usePrAutosave'
import '../../../stories.css'

const meta = {
  title: 'Feedback/SaveStatus',
  component: PrSaveStatus,
  tags: ['autodocs'],
  argTypes: {
    status: { control: 'select', options: ['idle', 'saving', 'saved', 'offline', 'error'] },
  },
  args: {
    status: 'saved',
    savedAt: Date.now() - 12_000,
    retryable: false,
  },
} satisfies Meta<typeof PrSaveStatus>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Each state pairs an icon with a text: the colour is never alone. */
export const States: Story = {
  render: () => ({
    components: { PrSaveStatus },
    setup: () => ({ now: Date.now() }),
    template: `
      <div class="story-column">
        <PrSaveStatus status="saving" />
        <PrSaveStatus status="saved" :saved-at="now - 3 * 60_000" />
        <PrSaveStatus status="offline" />
        <PrSaveStatus status="error" retryable />
      </div>
    `,
  }),
}

const STORAGE_KEY = 'prisme-story-autosave'

/**
 * Wired to `usePrAutosave`, with a fake save that fails once: the failure is said (and read to
 * screen readers), « Réessayer » sends again at once, and the return to normal is read too.
 */
export const Interaction: Story = {
  render: () => ({
    components: { PrSaveStatus, PrTextarea },
    setup() {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Storage blocked: the demo still saves.
      }

      const answer = ref('')
      const calls = ref(0)
      const { status, lastSavedAt, flush } = usePrAutosave(answer, {
        storageKey: STORAGE_KEY,
        debounce: 300,
        // Long enough to press « Réessayer » before the automatic new try.
        retryDelay: 30_000,
        save: async () => {
          calls.value += 1
          await new Promise((resolve) => setTimeout(resolve, 150))
          if (calls.value === 1) throw new Error('Service indisponible')
        },
      })

      return { answer, status, lastSavedAt, flush }
    },
    template: `
      <div class="story-column" style="max-width: 32rem">
        <PrTextarea v-model="answer" label="Votre analyse de la situation" :rows="4" />
        <PrSaveStatus :status="status" :saved-at="lastSavedAt" retryable @retry="flush" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const status = canvas.getByRole('status')

    await userEvent.type(canvas.getByLabelText('Votre analyse de la situation'), 'Camille se sent isolée.')

    await waitFor(() => expect(canvas.getByText('Échec de l\'enregistrement, nouvel essai…')).toBeVisible(), { timeout: 3000 })
    await waitFor(() => expect(status).toHaveTextContent('Échec de l\'enregistrement, nouvel essai…'))

    await userEvent.click(canvas.getByRole('button', { name: 'Réessayer' }))

    await waitFor(() => expect(canvas.getByText('Enregistré à l\'instant')).toBeVisible(), { timeout: 3000 })
    await waitFor(() => expect(status).toHaveTextContent('Vos modifications sont de nouveau enregistrées.'))
    await expect(canvas.queryByRole('button', { name: 'Réessayer' })).toBeNull()
  },
}
