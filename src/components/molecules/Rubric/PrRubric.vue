<script setup lang="ts">
import { computed, getCurrentInstance, ref, useId, useSlots, watch, type Component } from 'vue'
import { Ban, Check, CircleCheck, CircleDashed, CircleX, Sparkles } from '@lucide/vue'
import { PrBadge, type PrBadgeProps } from '../../atoms/Badge'
import { PrNumberInput } from '../../atoms/NumberInput'
import { PrTextarea } from '../../atoms/Textarea'
import { useFieldValue } from '../../fieldValue'
import type { PrFieldError } from '../../fieldError'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { usePrMessages } from '../../../i18n/context'
import {
  computeRubric,
  levelPoints,
  levelEliminates,
  manualPoints,
  type PrRubricCriterion,
  type PrRubricPoints,
  type PrRubricScoring,
  type PrRubricLevel,
  type PrRubricResult,
  type PrRubricStatus,
  type PrRubricThresholdUnit,
  type PrRubricValue,
} from './rubric'

export interface PrRubricProps {
  /** The lines of the grid: what the examiner grades, and the points each is worth. */
  criteria?: PrRubricCriterion[]
  /** The columns of the grid. By default « Non acquis » (0), « Partiel » (half) and « Acquis » (all the points). */
  levels?: PrRubricLevel[]
  /**
   * How the criteria are graded (a criterion's own `scoring` wins): `levels` (default) by a level,
   * `points` by a number of points typed by hand, `both` by a level whose points can then be adjusted.
   */
  scoring?: PrRubricScoring
  /** Points typed by hand, by criterion `id` (`v-model:points`), for the criteria graded in `points` or `both`. */
  points?: PrRubricPoints
  /** Points typed at first, in a Blade form without `v-model:points` (a draft, `old()` after an error). */
  defaultPoints?: PrRubricPoints
  /** Step of the points typed by hand: 0.5 by default (half points), 1 for whole points. */
  pointsStep?: number
  /** The level chosen for each criterion, by criterion `id`. */
  modelValue?: PrRubricValue
  /** Levels chosen at first, in a Blade form without `v-model` (a draft, `old()` after an error). */
  defaultValue?: PrRubricValue
  /** A level suggested for some criteria (an automatic pre-grading): marked, never chosen for the examiner. */
  suggested?: PrRubricValue
  /** The comment on each criterion, by criterion `id` (`v-model:comments`). */
  comments?: Record<string, string>
  /** Comments at first, in a Blade form without `v-model:comments`. */
  defaultComments?: Record<string, string>
  /** A comment field under each criterion. Implied by `comments-name` and by the `comment` slot. */
  withComments?: boolean
  /** The result shown to the candidate: the level obtained on each criterion, no field. */
  readonly?: boolean
  /** Total needed to pass, in `threshold-unit`: shows « Réussi » or « Non réussi » once complete. */
  passThreshold?: number
  thresholdUnit?: PrRubricThresholdUnit
  /** Native form: each criterion posts its level as `name[criterion id]` (`grading[c1]=acquired`). */
  name?: string
  /** Native form: each graded criterion also posts its points as `points-name[criterion id]` (hidden field). */
  pointsName?: string
  /** Native form: each comment posts as `comments-name[criterion id]`. */
  commentsName?: string
  /** Title of the grid, which names the whole group. */
  label?: string
  /** Server errors by criterion `id`, or Laravel's error bag (`grading.c1`); one message or an array of messages. */
  errors?: Record<string, PrFieldError>
  /** Every criterion must be graded before the native form posts (the browser's own check). */
  required?: boolean
  disabled?: boolean
}

const props = withDefaults(defineProps<PrRubricProps>(), {
  criteria: () => [],
  levels: undefined,
  scoring: 'levels',
  points: undefined,
  defaultPoints: undefined,
  pointsStep: 0.5,
  modelValue: undefined,
  defaultValue: undefined,
  suggested: () => ({}),
  comments: undefined,
  defaultComments: undefined,
  withComments: false,
  readonly: false,
  passThreshold: undefined,
  thresholdUnit: 'percent',
  name: undefined,
  pointsName: undefined,
  commentsName: undefined,
  label: undefined,
  errors: () => ({}),
  required: false,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: PrRubricValue]
  'update:comments': [value: Record<string, string>]
  'update:points': [value: PrRubricPoints]
  /** After each level chosen: the new total and verdict. */
  change: [result: PrRubricResult]
}>()

