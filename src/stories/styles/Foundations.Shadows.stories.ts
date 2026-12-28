import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import './foundations.css'

const shadows = [
  ['XS', '--pr-shadow-xs'],
  ['SM', '--pr-shadow-sm'],
  ['MD', '--pr-shadow-md'],
]

const meta = {
  title: 'Foundations/Shadows',
  tags: ['autodocs'],
  render: () => ({
    setup() {
      return { shadows }
    },
    template: `
      <div class="foundation-page">
        <div>
          <h1>Shadows</h1>
          <p>Ombres faibles reservees a la separation fonctionnelle des surfaces.</p>
        </div>
        <div class="foundation-type-sample">
          <div v-for="shadow in shadows" :key="shadow[1]" class="foundation-shadow-row">
            <strong>{{ shadow[0] }}</strong>
            <div class="foundation-shadow-box" :style="{ boxShadow: 'var(' + shadow[1] + ')' }" />
            <span class="foundation-token__meta">{{ shadow[1] }}</span>
          </div>
        </div>
      </div>
    `,
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Shadows: Story = {}

// A menu over a card of the same color, as in the dark theme: only its shadow and its border tell it
// apart, so the light theme's pale navy shadow must not be used there. A light area inside a dark
// page keeps the light shadows.
export const DarkTheme: Story = {
  render: () => ({
    template: `
      <div data-pr-theme="dark" style="padding: 2rem; background: var(--pr-color-background); color: var(--pr-color-text);">
        <div style="padding: 1rem; width: 20rem; height: 9rem; border-radius: var(--pr-radius-lg); background: var(--pr-color-surface);">
          Carte
          <div data-testid="menu" style="margin: 1rem 0 0 3rem; padding: 1rem; width: 10rem; border: 1px solid var(--pr-color-border); border-radius: var(--pr-radius-lg); background: var(--pr-color-surface); box-shadow: var(--pr-shadow-md);">Menu</div>
        </div>
        <div data-pr-theme="light" style="margin-top: 2rem; padding: 1rem; width: 20rem; background: var(--pr-color-background); color: var(--pr-color-text);">
          <div data-testid="light-menu" style="padding: 1rem; background: var(--pr-color-surface); box-shadow: var(--pr-shadow-md);">Menu clair</div>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId('menu')).boxShadow).toContain('rgba(0, 0, 0, 0.5)')
    await expect(getComputedStyle(canvas.getByTestId('light-menu')).boxShadow).toContain('rgba(15, 23, 42, 0.1)')
  },
}
