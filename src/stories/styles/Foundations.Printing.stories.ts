import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { CircleHelp, Users } from '@lucide/vue'
import { expect, waitFor } from 'storybook/test'
import { onBeforeUnmount } from 'vue'
import { PrAppShell, PrButton, PrCard, PrCarousel, PrFab, PrInput, PrNavbar, PrReveal, PrSection, PrSidebar, PrSidebarItem } from '../../index'

// A page printed (or saved as a PDF) from the dark theme: dark text on white paper, the content on the
// whole width, without the menus.
const meta = {
  title: 'Foundations/Printing',
  parameters: { prLayout: 'fullscreen' },
} satisfies Meta

// noinspection JSUnusedGlobalSymbols
export default meta
type Story = StoryObj<typeof meta>

/** Runs `check` with the rules a printer gets: those for the screen off, those for paper on. */
async function onPaper(check: () => Promise<void>): Promise<void> {
  const found: { media: MediaList, text: string }[] = []
  const collect = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule && /^(screen|print)\b/.test(rule.media.mediaText)) found.push({ media: rule.media, text: rule.media.mediaText })
      if ('cssRules' in rule) collect(rule.cssRules as CSSRuleList)
    }
  }
  for (const sheet of Array.from(document.styleSheets)) collect(sheet.cssRules)
  try {
    for (const { media, text } of found) media.mediaText = text.startsWith('print') ? 'all' : 'not all'
    await check()
  } finally {
    for (const { media, text } of found) media.mediaText = text
  }
}

// noinspection JSUnusedGlobalSymbols
export const DarkPage: Story = {
  render: () => ({
    components: { PrAppShell, PrButton, PrCard, PrFab, PrInput, PrNavbar, PrReveal, PrSection, PrSidebar, PrSidebarItem },
    setup() {
      // As the theme script of an app: on <html>, with its inline color-scheme.
      const html = document.documentElement
      const before = { theme: html.getAttribute('data-pr-theme'), scheme: html.style.colorScheme }
      html.setAttribute('data-pr-theme', 'dark')
      html.style.colorScheme = 'dark'
      onBeforeUnmount(() => {
        if (before.theme) html.setAttribute('data-pr-theme', before.theme)
        else html.removeAttribute('data-pr-theme')
        html.style.colorScheme = before.scheme
      })
      return { CircleHelp, Users }
    },
    template: `
      <div data-pr-theme="dark">
        <PrAppShell>
          <template #navbar><PrNavbar title="OREMIS" /></template>
          <template #sidebar><PrSidebar><PrSidebarItem href="#benevoles" label="Bénévoles" :icon="Users" active /></PrSidebar></template>
          <PrCard title="Fiche de Camille MARTIN" description="Bénévole depuis le 12 septembre 2024.">
            <p data-testid="text">Antenne de Lyon, formation initiale validée.</p>
            <div class="pr-editor-content"><p><span data-testid="colored" style="color: rgb(185, 28, 28)">À rappeler avant vendredi.</span></p></div>
            <p class="pr-annotated-text"><span class="pr-annotation" data-color="green" data-testid="highlight">Point fort</span></p>
            <PrInput label="Commentaire" model-value="Disponible le mercredi" />
          </PrCard>
          <PrSection background="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAAAAAAALAAAAAABAAEAAAIBRAA7">
            <p data-testid="on-image">Rejoignez-nous</p>
          </PrSection>
          <div style="height: 200vh"></div>
          <PrReveal><p data-testid="below">Plus bas dans la page</p></PrReveal>
        </PrAppShell>
        <PrFab label="Aide" :icon="CircleHelp" />
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    const color = (id: string) => getComputedStyle(canvas.getByTestId(id)).color
    const main = canvasElement.querySelector<HTMLElement>('main')!
    const shell = canvasElement.querySelector<HTMLElement>('.pr-app-shell')!
    const reveal = canvasElement.querySelector<HTMLElement>('.pr-reveal__inner')!
    const dark = color('text')

    await onPaper(async () => {
      for (const id of ['text', 'on-image']) await expect(color(id)).toBe('rgb(15, 23, 42)')
      // As it was written, not its light shade for a dark background.
      await expect(color('colored')).toBe('rgb(185, 28, 28)')
      // The light highlight and its own underline, under the dark text.
      const highlight = getComputedStyle(canvas.getByTestId('highlight'))
      await expect(highlight.color).toBe('rgb(15, 23, 42)')
      await expect(highlight.backgroundColor).toBe('rgb(210, 249, 233)')
      await expect(highlight.textDecorationColor).toBe('rgb(16, 107, 80)')
      await expect(getComputedStyle(document.documentElement).colorScheme).toBe('light')
      for (const name of ['pr-skip-link', 'pr-navbar', 'pr-sidebar', 'pr-fab']) {
        await expect(canvasElement.querySelector(`.${name}`)).not.toBeVisible()
      }
      await expect(main.clientWidth).toBe(shell.clientWidth)
      await expect(getComputedStyle(canvasElement.querySelector('.pr-section--image')!).backgroundImage).toBe('none')
      await waitFor(() => expect(getComputedStyle(reveal).opacity).toBe('1'))
    })

    // Nothing changes on screen.
    await expect(dark).toBe('rgb(250, 250, 255)')
    await waitFor(() => expect(color('text')).toBe(dark))
    await expect(canvasElement.querySelector('.pr-navbar')).toBeVisible()
  },
}

// The arrows and the pause button of the carousels are of no use on paper.
// noinspection JSUnusedGlobalSymbols
export const Carousels: Story = {
  render: () => ({
    components: { PrCarousel },
    setup: () => ({
      items: ['Camille', 'Alex', 'Claire', 'Marc', 'Imane'].map(title => ({ title, description: 'On se sent vraiment accompagnés.' })),
    }),
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;">
        <PrCarousel :items="items" aria-label="Étapes" />
        <PrCarousel variant="cards" :items="items" aria-label="Actualités" />
        <PrCarousel variant="testimonials" :items="items" aria-label="Témoignages" />
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('button').length).toBeGreaterThanOrEqual(6))
  const buttons = Array.from(canvasElement.querySelectorAll('button'))
    const text = canvas.getAllByText('On se sent vraiment accompagnés.')[0]
    const width = text.parentElement!.offsetWidth
    await waitFor(() => expect(buttons.filter(button => button.checkVisibility({ visibilityProperty: true })).length).toBeGreaterThanOrEqual(6))
    await onPaper(async () => {
      for (const button of buttons) await expect(button).not.toBeVisible()
      await expect(text).toBeVisible()
      await expect(text.parentElement!.offsetWidth).toBe(width)
    })
    await expect(buttons[0]).toBeVisible()
  },
}
