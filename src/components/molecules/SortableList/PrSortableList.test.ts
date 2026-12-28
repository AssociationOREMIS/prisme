// @vitest-environment jsdom
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrSortableList } from '.'
import { dragState, refusedList } from './sortable'

interface Lesson {
  id: number
  title: string
}

const lessons = (): Lesson[] => [
  { id: 1, title: 'Les formes' },
  { id: 2, title: 'Les acteurs' },
  { id: 3, title: 'Les signes' },
]

const wrappers: VueWrapper[] = []

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  dragState.value = null
  refusedList.value = null
  document.body.innerHTML = ''
  vi.useRealTimers()
})

/** Two lists of one group, as the modules of a formation: their items, kept by v-model. */
function mountModules() {
  const first = ref<Lesson[]>(lessons())
  const second = ref<Lesson[]>([{ id: 4, title: 'La loi' }])
  const changes: unknown[] = []
  const wrapper = mount(defineComponent({
    components: { PrSortableList },
    setup: () => ({ first, second, changes }),
    template: `
      <PrSortableList v-model="first" group="lessons" list-id="m1" aria-label="Module 1" @change="changes.push($event)">
        <template #default="{ item }"><span>{{ item.title }}</span></template>
      </PrSortableList>
      <PrSortableList v-model="second" group="lessons" list-id="m2" aria-label="Module 2" @change="changes.push($event)">
        <template #default="{ item }"><span>{{ item.title }}</span></template>
      </PrSortableList>
    `,
  }), { attachTo: document.body })
  wrappers.push(wrapper)

  return { wrapper, first, second, changes }
}

const titles = (items: Lesson[]) => items.map((item) => item.title)
const grip = (wrapper: VueWrapper, name: string) => wrapper.find<HTMLElement>(`button[aria-label="Déplacer ${name}"]`)
const live = (wrapper: VueWrapper) => wrapper.findAll('[role="status"]').map((region) => region.text()).join(' ')

async function press(wrapper: VueWrapper, name: string, key: string) {
  await grip(wrapper, name).trigger('keydown', { key })
  await nextTick()
  await nextTick()
}

