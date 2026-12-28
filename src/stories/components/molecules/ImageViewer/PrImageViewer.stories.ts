import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrImageViewer, type PrImageViewerImage } from '../../../../components/molecules/ImageViewer'
import '../../../stories.css'

/** A drawn picture as a data URL: the stories load nothing from outside and show no real person. */
const svg = (width: number, height: number, body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="sans-serif">${body}</svg>`)}`

// The documents of a fictitious case: a plan, a screenshot, a scanned page, a timetable.
const images: PrImageViewerImage[] = [
  {
    src: svg(1200, 800, `
      <rect width="1200" height="800" fill="#f4f1ea"/>
      <rect x="60" y="60" width="420" height="300" fill="#cfe3f5" stroke="#2b4a6b" stroke-width="6"/>
      <text x="270" y="220" font-size="40" text-anchor="middle" fill="#1d2f44">Bâtiment A</text>
      <rect x="720" y="60" width="420" height="300" fill="#cfe3f5" stroke="#2b4a6b" stroke-width="6"/>
      <text x="930" y="220" font-size="40" text-anchor="middle" fill="#1d2f44">Bâtiment B</text>
      <rect x="300" y="430" width="600" height="300" fill="#d9ecd0" stroke="#2f5a26" stroke-width="6"/>
      <text x="600" y="590" font-size="44" text-anchor="middle" fill="#213f1b">Cour</text>
      <circle cx="840" cy="680" r="22" fill="#c0392b"/>
      <text x="800" y="690" font-size="28" text-anchor="end" fill="#7a1f16">Préau, zone sans surveillance</text>`),
    alt: 'Plan du collège : deux bâtiments en haut, la cour en bas, un point rouge sous le préau marque une zone sans surveillance.',
    caption: 'Plan du collège',
    width: 1200,
    height: 800,
  },
  {
    src: svg(720, 1100, `
      <rect width="720" height="1100" fill="#ffffff"/>
      <rect width="720" height="110" fill="#3b3f8f"/>
      <text x="40" y="70" font-size="36" fill="#ffffff">Groupe « 4e B »</text>
      <rect x="40" y="160" width="460" height="110" rx="24" fill="#e7e8f4"/>
      <text x="70" y="225" font-size="30" fill="#1b1c3a">T'as vu sa nouvelle coupe ?</text>
      <rect x="220" y="310" width="460" height="110" rx="24" fill="#d4f0dc"/>
      <text x="250" y="375" font-size="30" fill="#123b1f">Trop drôle, on la filme demain</text>
      <rect x="40" y="460" width="420" height="110" rx="24" fill="#e7e8f4"/>
      <text x="70" y="525" font-size="30" fill="#1b1c3a">Personne lui parle</text>`),
    alt: 'Capture fictive d’une conversation de groupe « 4e B » : trois messages moqueurs sur la coiffure d’une élève et un projet de la filmer.',
    width: 720,
    height: 1100,
  },
  {
    src: svg(850, 1100, `
      <rect width="850" height="1100" fill="#ffffff"/>
      <text x="70" y="110" font-size="34" font-weight="bold" fill="#222">Compte rendu de la CPE</text>
      <text x="70" y="160" font-size="22" fill="#555">Entretien du 12 novembre</text>
      ${Array.from({ length: 18 }, (_, i) => `<rect x="70" y="${220 + i * 44}" width="${i % 5 === 4 ? 420 : 710}" height="14" rx="7" fill="#d5d8de"/>`).join('')}`),
    alt: 'Page 1 du compte rendu de la CPE, entretien du 12 novembre. Le texte de la page n’est pas lisible sur cette image d’exemple.',
    caption: 'Compte rendu de la CPE, page 1',
    width: 850,
    height: 1100,
  },
  {
    src: svg(1000, 600, `
      <rect width="1000" height="600" fill="#fdfbf6"/>
      <text x="40" y="60" font-size="32" font-weight="bold" fill="#222">Emploi du temps, mardi</text>
      ${['8 h', '10 h', '12 h', '14 h', '16 h'].map((hour, i) => `<text x="40" y="${140 + i * 100}" font-size="26" fill="#444">${hour}</text><rect x="140" y="${105 + i * 100}" width="800" height="70" rx="10" fill="${i === 2 ? '#f6d5c9' : '#dbe7f6'}"/>`).join('')}
      <text x="170" y="350" font-size="26" fill="#6b2412">Pause méridienne : incidents signalés</text>`),
    alt: 'Emploi du temps du mardi de 8 h à 16 h, la pause méridienne surlignée : c’est là que les incidents ont été signalés.',
    caption: 'Emploi du temps du mardi',
    width: 1000,
    height: 600,
  },
]

/** The open viewer, once its opening fade has started (its first frame is transparent). */
async function openViewer(name: string): Promise<HTMLElement> {
  const dialog = await screen.findByRole('dialog', { name })
  await waitFor(() => expect(dialog).toBeVisible())
  return dialog
}

const meta = {
  title: 'Data Display/ImageViewer',
  component: PrImageViewer,
  tags: ['autodocs'],
  args: {
    images,
    ariaLabel: 'Documents du dossier',
  },
} satisfies Meta<typeof PrImageViewer>

export default meta
type Story = StoryObj<typeof meta>

// The documents of a case study: a thumbnail opens the image in a viewer that takes the screen.
export const Default: Story = {}

// Open from the start, so that axe checks the viewer itself, in both themes.
export const Open: Story = {
  args: { defaultValue: 1 },
  play: async () => {
    const dialog = await openViewer('Capture fictive d’une conversation de groupe « 4e B » : trois messages moqueurs sur la coiffure d’une élève et un projet de la filmer.')
    await expect(within(dialog).getByText('Image 2 sur 4')).toBeVisible()
  },
}

// Opened by the app, without thumbnails: a link in the text of the case, for example.
export const WithoutThumbnails: Story = {
  args: { thumbnails: false },
  render: (args) => ({
    components: { PrButton, PrImageViewer },
    setup() {
      const index = ref<number | null>(null)
      return { args, index }
    },
    template: `
      <div class="story-column">
        <p>Le plan du collège montre ou se trouve le preau.</p>
        <PrButton variant="secondary" @click="index = 0">Voir le plan du collège</PrButton>
        <PrImageViewer v-bind="args" v-model="index" />
      </div>
    `,
  }),
}

export const Interaction: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const second = canvas.getByRole('button', { name: /^Agrandir : Capture fictive/ })
    await userEvent.click(canvas.getByRole('button', { name: /^Agrandir : Plan du collège/ }))

    const dialog = await openViewer('Plan du collège')
    await expect(within(dialog).getByText('Image 1 sur 4')).toBeVisible()
    await expect(within(dialog).getByText(/^Description : Plan du collège/)).toBeVisible()
    await expect(within(dialog).getByRole('button', { name: 'Image précédente' })).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Image suivante' }))
    await expect(within(dialog).getByText('Image 2 sur 4')).toBeVisible()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Zoom avant' }))
    await expect(dialog.querySelector('.pr-image-viewer__zoom')).toHaveTextContent('Niveau de zoom 150 %')
    // Zoomed: the arrows move the image and leave it in place in the list.
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(dialog).getByText('Image 2 sur 4')).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ajuster' }))
    await expect(dialog.querySelector('.pr-image-viewer__zoom')).toHaveTextContent('Niveau de zoom 100 %')

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // Back on the thumbnail of the image last seen.
    await waitFor(() => expect(second).toHaveFocus())
  },
}

// A phone held sideways: the viewer takes the whole screen, and the page of the file most of it.
export const PhoneSideways: Story = {
  args: { defaultValue: 2 },
  parameters: { viewport: { options: { sideways: { name: 'Sideways', styles: { width: '844px', height: '390px' } } } } },
  globals: { viewport: { value: 'sideways' } },
  play: async () => {
    const dialog = await openViewer('Compte rendu de la CPE, page 1')
    await waitFor(() => expect(dialog.getAnimations()).toHaveLength(0))
    await expect(dialog.getBoundingClientRect().height).toBe(window.innerHeight)
    await expect(dialog.getBoundingClientRect().width).toBe(window.innerWidth)
    // With the keyboard hint, which a touch screen does not show.
    await expect(dialog.querySelector('.pr-image-viewer__stage')!.clientHeight).toBeGreaterThan(160)
  },
}
