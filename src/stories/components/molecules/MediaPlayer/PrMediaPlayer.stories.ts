import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrMediaPlayer, type PrMediaMarker, type PrMediaTranscriptSegment } from '../../../../components/molecules/MediaPlayer'
import sceneVideo from '../../../assets/media-player/mise-en-situation.webm'
import sceneFr from '../../../assets/media-player/mise-en-situation.fr.vtt?url'
import sceneEn from '../../../assets/media-player/mise-en-situation.en.vtt?url'
import voiceAudio from '../../../assets/media-player/message-vocal.ogg'
import voiceFr from '../../../assets/media-player/message-vocal.fr.vtt?url'
import '../../../stories.css'
import { withMediaRules } from '../../../withMediaRules'

// The media of these stories are made locally (src/stories/assets/media-player, generated with
// ffmpeg: a test pattern and tones), with fictitious WebVTT files. Nothing loads from outside, and
// no real person is shown or heard.

const sceneTranscript: PrMediaTranscriptSegment[] = [
  { start: 0, end: 2.5, text: '[Cour de récréation, brouhaha]' },
  { start: 2.5, end: 5, speaker: 'Élève 1', text: 'Rends-moi mon téléphone, s’il te plaît.' },
  { start: 5, end: 8, speaker: 'Élève 2', text: 'Viens le chercher. Tout le monde va voir ta photo.' },
  { start: 8, end: 10.5, speaker: 'Élève 1', text: 'Arrête, ce n’est pas drôle.' },
  { start: 10.5, end: 12, text: '[Sonnerie, les élèves s’éloignent]' },
]

const sceneTracks = [
  { src: sceneFr, srclang: 'fr', label: 'Français' },
  { src: sceneEn, srclang: 'en', label: 'English' },
]

const voiceTranscript = `Message vocal laissé au secrétariat du collège, mardi à 18 h 12.

Bonjour, c’est la maman de Sam, en 5e A. Depuis la rentrée, Sam ne veut plus aller au collège le lundi. Hier soir, j’ai vu des messages méchants sur son téléphone. Pouvez-vous me rappeler ? Merci.`

const reviewedMarkers: PrMediaMarker[] = [
  { id: 'm2', time: 5.2, label: 'Menace de diffusion', comment: 'La photo devient un moyen de pression : c’est du harcèlement, pas une blague.' },
  { id: 'm1', time: 2.6, label: 'Demande claire', comment: 'L’élève demande calmement, l’autre refuse.' },
  { id: 'm3', time: 8.4, label: 'Signal d’alerte' },
]

const meta = {
  title: 'Data Display/MediaPlayer',
  component: PrMediaPlayer,
  tags: ['autodocs'],
  argTypes: {
    kind: { control: 'inline-radio', options: ['video', 'audio'] },
  },
  args: {
    src: sceneVideo,
    title: 'Mise en situation fictive : dans la cour',
    tracks: sceneTracks,
    transcript: sceneTranscript,
    allowMarkers: true,
  },
} satisfies Meta<typeof PrMediaPlayer>

export default meta
type Story = StoryObj<typeof meta>

// The candidate's view: the video with its subtitles and transcript, and the markers to place.
export const Default: Story = {
  render: args => ({
    components: { PrMediaPlayer },
    setup() {
      const markers = ref<PrMediaMarker[]>([])
      return { args, markers }
    },
    template: '<PrMediaPlayer v-bind="args" v-model="markers" />',
  }),
}

// A fictitious voice message: no picture, the subtitle being read is written under the controls.
export const Audio: Story = {
  args: {
    kind: 'audio',
    src: voiceAudio,
    title: 'Message vocal fictif d’un parent',
    tracks: [{ src: voiceFr, srclang: 'fr', label: 'Français', default: true }],
    transcript: voiceTranscript,
  },
}

// The examiner's view: the candidate's markers and comments, read-only.
export const Examiner: Story = {
  args: {
    readonly: true,
    defaultValue: reviewedMarkers,
  },
}

// In a Blade form: the markers leave as JSON under `name`, sorted by time.
export const BladeForm: Story = {
  render: args => ({
    components: { PrButton, PrMediaPlayer },
    setup() {
      const sent = ref('')
      const onSubmit = (event: Event) => {
        sent.value = String(new FormData(event.target as HTMLFormElement).get('markers'))
      }
      return { args, sent, onSubmit }
    },
    template: `
      <form style="display: grid; gap: var(--pr-space-4)" @submit.prevent="onSubmit">
        <PrMediaPlayer v-bind="args" name="markers" :default-value="[{ id: 'a', time: 8.4, label: 'Signal d’alerte' }]" />
        <PrButton type="submit" style="justify-self: start">Rendre ma réponse</PrButton>
        <pre data-testid="sent" style="margin: 0; white-space: pre-wrap; overflow-wrap: anywhere">{{ sent }}</pre>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Rendre ma réponse' }))
    await expect(JSON.parse(canvas.getByTestId('sent').textContent ?? '')).toEqual([{ id: 'a', time: 8.4, label: 'Signal d’alerte', comment: '' }])
  },
}

// WCAG 1.4.10: at 320 px (a small phone, or 400 % zoom), the controls wrap, the transcript folds under
// the player, and nothing makes the page scroll sideways.
export const Narrow: Story = {
  args: { defaultValue: reviewedMarkers },
  render: args => ({
    components: { PrMediaPlayer },
    setup: () => ({ args }),
    template: `
      <div data-testid="column" style="box-sizing: border-box; width: 320px; max-width: 100%;">
        <PrMediaPlayer v-bind="args" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const column = canvas.getByTestId('column')
    await userEvent.click(canvas.getByRole('button', { name: 'Afficher la transcription' }))
    await waitFor(() => expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth))
    const box = column.getBoundingClientRect()
    const sticking = Array.from(column.querySelectorAll<HTMLElement>('*')).filter((element) => {
      const rect = element.getBoundingClientRect()
      return rect.width > 1 && (rect.right > box.right + 1 || rect.left < box.left - 1) && !element.closest('[class*="sr-only"]')
    })
    await expect(sticking.map(element => element.className)).toEqual([])
  },
}

