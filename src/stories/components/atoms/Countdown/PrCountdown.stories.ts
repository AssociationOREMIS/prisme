import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrCountdown } from '../../../../components/atoms/Countdown'
import '../../../stories.css'

const meta = {
  title: 'Feedback/Countdown',
  component: PrCountdown,
  tags: ['autodocs'],
  args: {
    remainingSeconds: 25 * 60,
    warningAt: 10 * 60,
    dangerAt: 60,
    paused: false,
  },
} satisfies Meta<typeof PrCountdown>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Beyond an hour, the time reads h:mm:ss. */
export const LongExam: Story = {
  args: { remainingSeconds: 90 * 60 + 5, label: 'Étude de cas' },
}

/** The states are said in words and drawn with another icon: the colour is never alone. */
export const States: Story = {
  render: () => ({
    components: { PrCountdown },
    template: `
      <div class="story-column">
        <PrCountdown :remaining-seconds="25 * 60" />
        <PrCountdown :remaining-seconds="8 * 60" />
        <PrCountdown :remaining-seconds="45" />
        <PrCountdown :remaining-seconds="12 * 60" paused />
        <PrCountdown :remaining-seconds="0" />
      </div>
    `,
  }),
}

/** A text of the app under the time, for instance once the warning is shown. */
export const WithHint: Story = {
  render: () => ({
    components: { PrCountdown },
    template: `
      <PrCountdown :remaining-seconds="8 * 60">
        <template #hint="{ tone }">
          <span v-if="tone !== 'normal'">Pensez à vérifier vos réponses : elles seront envoyées à la fin du temps.</span>
        </template>
      </PrCountdown>
    `,
  }),
}

/**
 * A short time that runs out: the reminder is read to screen readers, the form named by `form` is
 * sent once, and `expire` is emitted once.
 */
export const Interaction: Story = {
  render: () => ({
    components: { PrCountdown },
    setup() {
      const submitted = ref(0)
      const expired = ref(0)

      return { submitted, expired }
    },
    template: `
      <form id="story-countdown-form" class="story-column" @submit.prevent="submitted += 1">
        <PrCountdown :remaining-seconds="3" :reminders="[2]" :warning-at="3" :danger-at="2" form="story-countdown-form" @expire="expired += 1" />
        <p data-testid="result">Envois : {{ submitted }}, fin : {{ expired }}</p>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const timer = canvas.getByRole('timer', { name: 'Temps restant' })
    const status = canvas.getByRole('status')

    await expect(timer).toHaveTextContent('00:03')
    // Never read out on its own: a timer is not a live region.
    await expect(timer).not.toHaveAttribute('aria-live')

    await waitFor(() => expect(status).toHaveTextContent('Il reste 2 secondes.'), { timeout: 3000 })
    await expect(canvas.getByText('Moins de 2 secondes')).toBeVisible()

    await waitFor(() => expect(canvas.getByText('Temps écoulé')).toBeVisible(), { timeout: 4000 })
    await expect(timer).toHaveTextContent('00:00')
    await waitFor(() => expect(status).toHaveTextContent('Le temps est écoulé : vos réponses sont envoyées.'))
    await expect(canvas.getByTestId('result')).toHaveTextContent('Envois : 1, fin : 1')
  },
}
