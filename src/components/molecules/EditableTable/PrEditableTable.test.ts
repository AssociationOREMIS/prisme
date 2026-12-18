// @vitest-environment jsdom
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrEditableTable, type PrEditableTableColumn, type PrEditableTableRow } from '.'

const columns: PrEditableTableColumn[] = [
  { key: 'date', label: 'Date', type: 'date', required: true },
  { key: 'event', label: 'Événement', type: 'textarea', hint: 'Une phrase suffit.' },
  { key: 'actor', label: 'Acteur', type: 'select', options: [{ label: 'CPE', value: 'cpe' }, { label: 'Famille', value: 'family' }] },
  { key: 'hours', label: 'Heures', type: 'number' },
]

const rows = (): PrEditableTableRow[] => [
  { date: '2026-09-14', event: 'Premier incident', actor: 'cpe', hours: 1 },
  { date: '2026-10-02', event: 'Entretien', actor: 'family', hours: 2 },
]

const wrappers: VueWrapper[] = []

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  vi.useRealTimers()
})

function mountTable(props: Record<string, unknown> = {}) {
  const model = ref<PrEditableTableRow[]>(rows())
  const wrapper = mount(defineComponent({
    components: { PrEditableTable },
    setup: () => ({ model, columns, props }),
    template: '<PrEditableTable v-model="model" :columns="columns" caption="Chronologie" v-bind="props" />',
  }), { attachTo: document.body })
  wrappers.push(wrapper)

  return { wrapper, model }
}

const field = (wrapper: VueWrapper, name: string) => wrapper.find(`[aria-label="${name}"]`)

