import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import './foundations.css'

const radii = [
  ['XS', '--pr-radius-xs'],
  ['SM', '--pr-radius-sm'],
  ['MD', '--pr-radius-md'],
  ['LG', '--pr-radius-lg'],
]

const meta = {
  title: 'Foundations/Radius',
  tags: ['autodocs'],
  render: () => ({
    setup() {
      return { radii }
    },
    template: `
      <div class="foundation-page">
        <div>
          <h1>Radius</h1>
          <p>Des arrondis discrets, adaptes aux outils professionnels.</p>
        </div>
        <div class="foundation-type-sample">
          <div v-for="radius in radii" :key="radius[1]" class="foundation-radius-row">
            <strong>{{ radius[0] }}</strong>
            <div class="foundation-radius-box" :style="{ borderRadius: 'var(' + radius[1] + ')' }" />
            <span class="foundation-token__meta">{{ radius[1] }}</span>
          </div>
        </div>
      </div>
    `,
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Radius: Story = {}

// Squircles are for blocks: round shapes stay round. A circle drawn by an app in its own CSS cannot be
// told apart from a block: one line keeps it round (README, « Changer une couleur de Prisme »).
// noinspection JSUnusedGlobalSymbols
export const RoundShapes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 1rem;">
        <span class="pr-sk pr-sk--circle" style="width: 64px; height: 64px; border-radius: 999px; background: #08619f"></span>
        <span class="pr-sk pr-sk--switch" style="width: 96px; height: 64px; border-radius: 999px; background: #08619f"></span>
        <span class="pr-sk pr-sk--text" style="width: 64px; height: 64px; border-radius: 999px; background: #08619f"></span>
        <span class="rounded-full" style="width: 64px; height: 64px; border-radius: 999px; background: #08619f"></span>
        <span style="width: 64px; height: 64px; border-radius: 50%; corner-shape: round; background: #08619f"></span>
        <span style="width: 64px; height: 64px; border-radius: 50%; --pr-corner-shape: round; background: #08619f"></span>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    if (!CSS.supports('corner-shape', 'squircle')) return
    const shapes = Array.from(canvasElement.querySelectorAll('span'))
    await expect(shapes).toHaveLength(6)
    for (const shape of shapes) await expect(getComputedStyle(shape).getPropertyValue('corner-top-left-shape')).toMatch(/^(round|superellipse\(1\))$/)
  },
}