defineSlots<{
  /** Replaces the total and the verdict under the grid. */
  summary?: (props: { result: PrRubricResult, points: string, maxPoints: string, percent: string }) => unknown
  /** Replaces the comment field of each criterion. */
  comment?: (props: { criterion: PrRubricCriterion, value: string, update: (value: string) => void }) => unknown
}>()

const messages = usePrMessages()
const slots = useSlots()
const uid = useId()

const resolvedLevels = computed<PrRubricLevel[]>(() => props.levels ?? [
  { value: 'not_acquired', label: messages.rubric.notAcquired, factor: 0 },
  { value: 'partial', label: messages.rubric.partial, factor: 0.5 },
  { value: 'acquired', label: messages.rubric.acquired, factor: 1 },
])

// Without a v-model (a Blade form), the grid keeps the chosen levels itself.
const { value: modelState, set: setModel } = useFieldValue<PrRubricValue>(props, () => ({}))
const chosen = computed<PrRubricValue>(() => modelState.value ?? {})

// The same for the comments, under their own v-model name.
const vnodeProps = getCurrentInstance()?.vnode.props ?? {}
const listensComments = 'onUpdate:comments' in vnodeProps
const localComments = ref<Record<string, string>>({ ...(props.comments ?? props.defaultComments ?? {}) })
watch(() => props.comments, (value) => {
  if (value) localComments.value = { ...value }
})
const commentValues = computed(() => (listensComments ? props.comments ?? {} : localComments.value))
// The points typed by hand, under their own v-model name too.
const listensPoints = 'onUpdate:points' in vnodeProps
const localPoints = ref<PrRubricPoints>({ ...(props.points ?? props.defaultPoints ?? {}) })
watch(() => props.points, (value) => {
  if (value) localPoints.value = { ...value }
})
const pointValues = computed<PrRubricPoints>(() => (listensPoints ? props.points ?? {} : localPoints.value))

const scoringOf = (criterion: PrRubricCriterion): PrRubricScoring => criterion.scoring ?? props.scoring
const usesLevels = (criterion: PrRubricCriterion) => scoringOf(criterion) !== 'points'

const showComments = computed(() => props.withComments || Boolean(props.commentsName) || Boolean(slots.comment))

const computeOptions = (points: PrRubricPoints) => ({
  passThreshold: props.passThreshold,
  thresholdUnit: props.thresholdUnit,
  scoring: props.scoring,
  points,
})

const result = computed(() => computeRubric(props.criteria, resolvedLevels.value, chosen.value, computeOptions(pointValues.value)))

const pointsFormat = computed(() => new Intl.NumberFormat(messages.locale, { maximumFractionDigits: 2 }))
const percentFormat = computed(() => new Intl.NumberFormat(messages.locale, { style: 'percent', maximumFractionDigits: 1 }))
const formatPoints = (value: number) => pointsFormat.value.format(value)
const formatPercent = (value: number) => percentFormat.value.format(value / 100)

const totalText = computed(() => messages.rubric.totalPoints(formatPoints(result.value.points), formatPoints(result.value.maxPoints), result.value.maxPoints))
const percentText = computed(() => formatPercent(result.value.percent))
const thresholdText = computed(() => {
  if (props.passThreshold === undefined) return undefined
  return messages.rubric.threshold(props.thresholdUnit === 'points'
    ? messages.rubric.points(formatPoints(props.passThreshold), props.passThreshold)
    : formatPercent(props.passThreshold))
})

const statusVisual: Record<PrRubricStatus, { variant: NonNullable<PrBadgeProps['variant']>, icon: Component }> = {
  passed: { variant: 'success', icon: CircleCheck },
  failed: { variant: 'danger', icon: CircleX },
  eliminated: { variant: 'danger', icon: Ban },
  incomplete: { variant: 'warning', icon: CircleDashed },
  graded: { variant: 'info', icon: CircleCheck },
}
const statusText = (status: PrRubricStatus) => messages.rubric[status]

const statusDetail = computed(() => {
  const current = result.value
  if (current.eliminated) {
    const labels = current.eliminatedBy.map(id => props.criteria.find(criterion => criterion.id === id)?.label ?? id)
    return messages.rubric.eliminatedBy(labels)
  }
  if (current.incomplete) return messages.rubric.remaining(current.total - current.graded)
  return undefined
})