// `show-error`: a media that does not load says it, and can be tried again. Here at 320 px.
export const NotLoading: Story = {
  args: { src: 'data:video/webm;base64,AAAA', showError: true, allowMarkers: false },
  render: args => ({
    components: { PrMediaPlayer },
    setup: () => ({ args }),
    template: '<div data-testid="column" style="width: 320px; max-width: 100%;"><PrMediaPlayer v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Le média ne se charge pas')
    const alert = canvas.getByRole('alert').getBoundingClientRect()
    await expect(alert.right).toBeLessThanOrEqual(canvas.getByTestId('column').getBoundingClientRect().right)

    await userEvent.click(canvas.getByRole('button', { name: 'Réessayer' }))
    await expect(canvas.getByRole('button', { name: 'Lecture' })).toHaveFocus()
    // Still unreadable: the message comes back.
    await expect(await canvas.findByRole('alert')).toBeVisible()
  },
}

/** The visible time of the player, « 0:05 / 0:12 ». */
const timeOf = (canvasElement: HTMLElement) => canvasElement.querySelector('.pr-media-player__time')?.textContent ?? ''

export const Interaction: Story = {
  render: args => ({
    components: { PrMediaPlayer },
    setup() {
      const markers = ref<PrMediaMarker[]>([])
      return { args, markers }
    },
    template: '<PrMediaPlayer v-bind="args" v-model="markers" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // The media loads its length: the slider says it in words.
    const seek = canvas.getByRole('slider', { name: 'Position de lecture' })
    await waitFor(() => expect(seek).toHaveAttribute('aria-valuetext', '0 seconde sur 12 secondes'))

    // Play, then pause. The simulated clicks of the test do not count as a gesture of the person:
    // the browser only lets a muted media play without one.
    await userEvent.click(canvas.getByRole('button', { name: 'Couper le son' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Lecture' }))
    await userEvent.click(await canvas.findByRole('button', { name: 'Pause' }))
    await expect(await canvas.findByRole('button', { name: 'Lecture' })).toBeVisible()

    // A passage of the transcript plays from its time and becomes the current one. On a narrow
    // canvas, the transcript is folded first.
    const unfold = canvas.queryByRole('button', { name: 'Afficher la transcription' })
    if (unfold) await userEvent.click(unfold)
    const transcript = canvas.getByRole('region', { name: 'Transcription' })
    await userEvent.click(within(transcript).getByRole('button', { name: 'Aller à 5 secondes' }))
    await waitFor(() => expect(timeOf(canvasElement)).toBe('0:05 / 0:12'))
    await expect(transcript.querySelector('[aria-current="true"]')).toHaveTextContent('Viens le chercher')

    // A marker at the current time, with a title.
    await userEvent.click(canvas.getByRole('button', { name: 'Poser un repère ici' }))
    const form = canvas.getByRole('group', { name: 'Nouveau repère à 5 secondes' })
    const title = within(form).getByRole('textbox', { name: /Titre du repère/ })
    await expect(title).toHaveFocus()
    await userEvent.type(title, 'Menace de diffusion')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer le repère' }))
    const markers = canvas.getByRole('group', { name: /^Repères(?! sur)/ })
    const goTo = await within(markers).findByRole('button', { name: 'Aller à 5 secondes' })
    await expect(goTo).toHaveFocus()
    await expect(markers).toHaveTextContent('Menace de diffusion')
    await expect(canvas.getByRole('button', { name: 'Repère à 5 secondes : Menace de diffusion' })).toBeVisible()

    // Elsewhere in the media, then back to the marker.
    await userEvent.click(within(transcript).getByRole('button', { name: 'Aller à 10 secondes' }))
    await waitFor(() => expect(timeOf(canvasElement)).toBe('0:10 / 0:12'))
    await userEvent.click(goTo)
    await waitFor(() => expect(timeOf(canvasElement)).toBe('0:05 / 0:12'))

    // Search in the transcript, accents ignored.
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Rechercher dans la transcription' }), 'eleves')
    await waitFor(() => expect(within(transcript).getAllByRole('listitem')).toHaveLength(1))
    await expect(transcript.querySelector('mark')).toHaveTextContent('élèves')
  },
}

// iOS zooms into the page when a field under 16 px takes the focus.
export const TouchFontSize: Story = {
  play: async ({ canvasElement }) => {
    const sizes = () => Array.from(canvasElement.querySelectorAll('select')).map(element => Number.parseFloat(getComputedStyle(element).fontSize))
    await expect(sizes()).toHaveLength(2)
    await withMediaRules('(pointer: coarse)', async () => {
      await expect(Math.min(...sizes())).toBeGreaterThanOrEqual(16)
    })
  },
}
