import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import { PrCrawlable } from '../../../../components/atoms/Crawlable'
import { PrHero } from '../../../../components/layouts/Hero'
import { PrCarousel } from '../../../../components/molecules/Carousel'
import { PrNavigationMenu } from '../../../../components/molecules/NavigationMenu'
import '../../../stories.css'

const menu = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Qui sommes-nous ?', children: [{ label: 'L’association', href: '#association' }, { label: 'Nos bénévoles', href: '#benevoles' }] },
  { label: 'Nous contacter', href: '#contact' },
]

const cards = [
  { title: 'Journée nationale contre le harcèlement', href: '#journee', date: '6 novembre 2026', datetime: '2026-11-06', description: 'Nos bénévoles dans les collèges.' },
  { title: 'Assemblée générale', href: '#ag', date: '12 décembre 2026', datetime: '2026-12-12' },
]

/**
 * A Blade page as the server sends it: Prisme tags fed with attributes and JSON, each one with
 * its `<pr-crawlable>` copy written beside it (outside its slots), `v-pre` on the copy.
 */
const bladePage = `
<div class="story-column">
  <pr-crawlable>
    <nav aria-label="Navigation principale" v-pre>
      <ul>
        <li><a href="#accueil">Accueil</a></li>
        <li>Qui sommes-nous ?
          <ul>
            <li><a href="#association">L’association</a></li>
            <li><a href="#benevoles">Nos bénévoles</a></li>
          </ul>
        </li>
        <li><a href="#contact">Nous contacter</a></li>
      </ul>
    </nav>
  </pr-crawlable>
  <pr-navigation-menu :items='${JSON.stringify(menu)}' variant="subtle" aria-label="Navigation principale"></pr-navigation-menu>

  <pr-crawlable>
    <div v-pre>
      <h1>Ensemble contre le harcèlement scolaire</h1>
      <p>OREMIS accompagne les élèves et leurs familles.</p>
      <a href="#aide">Demander de l’aide</a>
    </div>
  </pr-crawlable>
  <pr-hero title="Ensemble contre le harcèlement scolaire" description="OREMIS accompagne les élèves et leurs familles." :heading-level="1">
    <template #actions>
      <pr-button size="lg" href="#aide"><span v-pre>Demander de l’aide</span></pr-button>
    </template>
  </pr-hero>

  <h2 v-pre>Actualités</h2>
  <pr-crawlable>
    <ul v-pre>
      <li>
        <h3><a href="#journee">Journée nationale contre le harcèlement</a></h3>
        <time datetime="2026-11-06">6 novembre 2026</time>
        <p>Nos bénévoles dans les collèges.</p>
      </li>
      <li>
        <h3><a href="#ag">Assemblée générale</a></h3>
        <time datetime="2026-12-12">12 décembre 2026</time>
      </li>
    </ul>
  </pr-crawlable>
  <pr-carousel variant="cards" :items='${JSON.stringify(cards)}' aria-label="Actualités"></pr-carousel>
</div>
`

const meta = {
  title: 'Blade/Crawlable',
  component: PrCrawlable,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'En Blade, la copie HTML de ce qu\'un composant dessine a partir de ses props (titre de `pr-hero`, liens, menu, cartes) : dans le HTML envoye, pour les robots qui n\'executent pas JavaScript et les visiteurs sans JavaScript ; `PrCrawlable` ne rend rien une fois Vue monte. Voir le README, « HTML lisible sans JavaScript ».',
      },
    },
  },
} satisfies Meta<typeof PrCrawlable>

export default meta
type Story = StoryObj<typeof meta>

// Mounted by Vue: only what the components draw, each title and link once.
export const MountedByVue: Story = {
  render: () => ({
    components: { PrButton, PrCarousel, PrCrawlable, PrHero, PrNavigationMenu },
    template: bladePage,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    await expect(canvas.getAllByRole('link', { name: 'Demander de l’aide' })).toHaveLength(1)
    await expect(canvas.getAllByRole('link', { name: 'Assemblée générale' })).toHaveLength(1)
    await expect(canvas.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(1)
    await expect(canvasElement.querySelector('pr-crawlable')).toBeNull()
  },
}

// The same HTML without JavaScript (as a robot reads it): the copy is the only title and the only
// links, the Prisme tags are unknown elements that show their raw text.
export const WithoutJavaScript: Story = {
  render: () => ({
    setup: () => ({ html: bladePage }),
    template: '<div v-html="html" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 1, name: 'Ensemble contre le harcèlement scolaire' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Demander de l’aide' })).toHaveAttribute('href', '#aide')
    await expect(canvas.getByRole('link', { name: 'Nos bénévoles' })).toHaveAttribute('href', '#benevoles')
    await expect(canvas.getByRole('link', { name: 'Assemblée générale' })).toHaveAttribute('href', '#ag')
  },
}
