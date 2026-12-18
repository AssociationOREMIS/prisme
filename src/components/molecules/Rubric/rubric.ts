/**
 * The arithmetic of a grading rubric (`PrRubric`), kept apart from the component so an app can
 * compute the same total on its own data and so each rule is tested on its own.
 */

/** One line of the rubric: what the examiner grades. */
export interface PrRubricCriterion {
  /** Stable key: the key of `v-model` and of the native form fields (`grading[id]`). */
  id: string
  label: string
  description?: string
  /** Points the criterion is worth when fully acquired. */
  points: number
  /** Not acquired, it fails the whole grading whatever the total. */
  eliminatory?: boolean
  /** Criteria sharing a `group` are shown together under its name, in the order of their first one. */
  group?: string
  /** What each level means for this criterion, by level `value` (the cells of the grid). */
  descriptors?: Record<string, string>
  /** How this criterion is graded, instead of the rubric's `scoring`. */
  scoring?: PrRubricScoring
}

/**
 * How a criterion is graded:
 * - `levels`: a level (« Acquis »), worth its share of the points;
 * - `points`: a number of points typed by the examiner, from 0 to the criterion's points;
 * - `both`: a level, whose points the examiner may then adjust by hand.
 */
export type PrRubricScoring = 'levels' | 'points' | 'both'

/** Points typed by hand, by criterion `id`. `null` or left out: none (the level's points apply). */
export type PrRubricPoints = Record<string, number | null | undefined>

/** One column of the rubric: a level of mastery, worth a share of each criterion's points. */
export interface PrRubricLevel {
  value: string
  label: string
  /** Share of the criterion's points, from 0 to 1 (0.5: half the points). Ignored with `points`. */
  factor?: number
  /** Fixed points instead of a share, capped at the criterion's points. */
  points?: number
  /** What the level means in general, shown under its name in the header of the grid. */
  description?: string
  /**
   * Whether this level, chosen on an eliminatory criterion, eliminates. By default, a level that
   * gives no point does (« Non acquis »).
   */
  eliminates?: boolean
}

/** The level chosen for each criterion, by criterion `id`. A criterion left out is not graded yet. */
export type PrRubricValue = Record<string, string>

/** Unit of `passThreshold`: a percentage of the maximum, or a number of points. */
export type PrRubricThresholdUnit = 'percent' | 'points'

/**
 * - `incomplete`: some criteria are not graded yet (and none eliminates);
 * - `eliminated`: an eliminatory criterion is not acquired, whatever the rest;
 * - `passed` / `failed`: every criterion is graded, compared with `passThreshold`;
 * - `graded`: every criterion is graded and there is no threshold to compare with.
 */
export type PrRubricStatus = 'incomplete' | 'eliminated' | 'failed' | 'passed' | 'graded'

export interface PrRubricCriterionResult {
  id: string
  /** The chosen level, `undefined` while not graded or graded in points only. */
  level?: string
  /** Points obtained, `null` while not graded. */
  points: number | null
  /** The points were typed by hand (alone, or adjusting the level's points). */
  manual: boolean
  maxPoints: number
  /** An eliminatory criterion graded at an eliminating level. */
  eliminated: boolean
}

export interface PrRubricResult {
  /** Points obtained on the graded criteria, rounded to the hundredth. */
  points: number
  maxPoints: number
  /** `points` out of `maxPoints`, from 0 to 100, not rounded (format it for display). */
  percent: number
  /** Number of graded criteria, out of `total`. */
  graded: number
  total: number
  incomplete: boolean
  eliminated: boolean
  /** Ids of the eliminatory criteria that eliminate, in the rubric's order. */
  eliminatedBy: string[]
  /** `null` while incomplete, eliminated (then `false`) aside, or without a threshold. */
  passed: boolean | null
  status: PrRubricStatus
  criteria: PrRubricCriterionResult[]
}

/** Avoids 0.1 + 0.2 = 0.30000000000000004 in a total of half points. */
export function roundPoints(value: number): number {
  // toPrecision first: 1.005 * 100 is 100.49999999999999 in floating point, rounded down otherwise.
  return Math.round(Number((value * 100).toPrecision(12))) / 100
}

