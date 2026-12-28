// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { prMessagesFr } from '../../../i18n/messages'
import { PrDataTable } from '.'
import PrDataTableColumnHeader from './PrDataTableColumnHeader.vue'
import PrDataTablePagination from './PrDataTablePagination.vue'

const columns = [{ key: 'name', label: 'Nom' }]
const rows = [{ id: 1, name: 'Camille MARTIN' }, { id: 2, name: 'Alex DURAND' }]

describe('PrDataTable empty states', () => {
  it('says the table is empty when it has no row', () => {
    const wrapper = mount(PrDataTable, { props: { columns, rows: [], emptyText: 'Aucun bénévole', noResultsMessage: 'Aucun bénévole ne correspond' } })

    expect(wrapper.find('tbody').text()).toBe('Aucun bénévole')
  })

  it('says the search matches nothing when a filter finds no row', async () => {
    const wrapper = mount(PrDataTable, { props: { columns, rows, filterKey: 'name', emptyText: 'Aucun bénévole', noResultsMessage: 'Aucun bénévole ne correspond' } })

    await wrapper.find('.pr-data-table__toolbar input').setValue('zzz')

    expect(wrapper.find('tbody').text()).toBe('Aucun bénévole ne correspond')
  })
})

describe('PrDataTable props', () => {
  it('hides the pagination with hide-pagination', () => {
    const wrapper = mount(PrDataTable, { props: { columns, rows, hidePagination: true } })

    expect(wrapper.find('.pr-data-table__pagination').exists()).toBe(false)
  })

})

describe('PrDataTable filter label', () => {
  it('names the search field by its placeholder only without filter-label', () => {
    const wrapper = mount(PrDataTable, { props: { columns, rows, filterKey: 'name', filterPlaceholder: 'Rechercher un bénévole' } })
    const input = wrapper.find('.pr-data-table__toolbar input')

    expect(input.attributes('aria-label')).toBe('Rechercher un bénévole')
    expect(wrapper.find('.pr-data-table__toolbar label').exists()).toBe(false)
  })

  it('shows a visible label tied to the field with filter-label', () => {
    const wrapper = mount(PrDataTable, { props: { columns, rows, filterKey: 'name', filterLabel: 'Rechercher', filterPlaceholder: 'Nom ou prénom' } })
    const input = wrapper.find('.pr-data-table__toolbar input')
    const label = wrapper.find('.pr-data-table__toolbar label')

    expect(label.text()).toBe('Rechercher')
    expect(label.attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-label')).toBeUndefined()
    expect(input.attributes('placeholder')).toBe('Nom ou prénom')
  })
})

describe('PrDataTable server side', () => {
  afterEach(() => vi.useRealTimers())

  /** A table on page 3 of 10, and the events it sends, in order. */
  function mountServerTable(page = 3) {
    const events: string[] = []
    const log = (name: string) => (value: unknown) => events.push(`${name} ${JSON.stringify(value)}`)
    const wrapper = mount(PrDataTable, {
      props: {
        'ariaLabel': 'Bénévoles',
        'columns': [{ key: 'name', label: 'Nom', sortable: true }],
        rows,
        'serverSide': true,
        page,
        'pageSize': 10,
        'totalRows': 100,
        'onUpdate:page': log('page'),
        'onUpdate:pageSize': log('pageSize'),
        'onUpdate:sort': log('sort'),
        'onUpdate:filter': log('filter'),
      },
    })
    return { wrapper, events }
  }

  async function type(wrapper: ReturnType<typeof mountServerTable>['wrapper'], text: string) {
    for (let length = 1; length <= text.length; length++) {
      await wrapper.find('.pr-data-table__toolbar input').setValue(text.slice(0, length))
    }
  }

  it('sends nothing while typing, then the first page with the filter', async () => {
    vi.useFakeTimers()
    const { wrapper, events } = mountServerTable()

    await type(wrapper, 'alex')
    expect(events).toEqual([])
    vi.advanceTimersByTime(300)

    expect(events).toEqual(['page 1', 'filter "alex"'])
  })

  it('sends only the filter from the first page', async () => {
    vi.useFakeTimers()
    const { wrapper, events } = mountServerTable(1)

    await type(wrapper, 'alex')
    vi.advanceTimersByTime(300)

    expect(events).toEqual(['filter "alex"'])
  })

  it('stays on the page of the link when the server gives another page size', async () => {
    const { wrapper, events } = mountServerTable()

    await wrapper.setProps({ pageSize: 15 })

    expect(events).toEqual([])
    expect(wrapper.text()).toContain('Page 3 sur 7')
  })

  it('stays on the page the app gives together with another sort or filter', async () => {
    vi.useFakeTimers()
    const { wrapper, events } = mountServerTable(1)

    await wrapper.setProps({ page: 3, sort: { key: 'name', direction: 'desc' } })
    expect(wrapper.text()).toContain('Page 3 sur 10')

    await wrapper.setProps({ page: 4, filter: 'dem' })
    vi.advanceTimersByTime(300)

    expect(events).toEqual([])
    expect(wrapper.text()).toContain('Page 4 sur 10')
  })

  it('sends the filter cleared or typed again when the app only listens', async () => {
    vi.useFakeTimers()
    const { wrapper, events } = mountServerTable(1)
    await wrapper.setProps({ filter: 'camille' })

    // The `filter` prop never follows: each value is compared to the last one sent.
    for (const text of ['alex', 'camille', '']) {
      await wrapper.find('.pr-data-table__toolbar input').setValue(text)
      vi.advanceTimersByTime(300)
    }

    expect(events).toEqual(['filter "alex"', 'filter "camille"', 'filter ""'])
  })

  it('goes back to the first page, sent first, when the person sorts or changes the page size', async () => {
    const sorted = mountServerTable()
    sorted.wrapper.findComponent(PrDataTableColumnHeader).vm.$emit('sort', { key: 'name', label: 'Nom', sortable: true }, 'desc')
    await sorted.wrapper.vm.$nextTick()
    expect(sorted.events).toEqual(['page 1', 'sort {"key":"name","direction":"desc"}'])

    const resized = mountServerTable()
    resized.wrapper.findComponent(PrDataTablePagination).vm.$emit('update:pageSize', 20)
    await resized.wrapper.vm.$nextTick()
    expect(resized.events).toEqual(['page 1', 'pageSize 20'])
  })
})

describe('PrDataTable sort', () => {
  it('shows the empty cells last in descending order too', async () => {
    const column = { key: 'name', label: 'Nom', sortable: true }
    const wrapper = mount(PrDataTable, { props: { ariaLabel: 'Bénévoles', columns: [column], rows: [{ id: 0, name: null }, { id: 3, name: '' }, ...rows] } })

    wrapper.findComponent(PrDataTableColumnHeader).vm.$emit('sort', column, 'desc')
    await wrapper.vm.$nextTick()

    expect(wrapper.findAll('tbody tr').map(row => row.text())).toEqual(['Camille MARTIN', 'Alex DURAND', '', ''])
  })
})

describe('PrDataTable texts', () => {
  it('names the columns button after what it does, and makes the selected rows agree', () => {
    const wrapper = mount(PrDataTable, { props: { ariaLabel: 'Bénévoles', columns, rows } })

    expect(wrapper.find('.pr-data-table__view-button').text()).toBe('Colonnes')
    expect([0, 1, 3].map(count => prMessagesFr.dataTable.selectedRows(count, 12))).toEqual([
      '0 ligne sélectionnée sur 12',
      '1 ligne sélectionnée sur 12',
      '3 lignes sélectionnées sur 12',
    ])
  })
})
