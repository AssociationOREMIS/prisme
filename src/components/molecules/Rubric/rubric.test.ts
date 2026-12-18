import { describe, expect, it } from 'vitest'
import { computeRubric, levelEliminates, levelPoints, manualPoints, roundPoints, type PrRubricCriterion, type PrRubricLevel } from './rubric'

const levels: PrRubricLevel[] = [
  { value: 'not_acquired', label: 'Non acquis', factor: 0 },
  { value: 'partial', label: 'Partiel', factor: 0.5 },
  { value: 'acquired', label: 'Acquis', factor: 1 },
]

const criteria: PrRubricCriterion[] = [
  { id: 'listen', label: 'Écoute active', points: 3 },
  { id: 'safety', label: 'Mise en sécurité', points: 4, eliminatory: true },
  { id: 'orient', label: 'Orientation', points: 3 },
]

describe('levelEliminates', () => {
  it('decides on the level, so acquired never eliminates on a criterion worth 0 points', () => {
    const pure: PrRubricCriterion = { id: 'privacy', label: 'Confidentialite', points: 0, eliminatory: true }
    expect(computeRubric([pure], levels, { privacy: 'acquired' }).eliminated).toBe(false)
    expect(computeRubric([pure], levels, { privacy: 'not_acquired' }).eliminated).toBe(true)
    expect(levelEliminates({ value: 'x', label: 'X', points: 0 })).toBe(true)
    expect(levelEliminates({ value: 'x', label: 'X', factor: 0.5, eliminates: true })).toBe(true)
  })
})

describe('manual points', () => {
  it('grades a criterion in points only, kept within 0 and its points', () => {
    const result = computeRubric(criteria, levels, {}, { scoring: 'points', points: { listen: 2.5, safety: 9, orient: -1 } })
    expect(result.criteria.map(item => item.points)).toEqual([2.5, 4, 0])
    expect(result.criteria.every(item => item.manual && item.level === undefined)).toBe(true)
    expect(result.points).toBe(6.5)
    expect(result.incomplete).toBe(false)
  })

  it('ignores the levels of a criterion graded in points, and the points of one graded in levels', () => {
    const mixed: PrRubricCriterion[] = [{ ...criteria[0], scoring: 'points' }, criteria[2]]
    const result = computeRubric(mixed, levels, { listen: 'acquired', orient: 'partial' }, { points: { listen: 1, orient: 3 } })
    expect(result.criteria.map(item => item.points)).toEqual([1, 1.5])
  })

  it('in both, the level gives its points until the examiner adjusts them', () => {
    expect(computeRubric([criteria[0]], levels, { listen: 'partial' }, { scoring: 'both' }).points).toBe(1.5)
    const adjusted = computeRubric([criteria[0]], levels, { listen: 'partial' }, { scoring: 'both', points: { listen: 2 } })
    expect(adjusted.points).toBe(2)
    expect(adjusted.criteria[0]).toMatchObject({ level: 'partial', manual: true })
  })

  it('in both, the level still decides the elimination', () => {
    const result = computeRubric([criteria[1]], levels, { safety: 'not_acquired' }, { scoring: 'both', points: { safety: 1 } })
    expect(result.eliminated).toBe(true)
  })

  it('in points, an eliminatory criterion at 0 eliminates, an empty field is not graded', () => {
    expect(computeRubric([criteria[1]], levels, {}, { scoring: 'points', points: { safety: 0 } }).eliminated).toBe(true)
    expect(computeRubric([criteria[1]], levels, {}, { scoring: 'points', points: { safety: 0.5 } }).eliminated).toBe(false)
    expect(computeRubric([criteria[1]], levels, {}, { scoring: 'points', points: { safety: null } }).incomplete).toBe(true)
    expect(manualPoints(Number.NaN, criteria[1])).toBeNull()
  })
})

describe('roundPoints', () => {
  it('rounds to the hundredth without floating noise', () => {
    expect(roundPoints(0.1 + 0.2)).toBe(0.3)
    expect(roundPoints(1.005)).toBe(1.01)
    expect(roundPoints(2 / 3)).toBe(0.67)
  })
})

