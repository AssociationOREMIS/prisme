import { composeStories, setProjectAnnotations } from '@storybook/vue3-vite'
import { afterEach, beforeAll, describe, expect, test } from 'vitest'
import preview from '../../.storybook/preview'

/**
 * WCAG 1.4.10: no story makes the page scroll sideways on a phone. The story tests run in a 1200 px
 * window, where the CSS rules that follow the screen width never apply. vite.config.ts runs this file
 * in a window of 320 px and in one of 390 px. The stories are only shown, their interactions (written
 * for a large screen) are not played.
 */

/** Stories allowed to scroll sideways, `file/export`, with the reason. Keep it short. */
const EXCEPTIONS: Record<string, string> = {
  // Their own frame has a fixed width, the size of the case they show, wider than the phone.
  'PrBadge/LongText': 'column of 300 px plus the margins of the story',
  'PrEmbed/AspectRatioNarrow': 'frames of 272 and 382 px',
  'PrSortableList/NarrowNested': 'column of 316 px plus the margins of the story',
  'PrSortableList/SizedByContent': 'frame of 700 px',
  'PrTable/ScrollHint': 'frames of 320 px plus the margins of the story',
  'PrTable/Stacked': 'frame of 800 px beside the narrow one',
  'PrTable/StackedTurnedOff': 'column of 320 px plus the margins of the story',
  'PrWorkspace/LargeText': 'column of 800 px with enlarged text',
  'PrWorkspace/OpenedFromTheWork': 'column of 500 px',
  'Foundations.Shadows/DarkTheme': 'sample cards of 20 rem, no component',
}

/** Longest wait for a page still too wide: a width measured while the content settles is not a fault. */
const SETTLE_TIMEOUT = 2500

type StoryModule = Parameters<typeof composeStories>[0]

const modules = import.meta.glob<StoryModule>('./**/*.stories.ts')

setProjectAnnotations(preview)

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve))
const excess = () => document.documentElement.scrollWidth - document.documentElement.clientWidth

/** What the page scrolls by once its width is stable, 0 when it fits. */
async function settledExcess(): Promise<number> {
  const deadline = performance.now() + SETTLE_TIMEOUT
  // Two frames: Vue's updates after the mount, then those of the ResizeObservers.
  await nextFrame()
  await nextFrame()
  while (excess() > 0 && performance.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50))
  return excess()
}

/** The elements that stick out the most, to find the culprit from the CI log. */
function widest(): string[] {
  const width = document.documentElement.clientWidth
  return Array.from(document.body.querySelectorAll('*'))
    .map(element => ({ element, right: Math.round(element.getBoundingClientRect().right) }))
    .filter(({ right }) => right > width)
    .sort((a, b) => b.right - a.right)
    .slice(0, 5)
    .map(({ element, right }) => `${element.tagName.toLowerCase()}.${(element.getAttribute('class') ?? '').split(' ')[0]} (${right} px)`)
}

/** The stories as they first show: a play function would open menus and take seconds. */
function withoutPlay(module: StoryModule): StoryModule {
  return Object.fromEntries(Object.entries(module)
    .map(([name, value]) => [name, value && typeof value === 'object' ? { ...value, play: undefined } : value])) as unknown as StoryModule
}

beforeAll(() => document.fonts.ready)
afterEach(() => window.scrollTo(0, 0))

for (const [path, load] of Object.entries(modules)) {
  const file = path.replace(/^.*\//, '').replace('.stories.ts', '')

  describe(file, async () => {
    const stories = composeStories(withoutPlay(await load())) as Record<string, { run: () => Promise<void> }>

    for (const [name, story] of Object.entries(stories)) {
      test.skipIf(`${file}/${name}` in EXCEPTIONS)(name, async () => {
        await story.run()
        expect(await settledExcess(), `scrolls sideways: ${widest().join(', ')}`).toBe(0)
      })
    }
  })
}