// Criteria in sections: those of a `group` together, in the order of the group's first criterion.
const sections = computed(() => {
  const list: Array<{ key: string, group?: string, items: Array<{ criterion: PrRubricCriterion, index: number }> }> = []
  props.criteria.forEach((criterion, index) => {
    const key = criterion.group ?? `__pr-rubric-${index}`
    let section = criterion.group ? list.find(item => item.group === criterion.group) : undefined
    if (!section) {
      section = { key, group: criterion.group, items: [] }
      list.push(section)
    }
    section.items.push({ criterion, index })
  })
  return list
})

const columnCount = computed(() => (props.readonly ? 1 : Math.max(resolvedLevels.value.length, 1)))

function criterionResult(index: number) {
  return result.value.criteria[index]
}

function chosenLevel(criterion: PrRubricCriterion): PrRubricLevel | undefined {
  return resolvedLevels.value.find(level => level.value === chosen.value[criterion.id])
}

function criterionPointsText(criterion: PrRubricCriterion, index: number): string {
  const earned = criterionResult(index)?.points
  const max = Math.max(criterion.points, 0)
  return messages.rubric.criterionPoints(formatPoints(max), max, earned === null || earned === undefined ? undefined : formatPoints(earned))
}

function levelPointsText(level: PrRubricLevel, criterion: PrRubricCriterion): string {
  const points = levelPoints(level, criterion)
  return messages.rubric.points(formatPoints(points), points)
}

function errorOf(criterion: PrRubricCriterion): string | undefined {
  // By criterion id, or Laravel's key for the field (`grading.c1`): `$errors->toArray()` as it is.
  const error = props.errors?.[criterion.id] ?? (props.name ? props.errors?.[`${props.name}.${criterion.id}`] : undefined)
  return (Array.isArray(error) ? error[0] : error) || undefined
}

// Graded in points only, the number field shows and announces the error itself.
const errorBelow = (criterion: PrRubricCriterion) => (usesLevels(criterion) || props.readonly ? errorOf(criterion) : undefined)

// Ids: by position, since a criterion id may hold any character.
const criterionId = (index: number, part: string) => `pr-rubric-${uid}-${index}-${part}`
const levelId = (index: number, levelIndex: number, part: string) => `pr-rubric-${uid}-${index}-${levelIndex}-${part}`
// Radios are grouped by their name: a generated one without `name`, so the arrow keys still move inside a criterion.
const radioName = (criterion: PrRubricCriterion, index: number) => (props.name ? `${props.name}[${criterion.id}]` : `pr-rubric-${uid}-${index}`)

function groupLabelledBy(criterion: PrRubricCriterion, index: number): string {
  return [criterionId(index, 'title'), criterion.eliminatory ? criterionId(index, 'eliminatory') : undefined].filter(Boolean).join(' ')
}

function groupDescribedBy(criterion: PrRubricCriterion, index: number): string | undefined {
  return [
    errorOf(criterion) ? criterionId(index, 'error') : undefined,
    criterionId(index, 'points'),
    criterion.description ? criterionId(index, 'description') : undefined,
    criterionResult(index)?.eliminated ? criterionId(index, 'eliminated') : undefined,
  ].filter(Boolean).join(' ') || undefined
}

function levelLabelledBy(criterion: PrRubricCriterion, index: number, level: PrRubricLevel, levelIndex: number): string {
  return [
    levelId(index, levelIndex, 'label'),
    levelId(index, levelIndex, 'points'),
    props.suggested[criterion.id] === level.value ? levelId(index, levelIndex, 'suggested') : undefined,
  ].filter(Boolean).join(' ')
}

const { message: liveMessage, announce } = useLiveAnnouncer()
let announcedStatus = result.value.status

function select(criterion: PrRubricCriterion, level: PrRubricLevel) {
  if (props.readonly || props.disabled) return
  const next = { ...chosen.value, [criterion.id]: level.value }
  setModel(next)
  emit('update:modelValue', next)

  // A new level gives its own points again: an adjustment made for the previous level is dropped.
  let points = pointValues.value
  if (scoringOf(criterion) === 'both' && manualPoints(points[criterion.id], criterion) !== null) {
    points = { ...points, [criterion.id]: null }
    localPoints.value = points
    emit('update:points', points)
  }
  changed(computeRubric(props.criteria, resolvedLevels.value, next, computeOptions(points)))
}