describe('levelPoints', () => {
  it('gives a share of the criterion, or fixed points capped at the criterion', () => {
    expect(levelPoints(levels[1], criteria[0])).toBe(1.5)
    expect(levelPoints({ value: 'x', label: 'X', points: 2 }, criteria[0])).toBe(2)
    expect(levelPoints({ value: 'x', label: 'X', points: 10 }, criteria[0])).toBe(3)
    expect(levelPoints({ value: 'x', label: 'X', factor: -1 }, criteria[0])).toBe(0)
    expect(levelPoints({ value: 'x', label: 'X', factor: 1 / 3 }, criteria[0])).toBe(1)
  })
})

describe('levelEliminates', () => {
  it('eliminates at a level giving no point, unless the level says otherwise', () => {
    expect(levelEliminates(levels[0])).toBe(true)
    expect(levelEliminates(levels[1])).toBe(false)
    expect(levelEliminates({ ...levels[1], eliminates: true })).toBe(true)
    expect(levelEliminates({ ...levels[0], eliminates: false })).toBe(false)
  })
})

describe('computeRubric', () => {
  it('adds the points of the graded criteria and gives the percentage', () => {
    const result = computeRubric(criteria, levels, { listen: 'partial', safety: 'acquired', orient: 'partial' })

    expect(result.points).toBe(7)
    expect(result.maxPoints).toBe(10)
    expect(result.percent).toBe(70)
    expect(result.status).toBe('graded')
    expect(result.passed).toBeNull()
    expect(result.criteria.map(item => item.points)).toEqual([1.5, 4, 1.5])
  })

  it('is incomplete while a criterion is not graded, and counts what is left', () => {
    const result = computeRubric(criteria, levels, { listen: 'acquired' }, { passThreshold: 10 })

    expect(result.status).toBe('incomplete')
    expect(result.incomplete).toBe(true)
    expect(result.graded).toBe(1)
    expect(result.total).toBe(3)
    expect(result.points).toBe(3)
    expect(result.passed).toBeNull()
    expect(result.criteria[1]).toEqual({ id: 'safety', points: null, maxPoints: 4, manual: false, eliminated: false })
  })

  it('ignores an unknown level as not graded', () => {
    expect(computeRubric(criteria, levels, { listen: 'excellent' }).graded).toBe(0)
  })

  it('eliminates on a not acquired eliminatory criterion, whatever the total or the rest', () => {
    const result = computeRubric(criteria, levels, { listen: 'acquired', safety: 'not_acquired' }, { passThreshold: 10 })

    expect(result.status).toBe('eliminated')
    expect(result.eliminated).toBe(true)
    expect(result.eliminatedBy).toEqual(['safety'])
    expect(result.passed).toBe(false)
    expect(result.incomplete).toBe(true)
  })

  it('does not eliminate on a not acquired criterion that is not eliminatory', () => {
    const result = computeRubric(criteria, levels, { listen: 'not_acquired', safety: 'acquired', orient: 'acquired' }, { passThreshold: 60 })

    expect(result.eliminated).toBe(false)
    expect(result.status).toBe('passed')
  })

  it('compares with a threshold in percent, on the rounded percentage', () => {
    const halves: PrRubricCriterion[] = [{ id: 'a', label: 'A', points: 3 }, { id: 'b', label: 'B', points: 3 }, { id: 'c', label: 'C', points: 3 }]
    const value = { a: 'acquired', b: 'acquired', c: 'not_acquired' }

    // 6 / 9 = 66.666... %
    expect(computeRubric(halves, levels, value, { passThreshold: 66.67 }).status).toBe('passed')
    expect(computeRubric(halves, levels, value, { passThreshold: 66.68 }).status).toBe('failed')
    expect(computeRubric(halves, levels, value, { passThreshold: 66.68 }).passed).toBe(false)
  })

  it('compares with a threshold in points', () => {
    const value = { listen: 'partial', safety: 'acquired', orient: 'partial' }

    expect(computeRubric(criteria, levels, value, { passThreshold: 7, thresholdUnit: 'points' }).status).toBe('passed')
    expect(computeRubric(criteria, levels, value, { passThreshold: 7.5, thresholdUnit: 'points' }).status).toBe('failed')
  })

  it('keeps half points exact in long totals', () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ id: `c${index}`, label: `C${index}`, points: 0.3 }))
    const value = Object.fromEntries(many.map(item => [item.id, 'acquired']))

    expect(computeRubric(many, levels, value).points).toBe(3)
  })

  it('gives 0 % for an empty rubric', () => {
    const result = computeRubric([], levels, {})

    expect(result.percent).toBe(0)
    expect(result.status).toBe('graded')
  })
})