/** Points a level gives on a criterion: its fixed points (capped), or its share of the criterion. */
export function levelPoints(level: PrRubricLevel, criterion: PrRubricCriterion): number {
  const raw = level.points ?? (level.factor ?? 0) * criterion.points
  return roundPoints(Math.min(Math.max(raw, 0), criterion.points))
}

/** Whether `level`, chosen on an eliminatory criterion, eliminates. */
export function levelEliminates(level: PrRubricLevel): boolean {
  // Decided on the level itself: on a criterion worth 0 points every level gives 0, and
  // "acquired" must not eliminate.
  return level.eliminates ?? (level.points ?? level.factor ?? 0) <= 0
}

export interface PrRubricComputeOptions {
  passThreshold?: number
  thresholdUnit?: PrRubricThresholdUnit
  /** The rubric's way of grading, for the criteria without their own `scoring`. `levels` by default. */
  scoring?: PrRubricScoring
  /** Points typed by hand, used by the criteria graded in `points` or `both`. */
  points?: PrRubricPoints
}

/** Points typed by hand, kept within 0 and the criterion's points and rounded; `null` if none or not a number. */
export function manualPoints(value: number | null | undefined, criterion: PrRubricCriterion): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return roundPoints(Math.min(Math.max(value, 0), Math.max(criterion.points, 0)))
}

/** The total, the percentage and the verdict of a rubric for the chosen levels. */
export function computeRubric(
  criteria: PrRubricCriterion[],
  levels: PrRubricLevel[],
  value: PrRubricValue,
  { passThreshold, thresholdUnit = 'percent', scoring = 'levels', points: typed = {} }: PrRubricComputeOptions = {},
): PrRubricResult {
  const levelByValue = new Map(levels.map(level => [level.value, level]))

  const results = criteria.map((criterion): PrRubricCriterionResult => {
    const maxPoints = roundPoints(Math.max(criterion.points, 0))
    const mode = criterion.scoring ?? scoring
    const level = mode === 'points' ? undefined : levelByValue.get(value[criterion.id] ?? '')
    const manual = mode === 'levels' ? null : manualPoints(typed[criterion.id], criterion)
    if (!level && manual === null) return { id: criterion.id, points: null, maxPoints, manual: false, eliminated: false }
    return {
      id: criterion.id,
      level: level?.value,
      points: manual ?? levelPoints(level!, criterion),
      maxPoints,
      manual: manual !== null,
      // The level decides when there is one; points alone eliminate at 0.
      eliminated: Boolean(criterion.eliminatory) && (level ? levelEliminates(level) : manual! <= 0),
    }
  })

  const points = roundPoints(results.reduce((sum, result) => sum + (result.points ?? 0), 0))
  const maxPoints = roundPoints(results.reduce((sum, result) => sum + result.maxPoints, 0))
  const percent = maxPoints > 0 ? (points / maxPoints) * 100 : 0
  const graded = results.filter(result => result.points !== null).length
  const incomplete = graded < results.length
  const eliminatedBy = results.filter(result => result.eliminated).map(result => result.id)
  const eliminated = eliminatedBy.length > 0

  const hasThreshold = typeof passThreshold === 'number' && Number.isFinite(passThreshold)
  // Compared on rounded values: 59.995 % shown as « 60 % » must not fail a 60 % threshold.
  const reached = hasThreshold && (thresholdUnit === 'points'
    ? points >= roundPoints(passThreshold)
    : roundPoints(percent) >= roundPoints(passThreshold))

  let status: PrRubricStatus
  if (eliminated) status = 'eliminated'
  else if (incomplete) status = 'incomplete'
  else if (!hasThreshold) status = 'graded'
  else status = reached ? 'passed' : 'failed'

  const passed = status === 'eliminated' || status === 'failed' ? false : status === 'passed' ? true : null

  return { points, maxPoints, percent, graded, total: results.length, incomplete, eliminated, eliminatedBy, passed, status, criteria: results }
}
