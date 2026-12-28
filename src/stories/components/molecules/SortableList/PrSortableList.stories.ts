import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref, type ConcreteComponent } from 'vue'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrBadge } from '../../../../components/atoms/Badge'
import { PrListItem } from '../../../../components/molecules/ListItem'
import { PrSortableList, type PrSortableListChange } from '../../../../components/molecules/SortableList'
import '../../../stories.css'

interface Lesson {
  id: number
  title: string
  minutes: number
}

// A generic component (its items are typed by v-model): Meta<typeof PrSortableList> cannot infer its props.
const meta = {
  title: 'Data Display/SortableList',
  component: PrSortableList as ConcreteComponent,
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj

const titles = (list: HTMLElement) => within(list).getAllByRole('listitem').map((item) => item.textContent?.replace(/\d+ min/, '').trim())

/** The plan of a formation: lessons move inside a module, or from one module to the other. */
export const Modules: Story = {
  render: () => ({
    components: { PrBadge, PrListItem, PrSortableList },
    setup() {
      const understand = ref<Lesson[]>([
        { id: 1, title: 'Les formes du harcelement', minutes: 8 },
        { id: 2, title: 'Les acteurs', minutes: 6 },
        { id: 3, title: 'Les signes a reperer', minutes: 7 },
      ])
      const act = ref<Lesson[]>([{ id: 4, title: 'Mesurer l urgence', minutes: 6 }])
      const lastChange = ref('')
      const onChange = (change: PrSortableListChange<Lesson>) => {
        lastChange.value = `${change.item.title} : ${change.from} > ${change.to}`
      }

      return { understand, act, lastChange, onChange }
    },
    template: `
      <div class="story-column" style="max-width: 32rem">
        <strong>Module 1 : Comprendre</strong>
        <PrSortableList v-model="understand" group="lessons" list-id="m1" aria-label="Module 1" data-testid="m1" @change="onChange">
          <template #default="{ item }">
            <PrListItem :title="item.title"><template #actions><PrBadge>{{ item.minutes }} min</PrBadge></template></PrListItem>
          </template>
        </PrSortableList>
        <strong>Module 2 : Agir</strong>
        <PrSortableList v-model="act" group="lessons" list-id="m2" aria-label="Module 2" data-testid="m2" empty-text="Deposez une lecon ici" @change="onChange">
          <template #default="{ item }">
            <PrListItem :title="item.title"><template #actions><PrBadge>{{ item.minutes }} min</PrBadge></template></PrListItem>
          </template>
        </PrSortableList>
        <p data-testid="last-change">{{ lastChange }}</p>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = canvas.getByTestId('m1')
    const second = canvas.getByTestId('m2')

    // Keyboard: pick up the last lesson of module 1, step past the end into module 2, drop it.
    canvas.getByRole('button', { name: 'Déplacer Les signes a reperer' }).focus()
    await userEvent.keyboard(' ')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(titles(second)).toEqual(['Les signes a reperer', 'Mesurer l urgence']))
    await expect(canvas.getByRole('button', { name: 'Déplacer Les signes a reperer' })).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(canvas.getByTestId('last-change')).toHaveTextContent('Les signes a reperer : m1 > m2')

    // Mouse: drag the first lesson of module 1 below the second one.
    const grip = canvas.getByRole('button', { name: 'Déplacer Les formes du harcelement' })
    const target = within(first).getAllByRole('listitem')[1]!.getBoundingClientRect()
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: grip },
      { coords: { clientX: target.left + 20, clientY: target.top + 5 } },
      { coords: { clientX: target.left + 20, clientY: target.bottom - 2 } },
      { keys: '[/MouseLeft]' },
    ])
    await waitFor(() => expect(titles(first)).toEqual(['Les acteurs', 'Les formes du harcelement']))
  },
}

interface PlanModule {
  id: number
  title: string
  lessons: Pick<Lesson, 'id' | 'title'>[]
}

/** Lessons listed inside their module, each kind in its own group: ids may be the same in both. */
export const Nested: Story = {
  render: () => ({
    components: { PrSortableList },
    setup() {
      const modules = ref<PlanModule[]>([
        { id: 1, title: 'Accueil', lessons: [{ id: 1, title: 'Bienvenue' }, { id: 2, title: 'Se presenter' }] },
        { id: 2, title: 'Reperer', lessons: [{ id: 3, title: 'Les signes' }] },
        { id: 3, title: 'Agir', lessons: [{ id: 4, title: 'La loi' }] },
      ])

      return { modules }
    },
    template: `
      <div class="story-column" style="max-width: 32rem">
        <PrSortableList v-model="modules" group="plan-modules" aria-label="Modules">
          <template #default="{ item: module }">
            <strong data-testid="module">{{ module.title }}</strong>
            <PrSortableList v-model="module.lessons" group="plan-lessons" :list-id="module.id" :aria-label="'Lecons de ' + module.title">
              <template #default="{ item }"><span data-testid="lesson">{{ item.title }}</span></template>
            </PrSortableList>
          </template>
        </PrSortableList>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const texts = (testId: string) => canvas.getAllByTestId(testId).map((element) => element.textContent)

    // Enter twice on the same button: the module goes down twice, its lessons do not move.
    canvas.getByRole('button', { name: 'Descendre Accueil' }).focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Descendre Accueil' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(texts('module')).toEqual(['Reperer', 'Agir', 'Accueil']))
    await expect(texts('lesson')).toEqual(['Les signes', 'La loi', 'Bienvenue', 'Se presenter'])

    // Arrows: the held module keeps answering, up to Escape, which puts it back.
    canvas.getByRole('button', { name: 'Déplacer Reperer' }).focus()
    await userEvent.keyboard(' ')
    for (const key of ['{ArrowDown}', '{ArrowDown}', '{ArrowUp}']) {
      await userEvent.keyboard(key)
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Déplacer Reperer' })).toHaveFocus())
    }
    await expect(texts('module')).toEqual(['Agir', 'Reperer', 'Accueil'])
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(texts('module')).toEqual(['Reperer', 'Agir', 'Accueil']))
  },
}

/**
 * On a phone, a list inside another one: narrower than 18rem, the grip and the buttons of a row go
 * above its content, which keeps the whole width. The outer list, wider, stays on one line.
 */
export const NarrowNested: Story = {
  render: () => ({
    components: { PrBadge, PrSortableList },
    setup: () => ({
      modules: ref<PlanModule[]>([
        { id: 1, title: 'Accueil', lessons: [{ id: 1, title: 'Bienvenue dans la formation' }, { id: 2, title: 'Se presenter au groupe' }] },
        { id: 2, title: 'Reperer', lessons: [{ id: 3, title: 'Les signes a reperer' }] },
      ]),
    }),
    template: `
      <div style="width: 316px">
        <PrSortableList v-model="modules" aria-label="Modules">
          <template #default="{ item: module }">
            <section style="display: grid; gap: var(--pr-space-3); padding: var(--pr-space-4); border: 1px solid var(--pr-color-border); border-radius: var(--pr-radius-lg)">
              <strong>{{ module.title }}</strong>
              <PrSortableList v-model="module.lessons" group="narrow-lessons" :list-id="module.id" :aria-label="'Lecons de ' + module.title">
                <template #default="{ item }">
                  <div data-testid="lesson" style="display: flex; flex-wrap: wrap; gap: var(--pr-space-2); padding: var(--pr-space-2); border: 1px solid var(--pr-color-border); border-radius: var(--pr-radius-md)">
                    <span>{{ item.title }}</span><PrBadge>Publiee</PrBadge>
                  </div>
                </template>
              </PrSortableList>
            </section>
          </template>
        </PrSortableList>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = (element: Element) => element.getBoundingClientRect()
    const button = (name: string) => canvas.getByRole('button', { name })

    // The lesson takes the whole width of its list, under its grip and its buttons.
    const lesson = canvas.getAllByTestId('lesson')[0]!
    const row = lesson.closest('li')!
    const grip = button('Déplacer Bienvenue dans la formation')
    const up = button('Monter Bienvenue dans la formation')
    const down = button('Descendre Bienvenue dans la formation')
    await expect(box(lesson).width).toBeCloseTo(box(row).width, 0)
    await expect(box(lesson).top).toBeGreaterThanOrEqual(box(grip).bottom)
    await expect(box(up).top).toBe(box(grip).top)
    await expect(box(down).right).toBeCloseTo(box(row).right, 0)

    // The list of modules is wide enough: its buttons stay beside the content.
    const module = lesson.closest('section')!
    await expect(box(button('Descendre Accueil')).left).toBeGreaterThan(box(module).right)

    // The copy that follows the pointer keeps the layout of its row.
    const height = box(row).height
    // One user for the whole gesture: it remembers the pressed button.
    const user = userEvent.setup()
    await user.pointer([
      { keys: '[MouseLeft>]', target: grip },
      { coords: { clientX: box(grip).left + 10, clientY: box(grip).top + 24 } },
    ])
    const overlay = document.querySelector('.pr-sortable-list__overlay')!
    await expect(box(overlay).height).toBeCloseTo(height, 0)
    await user.pointer({ keys: '[/MouseLeft]' })
    await waitFor(() => expect(document.querySelector('.pr-sortable-list__overlay')).toBeNull())
  },
}

/** Lists whose width comes from their content (an item of a flex row, a `fit-content` parent) keep their room. */
export const SizedByContent: Story = {
  render: () => ({
    components: { PrSortableList },
    setup: () => ({
      short: ref([{ id: 1, title: 'Accueil' }, { id: 2, title: 'Agir' }]),
      long: ref([{ id: 1, title: 'Les formes du harcelement scolaire' }, { id: 2, title: 'Les signes a reperer' }]),
    }),
    template: `
      <div style="display: grid; gap: var(--pr-space-6); width: 700px">
        <div v-for="(items, name) in { short, long }" :key="name" style="display: flex; gap: var(--pr-space-4)">
          <PrSortableList :model-value="items" :aria-label="'flex ' + name">
            <template #default="{ item }"><span style="white-space: nowrap">{{ item.title }}</span></template>
          </PrSortableList>
          <span>A cote de la liste</span>
        </div>
        <div style="width: fit-content">
          <PrSortableList :model-value="long" aria-label="fit-content">
            <template #default="{ item }"><span style="white-space: nowrap">{{ item.title }}</span></template>
          </PrSortableList>
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Two frames: the layout chosen from the measured width is settled.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    for (const name of ['flex short', 'flex long', 'fit-content']) {
      const list = canvas.getByRole('list', { name })
      const box = list.getBoundingClientRect()
      for (const element of list.querySelectorAll('span, button')) {
        await expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(box.right + 1)
      }
    }
    // Wide enough for its content and its buttons: one line, as in a list that fills its parent.
    for (const name of ['flex long', 'fit-content']) {
      const [grip, , down] = within(canvas.getByRole('list', { name })).getAllByRole('button')
      const content = canvas.getByRole('list', { name }).querySelector('span')!.getBoundingClientRect()
      await expect(content.left).toBeGreaterThanOrEqual(grip!.getBoundingClientRect().right)
      await expect(content.right).toBeLessThanOrEqual(down!.getBoundingClientRect().left)
    }
  },
}

/** Without v-model, in a Blade form: the keys are posted in their order as `lesson_ids[]`. */
export const InAForm: Story = {
  render: () => ({
    components: { PrSortableList },
    template: `
      <form class="story-column" style="max-width: 32rem">
        <PrSortableList
          name="lesson_ids"
          aria-label="Lecons du module"
          :default-value="[{ id: 1, title: 'Les formes' }, { id: 2, title: 'Les acteurs' }, { id: 3, title: 'Les signes' }]"
        >
          <template #default="{ item }"><span>{{ item.title }}</span></template>
        </PrSortableList>
      </form>
    `,
  }),
}

interface TimelineEvent {
  id: string
  label: string
}

/**
 * A timeline to put in order (a case study): events wait in a pool with no limit, each box (a
 * date) takes one (`:max="1"`). A full box refuses an event with the pointer, the keyboard or the
 * buttons: it says so, and the event goes back to its place. The keyboard skips a full box.
 */
export const Timeline: Story = {
  name: 'Frise chronologique',
  render: () => ({
    components: { PrSortableList },
    setup() {
      const pool = ref<TimelineEvent[]>([
        { id: 'report', label: 'Signalement au CPE' },
        { id: 'meeting', label: 'Entretien avec la famille' },
        { id: 'council', label: 'Conseil de discipline' },
        { id: 'follow', label: 'Point de suivi' },
      ])
      const boxes = ref([
        { id: 'sep', date: 'Septembre', events: [] as TimelineEvent[] },
        { id: 'oct', date: 'Octobre', events: [] as TimelineEvent[] },
        { id: 'nov', date: 'Novembre', events: [] as TimelineEvent[] },
        { id: 'dec', date: 'Decembre', events: [] as TimelineEvent[] },
      ])

      return { pool, boxes }
    },
    template: `
      <div class="story-column" style="max-width: 60rem">
        <strong id="pool-title">Evenements a placer</strong>
        <PrSortableList v-model="pool" group="timeline" list-id="pool" aria-label="Evenements a placer" data-testid="pool" empty-text="Tous les evenements sont places">
          <template #default="{ item }"><span>{{ item.label }}</span></template>
        </PrSortableList>
        <ol style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: var(--pr-space-4); margin: 0; padding: 0; list-style: none">
          <li v-for="box in boxes" :key="box.id" style="display: grid; gap: var(--pr-space-2); align-content: start; padding: var(--pr-space-3); border: 1px solid var(--pr-color-border); border-radius: var(--pr-radius-lg); background: var(--pr-color-surface)">
            <strong>{{ box.date }}</strong>
            <PrSortableList v-model="box.events" group="timeline" :list-id="box.id" :aria-label="box.date" :max="1" :data-testid="box.id" empty-text="Deposez un evenement">
              <template #default="{ item }"><span>{{ item.label }}</span></template>
            </PrSortableList>
          </li>
        </ol>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const labels = (testId: string) => within(canvas.getByTestId(testId)).queryAllByRole('listitem').map((item) => item.textContent?.trim())

    // Keyboard: the first event goes past the end of the pool, into September.
    canvas.getByRole('button', { name: 'Déplacer Point de suivi' }).focus()
    await userEvent.keyboard(' ')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard(' ')
    await waitFor(() => expect(labels('sep')).toEqual(['Point de suivi']))

    // A button: September is full, the event lands in October and the full box is named.
    await userEvent.click(canvas.getByRole('button', { name: 'Descendre Conseil de discipline' }))
    await waitFor(() => expect(labels('oct')).toEqual(['Conseil de discipline']))
    await expect(labels('sep')).toEqual(['Point de suivi'])
    await expect(canvasElement).toHaveTextContent('Septembre : cette case est pleine.')

    // Mouse: dropped on a full box, the event goes back to the pool and the box says why.
    const grip = canvas.getByRole('button', { name: 'Déplacer Signalement au CPE' })
    const september = canvas.getByTestId('sep').getBoundingClientRect()
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: grip },
      { coords: { clientX: september.left + 20, clientY: september.top + 10 } },
      { coords: { clientX: september.left + 24, clientY: september.top + 12 } },
      { keys: '[/MouseLeft]' },
    ])
    await waitFor(() => expect(within(canvas.getByTestId('sep')).getByText('Cette case est pleine')).toBeVisible())
    await expect(labels('sep')).toEqual(['Point de suivi'])
    await expect(labels('pool')).toEqual(['Signalement au CPE', 'Entretien avec la famille'])
  },
}