function setPoints(criterion: PrRubricCriterion, value: number | null) {
  if (props.readonly || props.disabled) return
  const points = { ...pointValues.value, [criterion.id]: value }
  localPoints.value = points
  emit('update:points', points)
  changed(computeRubric(props.criteria, resolvedLevels.value, chosen.value, computeOptions(points)))
}

function changed(nextResult: PrRubricResult) {
  emit('change', nextResult)

  // The total after each choice; the verdict only when it changes (no chatter on every radio).
  const status = nextResult.status !== announcedStatus ? statusText(nextResult.status) : undefined
  announcedStatus = nextResult.status
  announce(messages.rubric.announce(
    messages.rubric.totalPoints(formatPoints(nextResult.points), formatPoints(nextResult.maxPoints), nextResult.maxPoints),
    formatPercent(nextResult.percent),
    status,
  ), 400)
}

function updateComment(criterion: PrRubricCriterion, value: string) {
  const next = { ...commentValues.value, [criterion.id]: value }
  localComments.value = next
  emit('update:comments', next)
}

const gridColumnsClass = 'pr:@2xl:grid-cols-[minmax(10rem,2fr)_repeat(var(--pr-rubric-columns),minmax(0,1fr))]'
const smallTextClass = 'pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-tight)]'
const mutedTextClass = `${smallTextClass} pr:text-[color:var(--pr-color-text-muted)]`
// Sentences that wrap: tight lines are hard to follow for a dyslexic reader.
const descriptionClass = 'pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]'

function optionClass(checked: boolean, suggested: boolean) {
  return [
    'pr-rubric__option pr:relative pr:flex pr:min-w-0 pr:items-start pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:p-[var(--pr-space-2)] pr:transition-[background-color,border-color,box-shadow] pr:duration-[var(--pr-duration-fast)]',
    props.disabled ? 'pr:cursor-not-allowed pr:opacity-60' : 'pr:cursor-pointer pr:hover:border-[var(--pr-color-border-hover)]',
    checked
      ? 'pr-rubric__option--checked pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-primary-soft)] pr:shadow-[inset_0_0_0_1px_var(--pr-color-primary)]'
      : suggested
        ? 'pr-rubric__option--suggested pr:border-dashed pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)]'
        : 'pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)]',
  ]
}
</script>