describe('PrSortableList', () => {
  it('shows each item with a named grip that explains the keyboard', () => {
    const wrapper = mount(PrSortableList<Lesson>, {
      props: { defaultValue: lessons() },
      slots: { default: '<template #default="{ item }">{{ item.title }}</template>' },
      attachTo: document.body,
    })
    wrappers.push(wrapper)

    expect(wrapper.findAll('li').map((row) => row.text())).toEqual(['Les formes', 'Les acteurs', 'Les signes'])
    const describedBy = grip(wrapper, 'Les formes').attributes('aria-describedby')
    expect(document.getElementById(describedBy!)?.textContent).toContain('flèches haut et bas')
  })

  it('moves an item down with the keyboard and tells where it landed', async () => {
    const { wrapper, first, changes } = mountModules()

    await press(wrapper, 'Les formes', ' ')
    expect(live(wrapper)).toContain('Déplacement de Les formes, position 1 sur 3.')

    await press(wrapper, 'Les formes', 'ArrowDown')
    expect(titles(first.value)).toEqual(['Les acteurs', 'Les formes', 'Les signes'])
    expect(live(wrapper)).toContain('Position 2 sur 3.')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Déplacer Les formes')

    await press(wrapper, 'Les formes', 'Enter')
    expect(live(wrapper)).toContain('Déplacement terminé : Les formes, position 2 sur 3.')
    expect(changes).toEqual([{ item: { id: 1, title: 'Les formes' }, from: 'm1', to: 'm1', oldIndex: 0, newIndex: 1 }])
  })

  it('sends an item into the next list of its group past the end', async () => {
    const { wrapper, first, second, changes } = mountModules()

    await press(wrapper, 'Les signes', ' ')
    await press(wrapper, 'Les signes', 'ArrowDown')

    expect(titles(first.value)).toEqual(['Les formes', 'Les acteurs'])
    expect(titles(second.value)).toEqual(['Les signes', 'La loi'])
    expect(live(wrapper)).toContain('Module 2, position 1 sur 2.')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Déplacer Les signes')

    await press(wrapper, 'Les signes', ' ')
    expect(changes).toEqual([{ item: { id: 3, title: 'Les signes' }, from: 'm1', to: 'm2', oldIndex: 2, newIndex: 0 }])
  })

  it('puts every list back on Escape', async () => {
    const { wrapper, first, second, changes } = mountModules()

    await press(wrapper, 'Les signes', ' ')
    await press(wrapper, 'Les signes', 'ArrowDown')
    await press(wrapper, 'Les signes', 'ArrowDown')
    await press(wrapper, 'Les signes', 'Escape')

    expect(titles(first.value)).toEqual(['Les formes', 'Les acteurs', 'Les signes'])
    expect(titles(second.value)).toEqual(['La loi'])
    expect(live(wrapper)).toContain('Déplacement annulé : Les signes reprend sa place.')
    expect(changes).toEqual([])
  })

  it('stays put at the top of the first list', async () => {
    const { wrapper, first } = mountModules()

    await press(wrapper, 'Les formes', ' ')
    await press(wrapper, 'Les formes', 'ArrowUp')

    expect(titles(first.value)).toEqual(['Les formes', 'Les acteurs', 'Les signes'])
  })

  it('posts the keys in their order with a native form', async () => {
    const wrapper = mount(PrSortableList<Lesson>, {
      props: { defaultValue: lessons(), name: 'lesson_ids' },
      attachTo: document.body,
    })
    wrappers.push(wrapper)

    await press(wrapper, 'Les formes', ' ')
    await press(wrapper, 'Les formes', 'ArrowDown')

    const inputs = wrapper.findAll('input[type="hidden"]')
    expect(inputs.map((input) => input.attributes('name'))).toEqual(['lesson_ids[]', 'lesson_ids[]', 'lesson_ids[]'])
    expect(inputs.map((input) => (input.element as HTMLInputElement).value)).toEqual(['2', '1', '3'])
  })

  it('shows where to drop in an empty list', () => {
    const wrapper = mount(PrSortableList<Lesson>, { props: { defaultValue: [], emptyText: 'Aucune leçon' }, attachTo: document.body })
    wrappers.push(wrapper)

    expect(wrapper.find('.pr-sortable-list__empty').text()).toBe('Aucune leçon')
  })

  it('has no grips when disabled', () => {
    const wrapper = mount(PrSortableList<Lesson>, { props: { defaultValue: lessons(), disabled: true }, attachTo: document.body })
    wrappers.push(wrapper)

    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('drags an item with the pointer to the height it is dropped at', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    const { wrapper, first, changes } = mountModules()

    // jsdom lays nothing out: give the first list and its rows a place on the page, 40px apart.
    const lists = wrapper.findAll('.pr-sortable-list')
    lists[0]!.element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 120)
    lists[1]!.element.getBoundingClientRect = () => new DOMRect(0, 500, 300, 40)
    const placeRows = () => lists[0]!.findAll('li').forEach((row, index) => {
      row.element.getBoundingClientRect = () => new DOMRect(0, index * 40, 300, 40)
    })
    placeRows()

    grip(wrapper, 'Les formes').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 }))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10, clientY: 12 }))
    await nextTick()
    expect(dragState.value).toBeNull()

    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10, clientY: 100 }))
    await nextTick()
    expect(document.querySelector('.pr-sortable-list__overlay')).not.toBeNull()
    expect(titles(first.value)).toEqual(['Les acteurs', 'Les signes', 'Les formes'])

    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()
    expect(document.querySelector('.pr-sortable-list__overlay')).toBeNull()
    expect(changes).toEqual([{ item: { id: 1, title: 'Les formes' }, from: 'm1', to: 'm1', oldIndex: 0, newIndex: 2 }])
    vi.unstubAllGlobals()
  })
})

/** A timeline: a pool of events and boxes (dates) that take one event each. */
function mountTimeline() {
  const pool = ref<Lesson[]>([{ id: 1, title: 'Signalement' }, { id: 2, title: 'Entretien' }])
  const first = ref<Lesson[]>([{ id: 3, title: 'Premier incident' }])
  const second = ref<Lesson[]>([])
  const changes: unknown[] = []
  const wrapper = mount(defineComponent({
    components: { PrSortableList },
    setup: () => ({ pool, first, second, changes }),
    template: `
      <PrSortableList v-model="pool" group="timeline" list-id="pool" aria-label="Événements" @change="changes.push($event)">
        <template #default="{ item }"><span>{{ item.title }}</span></template>
      </PrSortableList>
      <PrSortableList v-model="first" group="timeline" list-id="d1" aria-label="Septembre" :max="1" @change="changes.push($event)">
        <template #default="{ item }"><span>{{ item.title }}</span></template>
      </PrSortableList>
      <PrSortableList v-model="second" group="timeline" list-id="d2" aria-label="Octobre" :max="1" @change="changes.push($event)">
        <template #default="{ item }"><span>{{ item.title }}</span></template>
      </PrSortableList>
    `,
  }), { attachTo: document.body })
  wrappers.push(wrapper)

  return { wrapper, pool, first, second, changes }
}

