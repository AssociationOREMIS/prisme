import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import '../stories.css'

// The recipes of the README ("Changer une couleur de Prisme"), in the order of the apps: their CSS
// loads before Prisme's, so only the specificity of the selector can win.
const meta = {
  title: 'Foundations/Overrides',
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const TOKEN = '--pr-color-primary'
const MINE = '#123456'

function tokenWith(selector: string, element: Element): string {
  const style = document.createElement('style')
  style.textContent = `${selector} { ${TOKEN}: ${MINE}; }`
  document.head.prepend(style)
  const value = getComputedStyle(element).getPropertyValue(TOKEN).trim()
  style.remove()
  return value
}

// noinspection JSUnusedGlobalSymbols
export const AppColor: Story = {
  render: () => ({
    template: `
      <div>
        <p>Dans le CSS de l'app : <code>html[data-pr-theme] { --pr-color-primary: ...; }</code></p>
        <div data-pr-theme="dark" data-testid="dark-block"></div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const html = document.documentElement
    const block = canvasElement.querySelector('[data-testid="dark-block"]')!

    await expect(html.dataset.prTheme).toMatch(/^(light|dark)$/)
    await expect(tokenWith('html[data-pr-theme]', html)).toBe(MINE)
    await expect(tokenWith(`html[data-pr-theme="${html.dataset.prTheme}"]`, html)).toBe(MINE)
    // A block with its own theme takes Prisme's colors again.
    await expect(tokenWith('html[data-pr-theme]', block)).not.toBe(MINE)
    await expect(tokenWith('html [data-pr-theme]', block)).toBe(MINE)

    html.dataset.prBrand = 'charte'
    try {
      await expect(tokenWith('html[data-pr-theme]', html)).not.toBe(MINE)
      await expect(tokenWith('html[data-pr-brand="charte"][data-pr-theme]', html)).toBe(MINE)
    } finally {
      delete html.dataset.prBrand
    }
  },
}
