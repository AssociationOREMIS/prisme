import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import './foundations.css'

const meta = {
  title: 'Foundations/Typography',
  tags: ['autodocs'],
  render: () => ({
    template: `
      <div class="foundation-page">
        <div>
          <h1>Typography</h1>
          <p>Une echelle volontairement compacte pour des interfaces métier denses et lisibles.</p>
        </div>
        <div class="foundation-type-sample">
          <span style="font-size: var(--pr-font-size-xs)">XS - Informations secondaires</span>
          <span style="font-size: var(--pr-font-size-sm)">SM - Labels et aides de formulaire</span>
          <span style="font-size: var(--pr-font-size-md)">MD - Texte par defaut des controles</span>
          <span style="font-size: var(--pr-font-size-lg); font-weight: 650">LG - Titres de panneaux</span>
          <span style="font-family: var(--pr-font-mono)">Mono - --pr-color-primary</span>
        </div>
      </div>
    `,
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Typography: Story = {}

// The fonts shown until the files arrive (fonts.css) take the same room, so lines break at the same
// place and the page does not move under the reader when they come in.
// noinspection JSUnusedGlobalSymbols
export const WhileFontsLoad: Story = {
  render: () => ({
    template: `
      <div style="width: 20rem; max-width: 100%; font-size: 1.25rem; font-weight: 700; line-height: 1.25;">
        <p style="font-family: Poppins">Journée nationale contre le harcèlement scolaire</p>
        <p style="font-family: 'Poppins Arial'">Journée nationale contre le harcèlement scolaire</p>
        <p style="font-family: 'Poppins Roboto'">Journée nationale contre le harcèlement scolaire</p>
      </div>
    `,
  }),
  play: async () => {
    const context = document.createElement('canvas').getContext('2d')!
    const text = 'Journée nationale contre le harcèlement : nos bénévoles accompagnent les élèves et leur famille.'
    const width = async (font: string) => {
      const [face] = await document.fonts.load(font, text).catch(() => [])
      if (!face) return undefined
      context.font = font
      return context.measureText(text).width
    }
    let compared = 0
    for (const [final, weight] of [['Nunito Sans Variable', 400], ['Nunito Sans Variable', 700], ['Poppins', 600], ['Poppins', 700]] as const) {
      const expected = await width(`${weight} 100px "${final}"`)
      for (const local of ['Roboto', 'Arial']) {
        // Only the fonts of this computer can be compared.
        const actual = await width(`${weight} 100px "${final.replace(' Variable', '')} ${local}"`)
        if (actual === undefined) continue
        compared++
        await expect(Math.abs(actual / expected! - 1), `${final} ${weight} in ${local}`).toBeLessThan(0.025)
      }
    }
    // Liberation Sans, with the widths of Arial, comes with the browsers of the tests on Linux.
    if (navigator.userAgent.includes('Linux')) await expect(compared).toBeGreaterThanOrEqual(4)
  },
}