describe('PrSortableList max', () => {
  it('skips a full box with the keyboard and says it is full', async () => {
    const { wrapper, pool, first, second } = mountTimeline()

    await press(wrapper, 'Entretien', ' ')
    await press(wrapper, 'Entretien', 'ArrowDown')

    expect(titles(pool.value)).toEqual(['Signalement'])
    expect(titles(first.value)).toEqual(['Premier incident'])
    expect(titles(second.value)).toEqual(['Entretien'])
    expect(live(wrapper)).toContain('Septembre : cette case est pleine. Octobre, position 1 sur 1.')
  })

  it('keeps the item in place when every box ahead is full', async () => {
    const { wrapper, pool, first, second } = mountTimeline()
    second.value = [{ id: 5, title: 'Sanction' }]
    await nextTick()

    await press(wrapper, 'Entretien', ' ')
    await press(wrapper, 'Entretien', 'ArrowDown')

    expect(titles(pool.value)).toEqual(['Signalement', 'Entretien'])
    expect(titles(first.value)).toEqual(['Premier incident'])
    expect(live(wrapper)).toContain('Septembre : cette case est pleine.')
    // Shown in words beside the red outline, not by color alone.
    const box = wrapper.findAll('.pr-sortable-list')[1]!
    expect(box.classes()).toContain('pr-sortable-list--refusing')
    expect(box.find('.pr-sortable-list__full').text()).toBe('Cette case est pleine')
    expect(dragState.value?.key).toBe('2')
  })

  it('refuses a move button into a full box, and the button keeps the focus', async () => {
    const { wrapper, pool, first, second, changes } = mountTimeline()
    second.value = [{ id: 5, title: 'Sanction' }]
    await nextTick()

    const button = wrapper.find('button[aria-label="Descendre Entretien"]')
    expect(button.attributes('aria-disabled')).toBe('false')
    ;(button.element as HTMLElement).focus()
    await button.trigger('click')
    await nextTick()

    expect(titles(pool.value)).toEqual(['Signalement', 'Entretien'])
    expect(titles(first.value)).toEqual(['Premier incident'])
    expect(changes).toEqual([])
    expect(dragState.value).toBeNull()
    expect(live(wrapper)).toContain('Septembre : cette case est pleine.')
    expect(document.activeElement).toBe(button.element)
  })

  it('takes an item moved inside a full box, and gives one back to the pool', async () => {
    const { wrapper, pool, first } = mountTimeline()

    await wrapper.find('button[aria-label="Monter Premier incident"]').trigger('click')
    await nextTick()

    expect(titles(pool.value)).toEqual(['Signalement', 'Entretien', 'Premier incident'])
    expect(first.value).toEqual([])
  })

  it('sends a pointer drop on a full box back to its place', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    const { wrapper, pool, first, changes } = mountTimeline()

    const lists = wrapper.findAll('.pr-sortable-list')
    lists[0]!.element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 80)
    lists[1]!.element.getBoundingClientRect = () => new DOMRect(0, 200, 300, 40)
    lists[2]!.element.getBoundingClientRect = () => new DOMRect(0, 400, 300, 40)
    lists[0]!.findAll('li').forEach((row, index) => {
      row.element.getBoundingClientRect = () => new DOMRect(0, index * 40, 300, 40)
    })

    grip(wrapper, 'Signalement').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 }))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10, clientY: 210 }))
    await nextTick()

    expect(titles(first.value)).toEqual(['Premier incident'])
    expect(lists[1]!.classes()).toContain('pr-sortable-list--refusing')

    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()

    expect(titles(pool.value)).toEqual(['Signalement', 'Entretien'])
    expect(titles(first.value)).toEqual(['Premier incident'])
    expect(changes).toEqual([])
    expect(live(wrapper)).toContain('Septembre : cette case est pleine.')
    vi.unstubAllGlobals()
  })

  it('drops with the pointer into a box with room', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    const { wrapper, pool, second, changes } = mountTimeline()

    const lists = wrapper.findAll('.pr-sortable-list')
    lists[0]!.element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 80)
    lists[1]!.element.getBoundingClientRect = () => new DOMRect(0, 200, 300, 40)
    lists[2]!.element.getBoundingClientRect = () => new DOMRect(0, 400, 300, 40)

    grip(wrapper, 'Signalement').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 }))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10, clientY: 410 }))
    await nextTick()
    window.dispatchEvent(new MouseEvent('pointerup'))
    await nextTick()

    expect(titles(pool.value)).toEqual(['Entretien'])
    expect(titles(second.value)).toEqual(['Signalement'])
    expect(changes).toEqual([{ item: { id: 1, title: 'Signalement' }, from: 'pool', to: 'd2', oldIndex: 0, newIndex: 0 }])
    vi.unstubAllGlobals()
  })
})