<template>
  <div
    class="pr-rubric pr:@container pr:grid pr:min-w-0 pr:gap-[var(--pr-space-4)] pr:text-[color:var(--pr-color-text)]"
    :class="{ 'pr-rubric--readonly': readonly }"
    :style="{ '--pr-rubric-columns': String(columnCount) }"
    role="group"
    :aria-labelledby="label ? `pr-rubric-${uid}-label` : undefined"
  >
    <p v-if="label" :id="`pr-rubric-${uid}-label`" class="pr-rubric__label pr:m-0 pr:text-[length:var(--pr-font-size-lg)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)]">
      {{ label }}
    </p>

    <div class="pr-rubric__grid pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:@2xl:gap-0">
      <!-- Column headers of the wide layout, for the eye only: each radio carries its level's name. -->
      <div
        class="pr-rubric__head pr:hidden pr:gap-x-[var(--pr-space-3)] pr:border-b pr:border-[var(--pr-color-border-strong)] pr:pb-[var(--pr-space-2)] pr:@2xl:grid"
        :class="gridColumnsClass"
        aria-hidden="true"
      >
        <span class="pr:font-semibold">{{ messages.rubric.criterion }}</span>
        <template v-if="readonly">
          <span class="pr:font-semibold">{{ messages.rubric.levelHeader }}</span>
        </template>
        <template v-else>
          <span v-for="level in resolvedLevels" :key="level.value" class="pr:grid pr:gap-[var(--pr-space-1)]">
            <span class="pr:font-semibold">{{ level.label }}</span>
            <span v-if="level.description" :class="descriptionClass">{{ level.description }}</span>
          </span>
        </template>
      </div>

      <div
        v-for="(section, sectionIndex) in sections"
        :key="section.key"
        class="pr-rubric__section pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:@2xl:gap-0"
        :role="section.group ? 'group' : undefined"
        :aria-labelledby="section.group ? `pr-rubric-${uid}-group-${sectionIndex}` : undefined"
      >
        <p
          v-if="section.group"
          :id="`pr-rubric-${uid}-group-${sectionIndex}`"
          class="pr-rubric__group pr:m-0 pr:pt-[var(--pr-space-2)] pr:font-semibold pr:text-[color:var(--pr-color-heading)] pr:@2xl:border-b pr:@2xl:border-[var(--pr-color-border)] pr:@2xl:py-[var(--pr-space-3)]"
        >
          {{ section.group }}
        </p>

        <div
          v-for="{ criterion, index } in section.items"
          :key="criterion.id"
          class="pr-rubric__row pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-md)] pr:border pr:p-[var(--pr-space-3)] pr:@2xl:rounded-none pr:@2xl:border-0 pr:@2xl:border-b pr:@2xl:px-0"
          :class="[
            gridColumnsClass,
            criterionResult(index)?.eliminated ? 'pr-rubric__row--eliminated pr:border-[var(--pr-color-danger)] pr:@2xl:border-[var(--pr-color-border)]' : 'pr:border-[var(--pr-color-border)]',
          ]"
        >
          <div class="pr-rubric__criterion pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-1)]">
            <span :id="criterionId(index, 'title')" class="pr-rubric__title pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:[overflow-wrap:anywhere]">{{ criterion.label }}</span>
            <span class="pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]">
              <span :id="criterionId(index, 'points')" class="pr-rubric__points pr:tabular-nums" :class="mutedTextClass">{{ criterionPointsText(criterion, index) }}</span>
              <PrBadge v-if="criterion.eliminatory" :id="criterionId(index, 'eliminatory')" variant="danger" shape="tag">{{ messages.rubric.eliminatory }}</PrBadge>
            </span>
            <span v-if="criterion.description" :id="criterionId(index, 'description')" class="pr-rubric__description pr:[overflow-wrap:anywhere]" :class="descriptionClass">{{ criterion.description }}</span>
            <span
              v-if="criterionResult(index)?.eliminated"
              :id="criterionId(index, 'eliminated')"
              class="pr-rubric__eliminated pr:inline-flex pr:items-center pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-danger)]"
            >
              <Ban :size="16" aria-hidden="true" class="pr:shrink-0" />{{ messages.rubric.eliminatedCriterion }}
            </span>
          </div>

          <!-- readonly: the level obtained, a text and an icon, for the candidate. -->
          <div v-if="readonly" class="pr-rubric__result pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-1)] pr:@2xl:col-[2/-1]">
            <template v-if="chosenLevel(criterion)">
              <span class="pr:inline-flex pr:items-center pr:gap-[var(--pr-space-2)] pr:font-semibold">
                <Check :size="16" aria-hidden="true" class="pr:shrink-0 pr:text-[color:var(--pr-color-primary)]" />
                <span><span class="pr:sr-only">{{ `${messages.rubric.chosenLevel} ` }}</span>{{ chosenLevel(criterion)!.label }}</span>
              </span>
              <span v-if="criterion.descriptors?.[chosenLevel(criterion)!.value]" class="pr:[overflow-wrap:anywhere]" :class="descriptionClass">{{ criterion.descriptors[chosenLevel(criterion)!.value] }}</span>
            </template>
            <span v-else-if="criterionResult(index)?.points !== null" class="pr:inline-flex pr:items-center pr:gap-[var(--pr-space-2)] pr:font-semibold">
              <Check :size="16" aria-hidden="true" class="pr:shrink-0 pr:text-[color:var(--pr-color-primary)]" />
              <span>{{ criterionPointsText(criterion, index) }}</span>
            </span>
            <span v-else :class="mutedTextClass">{{ messages.rubric.notGraded }}</span>
            <span v-if="chosenLevel(criterion) && criterionResult(index)?.manual" :class="mutedTextClass">{{ messages.rubric.adjusted }}</span>
          </div>

          <!-- Graded in points only: one number field instead of the levels. -->
          <div v-else-if="!usesLevels(criterion)" class="pr-rubric__manual pr:grid pr:min-w-0 pr:content-start pr:@2xl:col-[2/-1] pr:@2xl:max-w-[16rem]">
            <PrNumberInput
              :label="messages.rubric.manualPoints(formatPoints(Math.max(criterion.points, 0)))"
              :aria-label="messages.rubric.manualPointsFor(criterion.label, formatPoints(Math.max(criterion.points, 0)))"
              :model-value="manualPoints(pointValues[criterion.id], criterion)"
              :min="0"
              :max="Math.max(criterion.points, 0)"
              :step="pointsStep"
              :disabled="disabled"
              :required="required"
              :error="errorOf(criterion)"
              @update:model-value="setPoints(criterion, $event)"
            />
          </div>

          <!-- One radio group per criterion: Tab enters it, the arrow keys move between its levels. -->
          <div
            v-else
            class="pr-rubric__levels pr:grid pr:min-w-0 pr:gap-[var(--pr-space-2)] pr:@2xl:col-[2/-1] pr:@2xl:grid-cols-subgrid pr:@2xl:gap-x-[var(--pr-space-3)]"
            role="radiogroup"
            :aria-labelledby="groupLabelledBy(criterion, index)"
            :aria-describedby="groupDescribedBy(criterion, index)"
            :aria-invalid="errorOf(criterion) ? 'true' : undefined"
            :aria-required="required ? 'true' : undefined"
          >
            <label
              v-for="(level, levelIndex) in resolvedLevels"
              :key="level.value"
              :class="optionClass(chosen[criterion.id] === level.value, suggested[criterion.id] === level.value)"
            >
              <input
                type="radio"
                class="pr-rubric__radio pr:m-0 pr:mt-[0.125rem] pr:size-5 pr:shrink-0 pr:cursor-[inherit] pr:accent-[var(--pr-color-primary)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
                :name="radioName(criterion, index)"
                :value="level.value"
                :checked="chosen[criterion.id] === level.value"
                :disabled="disabled"
                :required="required"
                :aria-labelledby="levelLabelledBy(criterion, index, level, levelIndex)"
                :aria-describedby="criterion.descriptors?.[level.value] ? levelId(index, levelIndex, 'descriptor') : undefined"
                :data-eliminates="criterion.eliminatory && levelEliminates(level) ? 'true' : undefined"
                @change="select(criterion, level)"
              >
              <span class="pr:grid pr:min-w-0 pr:flex-1 pr:gap-[var(--pr-space-1)]">
                <span class="pr:flex pr:flex-wrap pr:items-baseline pr:gap-x-[var(--pr-space-2)]">
                  <!-- The level's name is in the column header of the wide layout: kept for screen readers there. -->
                  <span :id="levelId(index, levelIndex, 'label')" class="pr-rubric__level pr:font-semibold pr:@2xl:sr-only">{{ level.label }}</span>
                  <span :id="levelId(index, levelIndex, 'points')" class="pr-rubric__level-points pr:tabular-nums" :class="chosen[criterion.id] === level.value ? [smallTextClass, 'pr:font-semibold pr:text-[color:var(--pr-color-text)]'] : mutedTextClass">{{ levelPointsText(level, criterion) }}</span>
                </span>
                <span v-if="criterion.descriptors?.[level.value]" :id="levelId(index, levelIndex, 'descriptor')" class="pr-rubric__descriptor pr:[overflow-wrap:anywhere]" :class="descriptionClass">{{ criterion.descriptors[level.value] }}</span>
                <span
                  v-if="suggested[criterion.id] === level.value"
                  :id="levelId(index, levelIndex, 'suggested')"
                  class="pr-rubric__suggested pr:inline-flex pr:w-fit pr:items-center pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-xs)] pr:font-semibold pr:text-[color:var(--pr-color-text-muted)]"
                >
                  <Sparkles :size="14" aria-hidden="true" class="pr:shrink-0" />{{ messages.rubric.suggested }}
                </span>
              </span>
              <Check v-if="chosen[criterion.id] === level.value" :size="18" aria-hidden="true" class="pr-rubric__check pr:shrink-0 pr:text-[color:var(--pr-color-primary)]" />
            </label>
          </div>

          <div
            v-if="(showComments && !readonly) || (readonly && commentValues[criterion.id]) || errorBelow(criterion) || (pointsName && !readonly && criterionResult(index)?.points !== null) || (!readonly && scoringOf(criterion) === 'both')"
            class="pr-rubric__extra pr:grid pr:min-w-0 pr:gap-[var(--pr-space-2)] pr:@2xl:col-[1/-1]"
          >
            <p v-if="errorBelow(criterion)" :id="criterionId(index, 'error')" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">
              {{ errorBelow(criterion) }}
            </p>
            <!-- Graded by a level, then adjusted: the level's points until the examiner types others. -->
            <div v-if="!readonly && scoringOf(criterion) === 'both'" class="pr-rubric__adjust pr:max-w-[16rem]">
              <PrNumberInput
                :label="messages.rubric.adjustPoints(formatPoints(Math.max(criterion.points, 0)))"
                :aria-label="messages.rubric.adjustPointsFor(criterion.label, formatPoints(Math.max(criterion.points, 0)))"
                :model-value="manualPoints(pointValues[criterion.id], criterion)"
                :placeholder="criterionResult(index)?.points === null || criterionResult(index)?.manual ? undefined : formatPoints(criterionResult(index)!.points!)"
                :hint="criterionResult(index)?.manual ? messages.rubric.adjusted : messages.rubric.adjustHint"
                :min="0"
                :max="Math.max(criterion.points, 0)"
                :step="pointsStep"
                :disabled="disabled"
                @update:model-value="setPoints(criterion, $event)"
              />
            </div>
            <input
              v-if="pointsName && !readonly && criterionResult(index)?.points !== null"
              type="hidden"
              :name="`${pointsName}[${criterion.id}]`"
              :value="String(criterionResult(index)?.points)"
            >
            <template v-if="readonly">
              <div v-if="commentValues[criterion.id]" class="pr-rubric__comment pr:grid pr:gap-[var(--pr-space-1)]">
                <p class="pr:m-0 pr:font-semibold">{{ messages.rubric.comment }}</p>
                <p class="pr:m-0 pr:whitespace-pre-line pr:[overflow-wrap:anywhere]">{{ commentValues[criterion.id] }}</p>
              </div>
            </template>
            <template v-else-if="showComments">
              <slot name="comment" :criterion="criterion" :value="commentValues[criterion.id] ?? ''" :update="(value: string) => updateComment(criterion, value)">
                <PrTextarea
                  :label="messages.rubric.comment"
                  :aria-label="messages.rubric.commentFor(criterion.label)"
                  :name="commentsName ? `${commentsName}[${criterion.id}]` : undefined"
                  :model-value="commentValues[criterion.id] ?? ''"
                  :disabled="disabled"
                  :rows="2"
                  @update:model-value="updateComment(criterion, $event)"
                />
              </slot>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div class="pr-rubric__summary pr:grid pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)]">
      <slot name="summary" :result="result" :points="formatPoints(result.points)" :max-points="formatPoints(result.maxPoints)" :percent="percentText">
        <p class="pr:m-0 pr:flex pr:flex-wrap pr:items-baseline pr:gap-x-[var(--pr-space-2)]">
          <span class="pr:font-semibold">{{ messages.rubric.total }}</span>
          <span class="pr-rubric__total pr:text-[length:var(--pr-font-size-lg)] pr:font-semibold pr:tabular-nums">{{ totalText }}</span>
          <span class="pr-rubric__percent pr:tabular-nums pr:text-[color:var(--pr-color-text-muted)]">({{ percentText }})</span>
        </p>
        <p v-if="thresholdText" class="pr-rubric__threshold pr:m-0" :class="mutedTextClass">{{ thresholdText }}</p>
        <p class="pr:m-0 pr:flex pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-2)] pr:gap-y-[var(--pr-space-1)]">
          <PrBadge class="pr-rubric__status" :data-status="result.status" :variant="statusVisual[result.status].variant">
            <component :is="statusVisual[result.status].icon" :size="14" aria-hidden="true" class="pr:me-[var(--pr-space-1)] pr:shrink-0" />{{ statusText(result.status) }}
          </PrBadge>
          <span v-if="statusDetail" class="pr-rubric__status-detail pr:[overflow-wrap:anywhere]" :class="mutedTextClass">{{ statusDetail }}</span>
        </p>
      </slot>
    </div>

    <!-- The total after a change, read politely (WCAG 4.1.3); empty from the start so it is read. -->
    <p v-if="!readonly" class="pr:sr-only" role="status">{{ liveMessage }}</p>
  </div>
</template>
