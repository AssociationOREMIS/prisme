// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Prisme from '../../../plugin'
import { prMessagesEn } from '../../../i18n/en'
import { PrRubric, type PrRubricResult } from '.'

const criteria = [
  { id: 'listen', label: 'Écoute active', points: 3, description: 'Reformule et laisse parler.', group: 'Accueil' },
  { id: 'safety', label: 'Mise en sécurité', points: 4, eliminatory: true, group: 'Accueil', descriptors: { acquired: 'Repère le danger et agit.' } },
  { id: 'orient', label: 'Orientation', points: 3 },
]

// Intl writes « 55 % » with a narrow no-break space.
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

function radio(wrapper: ReturnType<typeof mount>, criterion: string, level: string) {
  return wrapper.find(`input[type="radio"][name="grading[${criterion}]"][value="${level}"]`)
}

describe('PrRubric', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('makes each criterion a named radio group, its levels named by level, points and suggestion', () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', label: 'Grille', suggested: { listen: 'partial' } } })

    expect(wrapper.attributes('role')).toBe('group')
    const groups = wrapper.findAll('[role="radiogroup"]')
    expect(groups).toHaveLength(3)

    const name = (ids: string) => ids.split(' ').map(id => wrapper.find(`[id="${id}"]`).text()).join(' ')
    expect(name(groups[1].attributes('aria-labelledby')!)).toBe('Mise en sécurité Éliminatoire')
    expect(name(groups[0].attributes('aria-describedby')!)).toBe('3 points Reformule et laisse parler.')

    const partial = radio(wrapper, 'listen', 'partial')
    expect(name(partial.attributes('aria-labelledby')!)).toBe('Partiel 1,5 point Suggéré')
    // Suggested, never chosen for the examiner.
    expect((partial.element as HTMLInputElement).checked).toBe(false)
    expect(name(radio(wrapper, 'safety', 'acquired').attributes('aria-describedby')!)).toBe('Repère le danger et agit.')

    // Criteria of a group together, under its name.
    const section = wrapper.find('.pr-rubric__section[role="group"]')
    expect(plain(wrapper.find(`[id="${section.attributes('aria-labelledby')}"]`).text())).toBe('Accueil')
    expect(section.findAll('[role="radiogroup"]')).toHaveLength(2)
  })

  it('totals the chosen levels with French rounding and emits the value and the result', async () => {
    const wrapper = mount(PrRubric, {
      props: { criteria, modelValue: {}, 'onUpdate:modelValue': (value: Record<string, string>) => wrapper.setProps({ modelValue: value }), name: 'grading', passThreshold: 60 },
    })

    await radio(wrapper, 'listen', 'partial').setValue(true)
    await radio(wrapper, 'safety', 'acquired').setValue(true)

    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([{ listen: 'partial', safety: 'acquired' }])
    const result = wrapper.emitted('change')!.at(-1)![0] as PrRubricResult
    expect(result.points).toBe(5.5)
    expect(result.status).toBe('incomplete')
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('5,5 / 10 points')
    expect(plain(wrapper.find('.pr-rubric__percent').text())).toBe('(55 %)')
    expect(plain(wrapper.find('.pr-rubric__status').text())).toBe('Notation incomplète')
    expect(plain(wrapper.find('.pr-rubric__status-detail').text())).toBe('1 critère à noter')

    await radio(wrapper, 'orient', 'acquired').setValue(true)
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('8,5 / 10 points')
    expect(wrapper.find('.pr-rubric__status').attributes('data-status')).toBe('passed')
    expect(plain(wrapper.find('.pr-rubric__status').text())).toBe('Réussi')
    expect(plain(wrapper.find('.pr-rubric__threshold').text())).toBe('Seuil de réussite : 60 %')
  })

  it('announces the total politely, and the verdict only when it changes', async () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', defaultValue: { listen: 'acquired', safety: 'acquired' } } })
    const status = wrapper.find('[role="status"]')
    expect(plain(status.text())).toBe('')

    await radio(wrapper, 'orient', 'partial').setValue(true)
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(plain(status.text())).toBe('Total : 8,5 / 10 points, 85 %. Notation complète.')

    await radio(wrapper, 'orient', 'acquired').setValue(true)
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(plain(status.text())).toBe('Total : 10 / 10 points, 100 %.')
  })

  it('signals a not acquired eliminatory criterion beside it and in the verdict', async () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', passThreshold: 10 } })

    await radio(wrapper, 'safety', 'not_acquired').setValue(true)

    const row = wrapper.findAll('.pr-rubric__row')[1]
    expect(row.classes()).toContain('pr-rubric__row--eliminated')
    expect(plain(row.find('.pr-rubric__eliminated').text())).toBe('Critère éliminatoire non acquis')
    expect(row.find('[role="radiogroup"]').attributes('aria-describedby')).toContain(row.find('.pr-rubric__eliminated').attributes('id'))
    expect(plain(wrapper.find('.pr-rubric__status').text())).toBe('Éliminé')
    expect(plain(wrapper.find('.pr-rubric__status-detail').text())).toBe('Critère éliminatoire non acquis : Mise en sécurité')
    expect((wrapper.emitted('change')!.at(-1)![0] as PrRubricResult).passed).toBe(false)
  })

  it('posts the levels, the points and the comments in a native form', async () => {
    const wrapper = mount(PrRubric, {
      attachTo: document.body,
      props: { criteria, name: 'grading', pointsName: 'grading_points', commentsName: 'grading_comments', defaultValue: { listen: 'partial' }, defaultComments: { listen: 'Bien' } },
    })
    const form = document.createElement('form')
    form.appendChild(wrapper.element)

    await radio(wrapper, 'safety', 'acquired').setValue(true)
    await wrapper.find('textarea[name="grading_comments[safety]"]').setValue('Réagit vite')

    const data = Object.fromEntries(new FormData(form).entries())
    expect(data).toEqual({
      'grading[listen]': 'partial',
      'grading[safety]': 'acquired',
      'grading_points[listen]': '1.5',
      'grading_points[safety]': '4',
      'grading_comments[listen]': 'Bien',
      'grading_comments[safety]': 'Réagit vite',
      'grading_comments[orient]': '',
    })
    // The comment field names its criterion, after its visible label.
    expect(wrapper.find('textarea[name="grading_comments[safety]"]').attributes('aria-label')).toBe('Commentaire : Mise en sécurité')
    wrapper.unmount()
  })

  it('makes every criterion required for the browser with `required`', () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', required: true } })

    expect(wrapper.findAll('input[type="radio"]').every(input => input.attributes('required') !== undefined)).toBe(true)
  })

  it('shows the result without fields in readonly', () => {
    const wrapper = mount(PrRubric, {
      props: { criteria, readonly: true, defaultValue: { listen: 'acquired', safety: 'acquired' }, defaultComments: { safety: 'Très bien' } },
    })

    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    const results = wrapper.findAll('.pr-rubric__result')
    expect(results[0].text()).toBe('Niveau obtenu : Acquis')
    expect(results[1].text()).toContain('Repère le danger et agit.')
    expect(results[2].text()).toBe('Non noté')
    expect(plain(wrapper.find('.pr-rubric__comment').text())).toContain('Très bien')
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('7 / 10 points')
  })

  it('takes its own levels, comments through a slot, and a summary slot', async () => {
    const wrapper = mount(PrRubric, {
      props: {
        criteria: [{ id: 'a', label: 'A', points: 2 }],
        levels: [{ value: 'no', label: 'Non', factor: 0 }, { value: 'yes', label: 'Oui', points: 2 }],
        defaultValue: { a: 'yes' },
      },
      slots: {
        comment: ({ criterion }: { criterion: { id: string } }) => h('span', { class: 'custom-comment' }, criterion.id),
        summary: ({ points, percent }: { points: string, percent: string }) => h('p', { class: 'custom-summary' }, `${points} - ${percent}`),
      },
    })

    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(2)
    expect(plain(wrapper.find('.custom-comment').text())).toBe('a')
    expect(plain(wrapper.find('.custom-summary').text())).toBe('2 - 100 %')
  })

  it('shows server errors under their criterion', () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', errors: { orient: ['Choisissez un niveau.'] } } })
    const group = wrapper.findAll('[role="radiogroup"]')[2]

    expect(group.attributes('aria-invalid')).toBe('true')
    expect(plain(wrapper.find(`[id="${group.attributes('aria-describedby')!.split(' ')[0]}"]`).text())).toBe('Choisissez un niveau.')
  })

  it('reads the error of a criterion from Laravel\'s error bag', () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', errors: { 'grading.listen': ['Le niveau est invalide.'] } } })

    expect(wrapper.find('.pr-field-message--error').text()).toBe('Le niveau est invalide.')
    expect(wrapper.findAll('[role="radiogroup"]')[0].attributes('aria-invalid')).toBe('true')
  })

  it('ties the error of a criterion graded in points to its field, once', () => {
    const wrapper = mount(PrRubric, { props: { criteria, scoring: 'points', errors: { listen: ['Donnez une note.'] } } })
    const field = wrapper.find('input[type="number"]')

    expect(field.attributes('aria-invalid')).toBe('true')
    const described = field.attributes('aria-describedby')!.split(' ').map(id => wrapper.find(`[id="${id}"]`).text())
    expect(described).toEqual(['Donnez une note.'])
    expect(wrapper.findAll('.pr-field-message--error')).toHaveLength(1)
    // Nothing else to show under the criterion: no empty block.
    expect(wrapper.find('.pr-rubric__extra').exists()).toBe(false)
  })

  it('keeps the error under a criterion graded by a level, or shown in readonly', () => {
    const errors = { listen: 'Donnez une note.' }
    const both = mount(PrRubric, { props: { criteria, scoring: 'both', errors } })
    const readonly = mount(PrRubric, { props: { criteria, scoring: 'points', readonly: true, errors } })

    expect(both.findAll('.pr-rubric__extra .pr-field-message--error')).toHaveLength(1)
    expect(readonly.findAll('.pr-rubric__extra .pr-field-message--error')).toHaveLength(1)
  })

  it('writes the texts given to app.use(Prisme, { messages })', () => {
    const wrapper = mount(PrRubric, {
      props: { criteria, defaultValue: { listen: 'partial' } },
      global: { plugins: [[Prisme, { messages: prMessagesEn }]] },
    })

    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('1.5 / 10 points')
    expect(plain(wrapper.find('.pr-rubric__status-detail').text())).toBe('2 criteria left to grade')
    expect(plain(wrapper.text())).toContain('Not acquired')
  })

  it('grades in points typed by hand, and posts them', async () => {
    const wrapper = mount(PrRubric, { props: { criteria, name: 'grading', pointsName: 'points', scoring: 'points' } })
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(0)
    const fields = wrapper.findAll('.pr-rubric__manual input')
    expect(fields).toHaveLength(3)
    expect(fields[0].attributes('aria-label')).toBe('Écoute active : points (sur 3)')

    await fields[0].setValue('2.5')
    await fields[0].trigger('change')
    await fields[1].setValue('4')
    await fields[1].trigger('change')
    await fields[2].setValue('1')
    await fields[2].trigger('change')

    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('7,5 / 10 points')
    expect(wrapper.find('input[type="hidden"][name="points[listen]"]').attributes('value')).toBe('2.5')
    const last = wrapper.emitted('update:points')!.at(-1)![0]
    expect(last).toEqual({ listen: 2.5, safety: 4, orient: 1 })
  })

  it('in both, adjusts the points of a level, and a new level drops the adjustment', async () => {
    const wrapper = mount(PrRubric, { props: { criteria: [criteria[2]], name: 'grading', scoring: 'both' } })
    await radio(wrapper, 'orient', 'partial').setValue(true)
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('1,5 / 3 points')

    const adjust = wrapper.find('.pr-rubric__adjust input')
    expect(adjust.attributes('placeholder')).toBe('1,5')
    await adjust.setValue('2')
    await adjust.trigger('change')
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('2 / 3 points')
    expect(wrapper.text()).toContain('Points ajustés par l’examinateur.')

    await radio(wrapper, 'orient', 'acquired').setValue(true)
    expect(plain(wrapper.find('.pr-rubric__total').text())).toBe('3 / 3 points')
  })

  it('shows the points obtained in readonly for a criterion graded in points', () => {
    const wrapper = mount(PrRubric, { props: { criteria: [criteria[0]], readonly: true, scoring: 'points', points: { listen: 2 } } })
    expect(plain(wrapper.find('.pr-rubric__result').text())).toBe('2 / 3 points')
  })
})