describe('PrSortableList nested', () => {
  interface Module extends Lesson { lessons: Lesson[] }

  /** The plan of a formation: lessons listed inside their module, numbered from `firstLessonId`. */
  function mountPlan(firstLessonId: number) {
    const lesson = (offset: number, title: string): Lesson => ({ id: firstLessonId + offset, title })
    const modules = ref<Module[]>([
      { id: 1, title: 'Accueil', lessons: [lesson(0, 'Bienvenue'), lesson(1, 'Se présenter')] },
      { id: 2, title: 'Repérer', lessons: [lesson(2, 'Les signes'), lesson(3, 'Les acteurs')] },
      { id: 3, title: 'Agir', lessons: [lesson(4, 'La loi')] },
    ])
    const moduleChanges: unknown[] = []
    const lessonChanges: unknown[] = []
    const wrapper = mount(defineComponent({
      components: { PrSortableList },
      setup: () => ({ modules, moduleChanges, lessonChanges }),
      template: `
        <PrSortableList v-model="modules" group="modules" aria-label="Modules" @change="moduleChanges.push($event)">
          <template #default="{ item: module }">
            <strong>{{ module.title }}</strong>
            <PrSortableList v-model="module.lessons" group="lessons" :list-id="module.id" :aria-label="module.title" @change="lessonChanges.push($event)">
              <template #default="{ item }"><span>{{ item.title }}</span></template>
            </PrSortableList>
          </template>
        </PrSortableList>
      `,
    }), { attachTo: document.body })
    wrappers.push(wrapper)

    return { wrapper, modules, moduleChanges, lessonChanges }
  }

  const focused = () => document.activeElement?.getAttribute('aria-label')

  /** Press the focused button, as Enter does: a wrong focus moves the wrong item. */
  async function clickFocused() {
    ;(document.activeElement as HTMLElement).click()
    await nextTick()
    await nextTick()
  }

  // Modules and lessons come from two tables: their ids may be the same or not.
  it.each([['the same keys', 1], ['other keys', 101]])('keeps the focus on the button of the module that moved, with lessons of %s', async (_, firstLessonId) => {
    const { wrapper, modules, moduleChanges, lessonChanges } = mountPlan(firstLessonId)

    wrapper.find<HTMLElement>('button[aria-label="Descendre Accueil"]').element.focus()
    await clickFocused()
    expect(focused()).toBe('Descendre Accueil')

    await clickFocused()
    expect(titles(modules.value)).toEqual(['Repérer', 'Agir', 'Accueil'])
    // Last of the list: its « Descendre » is off, the focus goes to its own « Monter ».
    expect(focused()).toBe('Monter Accueil')
    expect(moduleChanges).toHaveLength(2)
    expect(lessonChanges).toEqual([])
  })

  it('keeps hold of a module moved with the arrows when a lesson has its key', async () => {
    vi.useFakeTimers()
    const { wrapper, modules, moduleChanges } = mountPlan(1)

    grip(wrapper, 'Repérer').element.focus()
    await press(wrapper, 'Repérer', ' ')
    for (const key of ['ArrowDown', 'ArrowUp']) {
      await press(wrapper, 'Repérer', key)
      // The check made when the grip loses the focus runs on a timer.
      vi.runAllTimers()
      expect(focused()).toBe('Déplacer Repérer')
      expect(dragState.value?.key).toBe('2')
    }

    await press(wrapper, 'Repérer', 'ArrowUp')
    await press(wrapper, 'Repérer', 'Escape')
    expect(dragState.value).toBeNull()
    expect(titles(modules.value)).toEqual(['Accueil', 'Repérer', 'Agir'])
    expect(moduleChanges).toEqual([])
  })

  it('drops a held module when the focus goes to a lesson that has its key', async () => {
    vi.useFakeTimers()
    const { wrapper } = mountPlan(1)

    grip(wrapper, 'Accueil').element.focus()
    await press(wrapper, 'Accueil', ' ')
    grip(wrapper, 'Bienvenue').element.focus()
    vi.runAllTimers()

    expect(dragState.value).toBeNull()
  })

  it('drags a copy of the module, not of a lesson that has its key', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    const { wrapper } = mountPlan(1)

    grip(wrapper, 'Repérer').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 }))
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10, clientY: 30 }))

    expect(document.querySelector('.pr-sortable-list__overlay strong')?.textContent).toBe('Repérer')
    window.dispatchEvent(new MouseEvent('pointerup'))
    vi.unstubAllGlobals()
  })
})