describe('PrEditableTable', () => {
  it('names every field by its column and its row', () => {
    const { wrapper } = mountTable()

    expect(wrapper.find('caption').text()).toBe('Chronologie')
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual(['Ligne', 'Date*', 'ÉvénementUne phrase suffit.', 'Acteur', 'Heures', 'Actions'])
    expect((field(wrapper, 'Date, ligne 1').element as HTMLInputElement).value).toBe('2026-09-14')
    expect((field(wrapper, 'Événement, ligne 2').element as HTMLTextAreaElement).value).toBe('Entretien')
    expect((field(wrapper, 'Acteur, ligne 2').element as HTMLSelectElement).value).toBe('family')
    expect(field(wrapper, 'Date, ligne 1').attributes('required')).toBeDefined()
    // The hint is read with each field of its column.
    const describedBy = field(wrapper, 'Événement, ligne 1').attributes('aria-describedby')!
    expect(document.getElementById(describedBy)?.textContent).toBe('Une phrase suffit.')
    expect(wrapper.findAll('tbody th[scope="row"]').map((cell) => cell.text())).toEqual(['Ligne 11', 'Ligne 22'])
  })

  it('updates the rows as cells are filled, numbers as numbers', async () => {
    const { wrapper, model } = mountTable()

    await field(wrapper, 'Événement, ligne 1').setValue('Insultes en classe')
    await field(wrapper, 'Acteur, ligne 1').setValue('family')
    await field(wrapper, 'Heures, ligne 2').setValue('1.5')
    await field(wrapper, 'Heures, ligne 1').setValue('')

    expect(model.value[0]).toEqual({ date: '2026-09-14', event: 'Insultes en classe', actor: 'family', hours: null })
    expect(model.value[1]!.hours).toBe(1.5)
  })

  it('adds a row and puts the focus in its first field', async () => {
    const { wrapper, model } = mountTable()

    await wrapper.find('.pr-editable-table__add').trigger('click')
    await nextTick()

    expect(model.value).toHaveLength(3)
    expect(model.value[2]).toEqual({ date: '', event: '', actor: '', hours: null })
    expect(document.activeElement).toBe(field(wrapper, 'Date, ligne 3').element)
  })

  it('removes a row, moves the focus to its neighbour and can undo', async () => {
    const { wrapper, model } = mountTable()

    await wrapper.find('[aria-label="Supprimer la ligne 1"]').trigger('click')
    await nextTick()

    expect(model.value.map((row) => row.event)).toEqual(['Entretien'])
    expect(document.activeElement).toBe(field(wrapper, 'Date, ligne 1').element)
    expect(wrapper.find('.pr-editable-table__removed').text()).toContain('Ligne 1 supprimée.')

    await wrapper.find('.pr-editable-table__undo').trigger('click')
    await nextTick()

    expect(model.value.map((row) => row.event)).toEqual(['Premier incident', 'Entretien'])
    expect(document.activeElement).toBe(field(wrapper, 'Date, ligne 1').element)
    expect(wrapper.find('.pr-editable-table__removed').exists()).toBe(false)
  })

  it('moves the focus to the add button once the last row is gone', async () => {
    const { wrapper, model } = mountTable()
    model.value = [rows()[0]!]
    await nextTick()

    await wrapper.find('[aria-label="Supprimer la ligne 1"]').trigger('click')
    await nextTick()

    expect(model.value).toEqual([])
    expect(wrapper.find('.pr-editable-table__empty').text()).toBe('Aucune ligne.')
    expect(document.activeElement).toBe(wrapper.find('.pr-editable-table__add').element)
  })

  it('starts with minRows rows and keeps them', async () => {
    const { wrapper, model } = mountTable({ minRows: 3 })
    await nextTick()

    expect(model.value).toHaveLength(3)
    expect(model.value[2]).toEqual({ date: '', event: '', actor: '', hours: null })

    await wrapper.find('.pr-editable-table__add').trigger('click')
    await nextTick()
    expect(wrapper.findAll('.pr-editable-table__remove')).toHaveLength(4)
    await wrapper.find('[aria-label="Supprimer la ligne 4"]').trigger('click')
    await nextTick()
    expect(wrapper.findAll('.pr-editable-table__remove')).toHaveLength(0)
  })

  it('says the limit instead of adding past maxRows', async () => {
    const { wrapper, model } = mountTable({ maxRows: 2 })

    const add = wrapper.find('.pr-editable-table__add')
    expect(add.attributes('aria-disabled')).toBe('true')
    expect(document.getElementById(add.attributes('aria-describedby')!)?.textContent).toBe('2 lignes au maximum.')

    await add.trigger('click')
    await nextTick()

    expect(model.value).toHaveLength(2)
  })

  it('posts each cell with a native form as name[row][key]', async () => {
    const wrapper = mount(PrEditableTable, {
      props: { columns, defaultValue: rows(), name: 'timeline', caption: 'Chronologie' },
      attachTo: document.createElement('form'),
    })
    wrappers.push(wrapper)

    await wrapper.find('[aria-label="Supprimer la ligne 1"]').trigger('click')
    await wrapper.find('.pr-editable-table__add').trigger('click')
    await wrapper.find('[aria-label="Événement, ligne 2"]').setValue('Conseil de discipline')

    const form = wrapper.element.closest('form')!
    const posted = [...new FormData(form).entries()]
    expect(posted).toEqual([
      ['timeline[0][date]', '2026-10-02'],
      ['timeline[0][event]', 'Entretien'],
      ['timeline[0][actor]', 'family'],
      ['timeline[0][hours]', '2'],
      ['timeline[1][date]', ''],
      ['timeline[1][event]', 'Conseil de discipline'],
      ['timeline[1][actor]', ''],
      ['timeline[1][hours]', ''],
    ])
  })

  it("shows Laravel's errors on their cells, and keeps them on their row after a removal", async () => {
    const wrapper = mount(PrEditableTable, {
      props: {
        columns,
        defaultValue: rows(),
        name: 'timeline',
        caption: 'Chronologie',
        errors: {
          'timeline.1.date': ['La date doit suivre la précédente.'],
          timeline: 'Ajoutez au moins trois événements.',
        },
      },
      attachTo: document.body,
    })
    wrappers.push(wrapper)

    const date = field(wrapper, 'Date, ligne 2')
    expect(date.attributes('aria-invalid')).toBe('true')
    expect(document.getElementById(date.attributes('aria-describedby')!)?.textContent).toBe('La date doit suivre la précédente.')
    expect(field(wrapper, 'Date, ligne 1').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.text()).toContain('Ajoutez au moins trois événements.')

    await wrapper.find('[aria-label="Supprimer la ligne 1"]').trigger('click')

    // The row in error is now the first one: its error goes with it.
    expect(field(wrapper, 'Date, ligne 1').attributes('aria-invalid')).toBe('true')
  })

  it('accepts errors by index without a name', () => {
    const wrapper = mount(PrEditableTable, {
      props: { columns, defaultValue: rows(), caption: 'Chronologie', errors: { '0.hours': 'Un nombre est attendu.' } },
      attachTo: document.body,
    })
    wrappers.push(wrapper)

    expect(field(wrapper, 'Heures, ligne 1').attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('Un nombre est attendu.')
  })

  it('shows the values as text when readonly', () => {
    const wrapper = mount(PrEditableTable, {
      props: { columns, defaultValue: [{ date: '2026-09-14', event: '', actor: 'cpe', hours: 1.5 }], readonly: true, caption: 'Chronologie' },
      attachTo: document.body,
    })
    wrappers.push(wrapper)

    expect(wrapper.findAll('input, textarea, select, button')).toHaveLength(0)
    const values = wrapper.findAll('.pr-editable-table__value').map((value) => value.text())
    expect(values).toEqual(['14 septembre 2026', 'Non renseigné', 'CPE', '1,5'])
    expect(wrapper.findAll('thead th')).toHaveLength(5)
  })

  it('warns without a caption', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    wrappers.push(mount(PrEditableTable, { props: { columns } }))

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('PrEditableTable'))
    warn.mockRestore()
  })
})
