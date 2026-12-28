import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import { PrContainer } from '../../../../components/layouts/Container'
import { PrHero } from '../../../../components/layouts/Hero'
import fond from '../../../assets/site-public/fond-vagues.svg'
import illustration from '../../../assets/site-public/inclusivity.svg'
import '../../../stories.css'

const meta = {
  title: 'Layout/Hero',
  component: PrHero,
  tags: ['autodocs'],
  parameters: {
    prLayout: 'fullscreen',
  },
  argTypes: {
    headingLevel: { control: 'select', options: [1, 2] },
  },
  args: {
    title: 'Ensemble contre le harcèlement scolaire',
    description: 'OREMIS accompagne les élèves, leurs familles et les équipes éducatives, partout en France.',
    headingLevel: 1,
    pattern: true,
  },
} satisfies Meta<typeof PrHero>

export default meta
type Story = StoryObj<typeof meta>

// The page's h1 and lead text, buttons under them; decorative squares on the right half (from 1024px).
export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrContainer, PrHero },
    setup: () => ({ args }),
    template: `
      <PrContainer>
        <PrHero v-bind="args">
          <template #actions>
            <PrButton size="lg" href="#aide">Demander de l'aide</PrButton>
            <PrButton size="lg" variant="secondary" href="#benevolat">Devenir bénévole</PrButton>
          </template>
        </PrHero>
      </PrContainer>
    `,
  }),
}

export const WithoutPattern: Story = {
  args: {
    pattern: false,
  },
  render: (args) => ({
    components: { PrContainer, PrHero },
    setup: () => ({ args }),
    template: '<PrContainer><PrHero v-bind="args" /></PrContainer>',
  }),
}

// On an image, the whole width, under a dark veil: the text switches to the dark theme. Centered,
// with the call to action of the page. Put it outside any container.
export const WithBackground: Story = {
  args: {
    title: "Ensemble, construisons l'avenir",
    description: 'Votre adhésion soutient nos actions de prévention et d\'accompagnement, pour une école plus inclusive et plus sûre.',
    background: fond,
    parallax: true,
    align: 'center',
  },
  render: args => ({
    components: { PrButton, PrHero },
    setup: () => ({ args }),
    template: `
      <PrHero v-bind="args">
        <template #actions>
          <PrButton variant="cta" size="lg" href="#adherer" pulse>Adhérer à OREMIS</PrButton>
        </template>
      </PrHero>
    `,
  }),
}

// The home page of a public site: on an image, lined up with the rest of the page (width wide), the
// text on the left and an illustration on the right (media slot, under the text on a phone).
export const WithMedia: Story = {
  args: {
    title: 'Ensemble contre le harcèlement scolaire',
    description: 'OREMIS accompagne les élèves et leurs familles, partout en France.',
    background: fond,
    width: 'wide',
    align: 'start',
  },
  render: args => ({
    components: { PrButton, PrHero },
    setup: () => ({ args, illustration }),
    template: `
      <PrHero v-bind="args">
        <template #actions>
          <PrButton variant="cta" size="lg" href="#aide">Demander de l'aide</PrButton>
        </template>
        <template #media>
          <img :src="illustration" alt="" width="320" height="240">
        </template>
      </PrHero>
    `,
  }),
}

// 320 px wide (a small phone, or a zoom of 400 %): a long word wraps instead of being cut off by the
// hero, which hides what overflows (WCAG 1.4.10).
export const LongWord: Story = {
  render: () => ({
    components: { PrHero },
    setup: () => ({ illustration }),
    template: `
      <div v-for="align in ['start', 'center']" :key="align" data-column style="width: 240px;">
        <PrHero title="Prévention du cyberharcèlement" description="Accompagnement des élèves et de leurs familles." :align="align" />
        <PrHero title="Prévention du cyberharcèlement" description="Accompagnement des élèves et de leurs familles." :align="align">
          <template #media><img :src="illustration" alt="" width="160" height="120"></template>
        </PrHero>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const parts = Array.from(canvasElement.querySelectorAll('.pr-hero__title, .pr-hero__description'))
    await expect(parts).toHaveLength(8)
    for (const part of parts) {
      const column = part.closest('[data-column]')!.getBoundingClientRect()
      const box = part.getBoundingClientRect()
      await expect(box.left).toBeGreaterThanOrEqual(column.left)
      await expect(box.right).toBeLessThanOrEqual(column.right)
      await expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth)
    }
  },
}

// A narrow column of a wide window: the text takes the whole hero, whose half was less than a word
// (« harcèleme / nt »). A hero on the whole page keeps the squares and the two columns.
export const NarrowColumn: Story = {
  parameters: { viewport: { options: { desktop: { name: 'Desktop', styles: { width: '1360px', height: '900px' } } } } },
  globals: { viewport: { value: 'desktop' } },
  render: args => ({
    components: { PrHero },
    setup: () => ({ args, illustration }),
    template: `
      <div v-for="width in ['480px', '100%']" :key="width" :data-hero="width" :style="{ width, maxWidth: '100%' }">
        <PrHero v-bind="args" />
        <PrHero v-bind="args"><template #media><img :src="illustration" alt="" width="160" height="120"></template></PrHero>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const part = (width: string, selector: string) => Array.from(canvasElement.querySelectorAll<HTMLElement>(`[data-hero="${width}"] ${selector}`))
    for (const content of part('480px', '.pr-hero__content')) await expect(content.offsetWidth).toBe(480)
    await expect(part('480px', '.pr-hero__pattern')[0]).not.toBeVisible()

    const [text, besideMedia] = part('100%', '.pr-hero__content')
    await expect(text.offsetWidth).toBeLessThanOrEqual(text.parentElement!.offsetWidth * 0.55 + 1)
    await expect(part('100%', '.pr-hero__pattern')[0]).toBeVisible()
    await expect(part('100%', '.pr-hero__media')[0].getBoundingClientRect().left).toBeGreaterThan(besideMedia.getBoundingClientRect().right)
  },
}

// A margin set by the page stays inside it, and a parent that centers its children does not collapse the hero.
export const MarginAndCenteredParent: Story = {
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '844px' } } } } },
  globals: { viewport: { value: 'phone' } },
  render: args => ({
    components: { PrHero },
    setup: () => ({ args }),
    template: `
      <div data-parent><PrHero v-bind="args" style="margin-inline: 24px" /></div>
      <div data-parent style="display: grid; justify-items: center"><PrHero v-bind="args" /></div>
      <div data-parent style="display: flex; flex-direction: column; align-items: center"><PrHero v-bind="args" /></div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [margin, ...centered] = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-parent]'))
    const width = (parent: HTMLElement) => parent.querySelector<HTMLElement>('.pr-hero')!.offsetWidth
    await expect(width(margin)).toBe(margin.clientWidth - 48)
    await expect(margin.scrollWidth).toBeLessThanOrEqual(margin.clientWidth)
    for (const parent of centered) await expect(width(parent)).toBe(parent.clientWidth)
  },
}
