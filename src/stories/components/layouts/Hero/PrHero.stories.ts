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
