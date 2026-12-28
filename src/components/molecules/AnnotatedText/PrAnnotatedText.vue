<script setup lang="ts">
import { MessageSquare, Tag, Trash2, X } from '@lucide/vue'
import type { AnyExtension, JSONContent } from '@tiptap/core'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import { Highlight } from '@tiptap/extension-highlight'
import { Link } from '@tiptap/extension-link'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'
import { TableKit } from '@tiptap/extension-table'
import { TaskList } from '@tiptap/extension-task-list'
import { TextAlign } from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { TextSelection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { StarterKit } from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { AccessibleImage, PR_IMAGE_WIDTHS } from '../../../tiptap/accessible-image'
import { AccessibleTable } from '../../../tiptap/accessible-table'
import { AccessibleTaskItem, taskText } from '../../../tiptap/accessible-task-item'
import { AccessibleYoutube } from '../../../tiptap/accessible-youtube'
import {
  annotationsAt,
  annotationTextIndex,
  describeTextRange,
  PR_ANNOTATION_COLORS,
  PR_ANNOTATION_UNDERLINES,
  PR_READING_ALLOW_META,
  PrAnnotations,
  PrReadingGuard,
  posToTextOffset,
  resolveAnnotations,
  sentenceRanges,
  setAnnotationDecorations,
  textOffsetToPos,
  trimTextRange,
  type PrAnnotation,
  type PrAnnotationColor,
  type PrAnnotationDecoration,
  type PrAnnotationUnderline,
  type PrTextIndex,
  type PrTextRange,
} from '../../../tiptap/annotations'
import { Callout } from '../../../tiptap/callout'
import { ScopedTableHeader } from '../../../tiptap/scoped-table-header'
import { usePrMessages } from '../../../i18n/context'
import { usePendingDraft } from '../../pendingDraft'
import { PrButton } from '../../atoms/Button'
import { PrTextarea } from '../../atoms/Textarea'

export interface PrAnnotationTag {
  value: string
  label: string
  /** By default, the colors in turn, in the order of the tags. */
  color?: PrAnnotationColor
  /** By default, the underlines in turn: two tags never look alike but for their color. */
  underline?: PrAnnotationUnderline
}

export interface PrAnnotatedTextListItem {
  annotation: PrAnnotation
  /** Its number, shown after the passage in the text. */
  number: number
  tag?: PrAnnotationTag
  color: PrAnnotationColor
  underline: PrAnnotationUnderline
  /** The passage, as found in the text. */
  text: string
}

export interface PrAnnotatedTextProps {
  /** The text to read: HTML (from `PrRichTextEditor`) or tiptap JSON. Never changed by the component. */
  content?: string | JSONContent
  /** The annotations (`v-model`): stored by the app, apart from the text. */
  modelValue?: PrAnnotation[]
  /** The tags offered on a selected passage. Without tags, « Surligner » and « Commenter ». */
  tags?: PrAnnotationTag[]
  /** Visible name of the text. */
  label?: string
  /** Replaces the help under the text. */
  hint?: string
  /**
   * `text` (default): any passage, selected with the mouse, a finger or Shift + arrows.
   * `sentence`: whole sentences only, by a tap or the arrow keys, for touch screens and the keyboard.
   */
  selectBy?: 'text' | 'sentence'
  /** Shows the annotations (to the candidate): no new highlight, no change, comments still readable. */
  readonly?: boolean
  /** The list of the highlighted passages under the text, each a way to its passage. */
  list?: boolean
  /** The key of the tags above the text. On by default when there are tags. */
  legend?: boolean
  /** Extra tiptap extensions, for an app's own blocks in the text. Read once. */
  extensions?: AnyExtension[]
  /** Id of a new annotation. `crypto.randomUUID()` by default. */
  createId?: () => string
  /** Language of the text, for the cut into sentences. The locale of the messages by default. */
  locale?: string
  /**
   * Keeps the comment being written when the component goes away (a change of step). Off by
   * default: only what was saved is kept. « Annuler » still discards.
   */
  keepDraft?: boolean
}

const props = withDefaults(defineProps<PrAnnotatedTextProps>(), {
  content: '',
  modelValue: () => [],
  tags: () => [],
  label: undefined,
  hint: undefined,
  selectBy: 'text',
  readonly: false,
  list: false,
  legend: undefined,
  extensions: () => [],
  createId: undefined,
  locale: undefined,
  keepDraft: false,
})

const emit = defineEmits<{
  'update:modelValue': [annotations: PrAnnotation[]]
  /** A passage was highlighted. */
  'create': [annotation: PrAnnotation]
  /** Its tag or comment changed. */
  'update': [annotation: PrAnnotation, previous: PrAnnotation]
  'remove': [annotation: PrAnnotation]
  /** A highlight was opened (click, Enter, the list), or closed (`null`). */
  'select': [annotation: PrAnnotation | null]
  /** The annotations whose passage is not in the text (it changed), each time that list changes. */
  'orphans': [annotations: PrAnnotation[]]
  /** The annotations as they would be with the comment being written, as it is typed; `null` once saved or cancelled. */
  'draft': [annotations: PrAnnotation[] | null]
}>()

defineSlots<{
  /** Replaces the list of passages (`list`). `open(id)` goes to a passage and opens its menu. */
  list?: (props: { items: PrAnnotatedTextListItem[], orphans: PrAnnotation[], open: (id: string) => void }) => unknown
  /** More content in the menu of a highlight (who wrote it, a score...). */
  annotation?: (props: { annotation: PrAnnotation, number: number, tag?: PrAnnotationTag, readonly: boolean }) => unknown
}>()

const slots = useSlots()
const allMessages = usePrMessages()
const messages = allMessages.annotatedText

const baseId = useId()
const labelId = `${baseId}-label`
const hintId = `${baseId}-hint`
const legendId = `${baseId}-legend`
const listId = `${baseId}-list`
const panelTitleId = `${baseId}-panel-title`

/* ---------- Annotations ---------- */

// The annotations shown: the v-model, or the last ones emitted when the parent does not follow them.
const annotations = ref<PrAnnotation[]>([...props.modelValue])
watch(() => props.modelValue, (value) => {
  annotations.value = [...value]
})

function commit(next: PrAnnotation[]) {
  annotations.value = next
  emit('update:modelValue', next)
}

// The text, once the editor has read it: before, no annotation is found nor reported missing.
const index = shallowRef<PrTextIndex | null>(null)
const EMPTY_INDEX: PrTextIndex = { text: '', segments: [] }
const currentIndex = () => index.value ?? EMPTY_INDEX
const text = computed(() => index.value?.text ?? '')
const resolution = computed(() => (index.value ? resolveAnnotations(index.value, annotations.value) : { resolved: [], orphans: [] }))
const resolvedById = computed(() => new Map(resolution.value.resolved.map((item, position) => [item.annotation.id, { ...item, number: position + 1 }])))

const tagStyles = computed(() => new Map(props.tags.map((tag, position) => [tag.value, {
  tag,
  color: tag.color ?? PR_ANNOTATION_COLORS[position % PR_ANNOTATION_COLORS.length],
  underline: tag.underline ?? PR_ANNOTATION_UNDERLINES[position % PR_ANNOTATION_UNDERLINES.length],
}])))

function styleOf(annotation: PrAnnotation): { tag?: PrAnnotationTag, color: PrAnnotationColor, underline: PrAnnotationUnderline } {
  const style = annotation.tag ? tagStyles.value.get(annotation.tag) : undefined
  const fallback: PrAnnotationColor = props.tags.length ? 'gray' : 'yellow'
  return {
    tag: style?.tag,
    color: annotation.color && PR_ANNOTATION_COLORS.includes(annotation.color) ? annotation.color : style?.color ?? fallback,
    underline: style?.underline ?? 'solid',
  }
}

const listItems = computed<PrAnnotatedTextListItem[]>(() => resolution.value.resolved.map((item, position) => ({
  annotation: item.annotation,
  number: position + 1,
  ...styleOf(item.annotation),
  text: text.value.slice(item.start, item.end),
})))

const orphans = computed(() => resolution.value.orphans)
let orphansKey = ''
watch(orphans, (value) => {
  const key = value.map(annotation => annotation.id).join('\u0000')
  if (key === orphansKey) return
  orphansKey = key
  emit('orphans', value)
})

const showLegend = computed(() => (props.legend ?? true) && props.tags.length > 0)
const showMarkers = computed(() => props.list || Boolean(slots.list))

/** A passage of at most `max` characters, on one line. */
function excerpt(text: string, max = 80): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}

/* ---------- Menu on a passage ---------- */

type Panel =
  | { kind: 'create', start: number, end: number }
  | { kind: 'view', id: string, others: string[] }

const panel = ref<Panel | null>(null)
const panelMode = ref<'menu' | 'comment' | 'tag'>('menu')
const draft = ref('')
const draftStart = ref('')
// The id of a passage commented before it is highlighted: the same in `draft` and once saved.
const draftId = ref('')
const panelRef = ref<HTMLElement | null>(null)
const textRef = ref<HTMLElement | null>(null)
const rootRef = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
const editorFocused = ref(false)
const announcement = ref('')

const activeId = computed(() => (panel.value?.kind === 'view' ? panel.value.id : null))
const activeAnnotation = computed(() => (activeId.value ? annotations.value.find(annotation => annotation.id === activeId.value) ?? null : null))
const activeEntry = computed(() => (activeId.value ? resolvedById.value.get(activeId.value) ?? null : null))
const activeStyle = computed(() => (activeAnnotation.value ? styleOf(activeAnnotation.value) : null))
const draftDirty = computed(() => panelMode.value === 'comment' && draft.value.trim() !== draftStart.value.trim())

const panelText = computed(() => {
  if (panel.value?.kind === 'create') return text.value.slice(panel.value.start, panel.value.end)
  if (activeEntry.value) return text.value.slice(activeEntry.value.start, activeEntry.value.end)
  return ''
})

const panelTitle = computed(() => {
  if (panel.value?.kind === 'create' || !activeEntry.value) return messages.createMenu
  return messages.annotation(activeEntry.value.number, activeStyle.value?.tag?.label)
})

/** The annotation with the comment being written, or `null` when it says nothing more than the saved one. */
function draftAnnotation(): { next: PrAnnotation, previous?: PrAnnotation } | null {
  const current = panel.value
  if (!current || props.readonly || !draftDirty.value) return null
  const id = current.kind === 'view' ? current.id : draftId.value
  const comment = draft.value.trim()
  const previous = annotations.value.find(annotation => annotation.id === id)
  if (comment === (previous?.comment ?? '').trim() || (!previous && current.kind === 'view')) return null
  const next: PrAnnotation = { ...(previous ?? { id, ...describeTextRange(text.value, current as PrTextRange) }), comment }
  if (!comment) delete next.comment
  return { next, previous }
}

function withDraft(): PrAnnotation[] | null {
  const change = draftAnnotation()
  if (!change) return null
  const { next, previous } = change
  return previous ? annotations.value.map(annotation => (annotation.id === next.id ? next : annotation)) : [...annotations.value, next]
}

/** Saves the comment being written, if there is one, without touching the menu nor the focus. */
function keepComment() {
  const change = draftAnnotation()
  const next = withDraft()
  if (!change || !next) return
  commit(next)
  if (change.previous) emit('update', change.next, change.previous)
  else emit('create', change.next)
  announce(change.previous ? messages.updated : messages.created(undefined))
}

usePendingDraft(withDraft, {
  notify: value => emit('draft', value),
  keep: () => props.keepDraft,
  save: keepComment,
})

let announceTimer: ReturnType<typeof setTimeout> | undefined
function announce(text: string) {
  announcement.value = ''
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => {
    announcement.value = text
  }, 50)
}

function focusPanel(selector = 'button, textarea') {
  void nextTick(() => {
    panelRef.value?.querySelector<HTMLElement>(selector)?.focus()
  })
}

function focusText() {
  editor.value?.view.focus()
}

function openCreate(range: PrTextRange, options: { focus?: boolean } = {}) {
  if (props.readonly) return
  // Another passage: the comment being written is saved first, there is only one menu.
  keepComment()
  if (panel.value?.kind === 'view') emit('select', null)
  panel.value = { kind: 'create', start: range.start, end: range.end }
  panelMode.value = 'menu'
  draft.value = ''
  if (options.focus) focusPanel()
}

function openView(id: string, options: { focus?: boolean, others?: string[] } = {}) {
  keepComment()
  const annotation = annotations.value.find(item => item.id === id)
  if (!annotation) return
  const changed = activeId.value !== id
  panel.value = { kind: 'view', id, others: (options.others ?? [id]).filter(other => resolvedById.value.has(other)) }
  panelMode.value = 'menu'
  draft.value = ''
  if (changed) emit('select', annotation)
  if (options.focus) focusPanel()
}

function closePanel(options: { focusText?: boolean } = {}) {
  if (panel.value?.kind === 'view') emit('select', null)
  panel.value = null
  panelMode.value = 'menu'
  draft.value = ''
  if (options.focusText) focusText()
}

/** Goes to a highlight: the caret at its start, its menu open with the focus in it. */
function openAnnotation(id: string) {
  const entry = resolvedById.value.get(id)
  const instance = editor.value
  if (!entry || !instance) return
  const { view } = instance
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, entry.from)).scrollIntoView())
  openView(id, { focus: true, others: annotationsAt(view, entry.from) })
  void nextTick(placePanel)
}

function newId(): string {
  if (props.createId) return props.createId()
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `pr-annotation-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function create(extra: { id?: string, tag?: string, comment?: string }) {
  const current = panel.value
  const instance = editor.value
  if (!current || current.kind !== 'create' || !instance || props.readonly) return
  const focusInPanel = Boolean(panelRef.value?.contains(document.activeElement))
  const annotation: PrAnnotation = { id: extra.id ?? newId(), ...describeTextRange(text.value, current) }
  if (extra.tag) annotation.tag = extra.tag
  if (extra.comment?.trim()) annotation.comment = extra.comment.trim()

  // The app may already have put the draft in the v-model: replaced, not doubled.
  commit([...annotations.value.filter(item => item.id !== annotation.id), annotation])
  emit('create', annotation)
  announce(messages.created(extra.tag ? tagStyles.value.get(extra.tag)?.tag.label : undefined))

  // The caret after the new highlight: the selection no longer hides its color.
  const end = textOffsetToPos(currentIndex(), current.end, 'end')
  if (end !== null) instance.view.dispatch(instance.state.tr.setSelection(TextSelection.create(instance.state.doc, end)))
  openView(annotation.id, { others: end !== null ? annotationsAt(instance.view, end) : [annotation.id] })
  if (focusInPanel) focusPanel('[data-action="comment"]')
}

function update(id: string, patch: Partial<Pick<PrAnnotation, 'tag' | 'comment'>>) {
  const previous = annotations.value.find(annotation => annotation.id === id)
  if (!previous || props.readonly) return
  const next: PrAnnotation = { ...previous, ...patch }
  for (const key of ['tag', 'comment'] as const) {
    if (key in patch && !patch[key]) delete next[key]
  }
  commit(annotations.value.map(annotation => (annotation.id === id ? next : annotation)))
  emit('update', next, previous)
  announce(messages.updated)
}

function remove(id: string) {
  const annotation = annotations.value.find(item => item.id === id)
  if (!annotation || props.readonly) return
  const wasOpen = activeId.value === id
  commit(annotations.value.filter(item => item.id !== id))
  emit('remove', annotation)
  announce(messages.removed)
  if (wasOpen) {
    emit('select', null)
    panel.value = null
    panelMode.value = 'menu'
    focusText()
  }
}

function startComment() {
  draftStart.value = panel.value?.kind === 'view' ? activeAnnotation.value?.comment ?? '' : ''
  draft.value = draftStart.value
  draftId.value = panel.value?.kind === 'create' ? newId() : ''
  panelMode.value = 'comment'
  focusPanel('textarea')
}

function saveComment() {
  if (panel.value?.kind === 'create') {
    create({ id: draftId.value, comment: draft.value })
    focusPanel('[data-action="comment"]')
    return
  }
  if (activeId.value) update(activeId.value, { comment: draft.value.trim() || undefined })
  panelMode.value = 'menu'
  focusPanel('[data-action="comment"]')
}

function cancelPanelMode() {
  if (panel.value?.kind === 'create' && panelMode.value === 'comment') {
    panelMode.value = 'menu'
    focusPanel()
    return
  }
  const action = panelMode.value === 'tag' ? 'tag' : 'comment'
  panelMode.value = 'menu'
  focusPanel(`[data-action="${action}"]`)
}

function startTagChange() {
  panelMode.value = 'tag'
  focusPanel('[aria-pressed="true"], [data-tag-choice]')
}

function chooseTag(value: string | undefined) {
  if (activeId.value) update(activeId.value, { tag: value })
  panelMode.value = 'menu'
  focusPanel('[data-action="tag"]')
}

function onPanelKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  event.stopPropagation()
  if (panelMode.value !== 'menu') {
    cancelPanelMode()
    return
  }
  closePanel({ focusText: true })
}

// The menu closes when the focus leaves the component, unless a comment is being written. A
// button removed by the menu's own change (a tag chosen) drops the focus without leaving: ignored.
function onFocusout(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (next && rootRef.value?.contains(next)) return
  const left = event.target as Node
  setTimeout(() => {
    if (!left.isConnected || rootRef.value?.contains(document.activeElement)) return
    if (draftDirty.value || !panel.value) return
    closePanel()
  })
}

/** Under the passage, centered on it, kept within the text's width (a phone of 320 px). */
function placePanel() {
  const instance = editor.value
  const container = textRef.value
  const element = panelRef.value
  const current = panel.value
  if (!instance || !container || !element || !current) return
  const range = current.kind === 'create'
    ? { from: textOffsetToPos(currentIndex(), current.start, 'start'), to: textOffsetToPos(currentIndex(), current.end, 'end') }
    : activeEntry.value
  if (!range || range.from === null || range.to === null) return
  try {
    const start = instance.view.coordsAtPos(range.from, 1)
    const end = instance.view.coordsAtPos(range.to, -1)
    const box = container.getBoundingClientRect()
    const width = element.offsetWidth
    const anchor = (start.top === end.top ? (start.left + end.right) / 2 : end.left) - box.left
    const left = Math.max(0, Math.min(anchor - width / 2, box.width - width))
    panelStyle.value = { top: `${Math.round(end.bottom - box.top + 6)}px`, left: `${Math.round(left)}px` }
  }
  catch {
    // jsdom has no layout: the menu stays at the top of the text.
    panelStyle.value = {}
  }
}

/* ---------- Sentences ---------- */

const sentences = computed(() => (props.selectBy === 'sentence' ? sentenceRanges(text.value, props.locale ?? allMessages.locale) : []))

function selectTextRange(range: PrTextRange) {
  const instance = editor.value
  if (!instance) return
  const from = textOffsetToPos(currentIndex(), range.start, 'start')
  const to = textOffsetToPos(currentIndex(), range.end, 'end')
  if (from === null || to === null || to <= from) return
  const { view } = instance
  view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to)).scrollIntoView())
}

/** The sentences a selection touches, as one range. */
function snapToSentences(range: PrTextRange): PrTextRange | null {
  const list = sentences.value
  const touched = list.filter(sentence => sentence.end > range.start && sentence.start < Math.max(range.end, range.start + 1))
  if (!touched.length) return null
  return { start: touched[0].start, end: touched[touched.length - 1].end }
}

function moveSentence(step: number | 'first' | 'last', extend: boolean) {
  const instance = editor.value
  const list = sentences.value
  if (!instance || !list.length) return
  const { from, to, empty } = instance.state.selection
  const start = posToTextOffset(currentIndex(), from, 'start')
  const end = posToTextOffset(currentIndex(), to, 'end')
  const clamp = (value: number) => Math.max(0, Math.min(list.length - 1, value))

  let range: PrTextRange
  let current: number
  if (extend && !empty) {
    const first = Math.max(0, list.findIndex(sentence => sentence.end > start))
    let last = list.length - 1
    while (last > 0 && list[last].start >= end) last--
    last = step === 'first' ? first : step === 'last' ? list.length - 1 : Math.max(first, clamp(last + step))
    range = { start: list[first].start, end: list[last].end }
    current = last
  }
  else {
    const exact = list.findIndex(sentence => sentence.start === start && sentence.end === end)
    if (step === 'first' || step === 'last') current = step === 'first' ? 0 : list.length - 1
    else if (exact !== -1) current = clamp(exact + step)
    else {
      const inside = list.findIndex(sentence => start >= sentence.start && start < sentence.end)
      current = inside !== -1 ? inside : clamp(list.findIndex(sentence => sentence.start >= start))
      if (inside === -1 && current === 0 && list[0].start < start) current = list.length - 1
    }
    range = list[current]
  }

  selectTextRange(range)
  announce(messages.sentence(current + 1, list.length, excerpt(text.value.slice(list[current].start, list[current].end), 200)))
}

/* ---------- The text ---------- */

// The mouse button is down in the text: the menu waits for the end of the selection.
let pointerSelecting = false

function syncFromSelection() {
  const instance = editor.value
  if (!instance || pointerSelecting) return
  const { from, to, empty } = instance.state.selection

  if (!empty) {
    if (props.readonly) {
      if (panel.value) closePanel()
      return
    }
    const range = trimTextRange(text.value, { start: posToTextOffset(currentIndex(), from, 'start'), end: posToTextOffset(currentIndex(), to, 'end') })
    if (range.end <= range.start) {
      if (panel.value?.kind === 'create' && !draftDirty.value) closePanel()
      return
    }
    if (panel.value?.kind === 'create' && panel.value.start === range.start && panel.value.end === range.end) return
    if (draftDirty.value) return
    openCreate(range)
    return
  }

  if (panel.value?.kind === 'create' && !draftDirty.value) closePanel()
  if (panel.value?.kind === 'view') {
    const entry = activeEntry.value
    if (!draftDirty.value && (!entry || from < entry.from || from > entry.to)) closePanel()
  }
}

let pointerTimer: ReturnType<typeof setTimeout> | undefined

// After the click: ProseMirror reads the browser's new selection on its `selectionchange`, which
// comes after `mouseup`. The menu and the highlights wait for it.
function onPointerUp() {
  if (!pointerSelecting) return
  clearTimeout(pointerTimer)
  pointerTimer = setTimeout(() => {
    pointerSelecting = false
    const instance = editor.value
    if (instance && !instance.isDestroyed && props.selectBy === 'sentence' && !instance.state.selection.empty) {
      const { from, to } = instance.state.selection
      const snapped = snapToSentences({ start: posToTextOffset(currentIndex(), from, 'start'), end: posToTextOffset(currentIndex(), to, 'end') })
      if (snapped) selectTextRange(snapped)
    }
    drawDecorations()
    syncFromSelection()
  }, 20)
}

/** Enter or Space: the menu of the selected passage, of the highlight under the caret, or of the sentence. */
function activate(view: EditorView) {
  const { from, to, empty } = view.state.selection
  if (!empty && !props.readonly) {
    const range = trimTextRange(text.value, { start: posToTextOffset(currentIndex(), from, 'start'), end: posToTextOffset(currentIndex(), to, 'end') })
    if (range.end > range.start) {
      openCreate(range, { focus: true })
      return
    }
  }
  const ids = annotationsAt(view, from)
  if (ids.length) {
    openView(ids[0], { focus: true, others: ids })
    void nextTick(placePanel)
    return
  }
  if (props.selectBy === 'sentence' && !props.readonly) {
    const sentence = snapToSentences({ start: posToTextOffset(currentIndex(), from, 'start'), end: posToTextOffset(currentIndex(), from, 'start') })
    if (sentence) {
      selectTextRange(sentence)
      openCreate(sentence, { focus: true })
    }
  }
}

function onKeydown(view: EditorView, event: KeyboardEvent): boolean {
  if (event.key === 'Escape') {
    if (!panel.value) return false
    event.preventDefault()
    closePanel()
    return true
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    activate(view)
    return true
  }
  if (props.selectBy === 'sentence') {
    const steps: Record<string, number | 'first' | 'last'> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last' }
    const step = steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      moveSentence(step, event.shiftKey)
      return true
    }
  }
  return false
}

function onClick(view: EditorView, pos: number): boolean {
  if (!view.state.selection.empty) return false
  const ids = annotationsAt(view, pos)
  if (ids.length) {
    openView(ids[0], { others: ids })
    void nextTick(placePanel)
    return false
  }
  if (props.selectBy === 'sentence' && !props.readonly) {
    const offset = posToTextOffset(currentIndex(), pos, 'start')
    const sentence = snapToSentences({ start: offset, end: offset })
    if (sentence) {
      selectTextRange(sentence)
      return true
    }
  }
  return false
}

const describedBy = computed(() => hintId)

// The text is a read-only text field: screen readers enter it like a document they can move
// through and select in, `inputmode="none"` keeps a phone's keyboard closed.
function contentAttributes(): Record<string, string> {
  const attributes: Record<string, string> = {
    'role': 'textbox',
    'aria-multiline': 'true',
    'aria-readonly': 'true',
    'aria-describedby': describedBy.value,
    'inputmode': 'none',
    'spellcheck': 'false',
    'autocorrect': 'off',
    'autocapitalize': 'off',
  }
  if (props.label) attributes['aria-labelledby'] = labelId
  else attributes['aria-label'] = messages.text
  return attributes
}

const editor = useEditor({
  content: props.content,
  editable: true,
  extensions: [
    StarterKit.configure({ link: false, undoRedo: false, dropcursor: false, gapcursor: false, trailingNode: false }),
    Link.configure({ openOnClick: false, autolink: false, HTMLAttributes: { target: null, rel: null } }),
    AccessibleImage.configure({ minWidth: 80, maxWidth: PR_IMAGE_WIDTHS.full }),
    AccessibleYoutube.configure({ nocookie: true, width: 640, height: 360 }),
    TableKit.configure({ table: false, tableHeader: false }),
    AccessibleTable.configure({ resizable: false }),
    ScopedTableHeader,
    Highlight.configure({ multicolor: true }),
    TextStyleKit.configure({ fontFamily: false, fontSize: false, lineHeight: false, backgroundColor: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TaskList,
    AccessibleTaskItem.configure({
      nested: true,
      onReadOnlyChecked: () => false,
      a11y: { checkboxLabel: node => allMessages.richTextEditor.taskCheckbox(taskText(node)) },
    }),
    Details.configure({ persist: false }),
    DetailsSummary,
    DetailsContent,
    Subscript,
    Superscript,
    Callout.configure({
      prefixes: {
        info: allMessages.richTextEditor.calloutPrefixInfo,
        success: allMessages.richTextEditor.calloutPrefixSuccess,
        warning: allMessages.richTextEditor.calloutPrefixWarning,
        danger: allMessages.richTextEditor.calloutPrefixDanger,
      },
    }),
    PrAnnotations,
    PrReadingGuard,
    ...props.extensions,
  ],
  editorProps: {
    attributes: () => contentAttributes(),
    handleClick: (view, pos) => onClick(view, pos),
    handleDOMEvents: {
      keydown: (view, event) => onKeydown(view, event),
      mousedown: (_view, event) => {
        if (event.button === 0) pointerSelecting = true
        return false
      },
    },
  },
  onCreate: ({ editor: instance }) => {
    index.value = annotationTextIndex(instance.state.doc)
  },
  onTransaction: ({ editor: instance, transaction }) => {
    if (!transaction.docChanged) return
    index.value = annotationTextIndex(instance.state.doc)
    drawnDecorations = ''
  },
  onSelectionUpdate: () => syncFromSelection(),
  onFocus: () => {
    editorFocused.value = true
  },
  onBlur: () => {
    editorFocused.value = false
  },
})

watch(() => props.content, (value) => {
  const instance = editor.value
  if (!instance) return
  closePanel()
  instance.chain().setMeta(PR_READING_ALLOW_META, true).setMeta('addToHistory', false).setContent(value, { emitUpdate: false }).run()
})

watch(() => [props.label, allMessages], () => {
  const instance = editor.value
  instance?.view.dispatch(instance.state.tr.setMeta('addToHistory', false))
})

// The highlights, redrawn whenever the annotations, the text or the open menu change.
const decorations = computed<PrAnnotationDecoration[]>(() => {
  const items: PrAnnotationDecoration[] = listItems.value.map((item) => {
    const entry = resolvedById.value.get(item.annotation.id)!
    return {
      id: item.annotation.id,
      from: entry.from,
      to: entry.to,
      color: item.color,
      underline: item.underline,
      description: messages.description(item.tag?.label, item.annotation.comment),
      marker: showMarkers.value ? String(item.number) : undefined,
      active: item.annotation.id === activeId.value,
    }
  })
  // The passage being annotated keeps the look of a selection while the focus is in its menu.
  const current = panel.value
  if (current?.kind === 'create' && !editorFocused.value) {
    const from = textOffsetToPos(currentIndex(), current.start, 'start')
    const to = textOffsetToPos(currentIndex(), current.end, 'end')
    if (from !== null && to !== null) items.push({ id: '__pending', from, to, pending: true })
  }
  return items
})

// Redrawing the decorations puts the browser's selection back to the editor's: only when they
// changed, and never while the mouse button is down (it would undo the click or the drag).
let drawnDecorations = ''
function drawDecorations() {
  const instance = editor.value
  if (!instance || instance.isDestroyed || pointerSelecting) return
  const key = JSON.stringify(decorations.value)
  if (key === drawnDecorations) return
  drawnDecorations = key
  setAnnotationDecorations(instance.view, decorations.value)
}

watch([decorations, editor], drawDecorations, { flush: 'post' })

watch([panel, panelMode], () => {
  void nextTick(placePanel)
}, { flush: 'post' })

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  window.addEventListener('mouseup', onPointerUp)
  if (typeof ResizeObserver !== 'undefined' && textRef.value) {
    resizeObserver = new ResizeObserver(() => placePanel())
    resizeObserver.observe(textRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('mouseup', onPointerUp)
  resizeObserver?.disconnect()
  clearTimeout(announceTimer)
  clearTimeout(pointerTimer)
  editor.value?.destroy()
})

const hintText = computed(() => props.hint ?? (props.readonly ? messages.readonlyHint : props.selectBy === 'sentence' ? messages.sentenceHint : messages.hint))

const otherAnnotations = computed(() => {
  if (panel.value?.kind !== 'view') return []
  const { id, others } = panel.value
  return others.filter(other => other !== id).map(other => resolvedById.value.get(other)).filter(entry => entry !== undefined)
})

defineExpose({
  editor,
  /** Puts the focus in the text. */
  focus: focusText,
  /** Goes to a highlight and opens its menu. */
  openAnnotation,
  /** The annotations whose passage is not in the text. */
  orphans,
  /** The text the offsets of the annotations count in. */
  text,
})

const swatchClass = 'pr-annotation pr-annotation-swatch pr:inline-block pr:shrink-0 pr:px-[0.2em] pr:leading-tight pr:font-semibold'
const sectionTitleClass = 'pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text)]'
</script>

<template>
  <div
    ref="rootRef"
    class="pr-annotated-text pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text)]"
    :data-select-by="selectBy"
    :data-readonly="readonly || undefined"
    @focusout="onFocusout"
  >
    <p v-if="label" :id="labelId" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">
      {{ label }}
    </p>

    <div v-if="showLegend" class="pr-annotated-text__legend pr:flex pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-3)] pr:gap-y-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)]">
      <span :id="legendId" class="pr:font-semibold">{{ messages.legend }}</span>
      <ul class="pr:m-0 pr:flex pr:list-none pr:flex-wrap pr:gap-x-[var(--pr-space-3)] pr:gap-y-[var(--pr-space-1)] pr:p-0" :aria-labelledby="legendId">
        <li v-for="tag in tags" :key="tag.value" class="pr:inline-flex pr:items-center pr:gap-[var(--pr-space-1)]">
          <mark :class="swatchClass" :data-color="tagStyles.get(tag.value)?.color" :data-underline="tagStyles.get(tag.value)?.underline" aria-hidden="true">Aa</mark>
          {{ tag.label }}
        </li>
      </ul>
    </div>

    <p :id="hintId" class="pr-annotated-text__hint pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
      {{ hintText }}
    </p>

    <div ref="textRef" class="pr-annotated-text__text pr:relative pr:min-w-0 pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)]">
      <EditorContent :editor="editor" class="pr-annotated-text__content pr-editor-content" />

      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape anywhere in the menu goes back to the text -->
      <div
        v-if="panel"
        ref="panelRef"
        class="pr-annotated-text__panel pr:absolute pr:top-0 pr:left-0 pr:z-10 pr:grid pr:w-[min(24rem,100%)] pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface-raised)] pr:p-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:shadow-[var(--pr-shadow-md)]"
        :style="panelStyle"
        role="group"
        :aria-labelledby="panelTitleId"
        tabindex="-1"
        :data-kind="panel.kind"
        @keydown="onPanelKeydown"
      >
        <p :id="panelTitleId" class="pr:m-0 pr:pe-[2.25rem] pr:font-semibold">
          <mark
            v-if="panel.kind === 'view' && activeStyle"
            :class="swatchClass"
            :data-color="activeStyle.color"
            :data-underline="activeStyle.underline"
            aria-hidden="true"
          >Aa</mark>
          {{ panelTitle }}
        </p>

        <p class="pr-annotated-text__quote pr:m-0 pr:text-[color:var(--pr-color-text-muted)] pr:break-words">
          {{ messages.quote(excerpt(panelText)) }}
        </p>

        <template v-if="panel.kind === 'create'">
          <template v-if="panelMode === 'menu'">
            <div v-if="tags.length" class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]" role="group" :aria-label="messages.legend">
              <PrButton v-for="tag in tags" :key="tag.value" variant="secondary" size="sm" :data-tag="tag.value" @click="create({ tag: tag.value })">
                <mark :class="swatchClass" :data-color="tagStyles.get(tag.value)?.color" :data-underline="tagStyles.get(tag.value)?.underline" aria-hidden="true">Aa</mark>
                {{ tag.label }}
              </PrButton>
            </div>
            <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
              <PrButton v-if="!tags.length" variant="secondary" size="sm" data-action="highlight" @click="create({})">
                {{ messages.highlight }}
              </PrButton>
              <PrButton variant="ghost" size="sm" :icon="MessageSquare" data-action="start-comment" @click="startComment">
                {{ messages.comment }}
              </PrButton>
            </div>
          </template>
          <form v-else class="pr:grid pr:gap-[var(--pr-space-2)]" @submit.prevent="saveComment">
            <PrTextarea v-model="draft" :label="messages.commentLabel" :rows="3" />
            <div class="pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-2)]">
              <PrButton variant="ghost" size="sm" @click="cancelPanelMode">
                {{ messages.cancel }}
              </PrButton>
              <PrButton variant="primary" size="sm" type="submit">
                {{ messages.save }}
              </PrButton>
            </div>
          </form>
        </template>

        <template v-else-if="activeAnnotation && activeEntry">
          <p v-if="panelMode !== 'comment'" class="pr-annotated-text__comment pr:m-0 pr:break-words pr:whitespace-pre-line" :class="activeAnnotation.comment ? '' : 'pr:text-[color:var(--pr-color-text-muted)] pr:italic'">
            {{ activeAnnotation.comment || messages.noComment }}
          </p>

          <slot name="annotation" :annotation="activeAnnotation" :number="activeEntry.number" :tag="activeStyle?.tag" :readonly="readonly" />

          <template v-if="!readonly">
            <div v-if="panelMode === 'menu'" class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
              <PrButton variant="secondary" size="sm" :icon="MessageSquare" data-action="comment" @click="startComment">
                {{ activeAnnotation?.comment ? messages.editComment : messages.addComment }}
              </PrButton>
              <PrButton v-if="tags.length" variant="secondary" size="sm" :icon="Tag" data-action="tag" @click="startTagChange">
                {{ messages.changeTag }}
              </PrButton>
              <PrButton variant="ghost" tone="danger" size="sm" :icon="Trash2" data-action="remove" @click="activeId && remove(activeId)">
                {{ messages.remove }}
              </PrButton>
            </div>

            <div v-else-if="panelMode === 'tag'" class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]" role="group" :aria-label="messages.changeTag">
              <PrButton
                v-for="tag in tags"
                :key="tag.value"
                variant="secondary"
                size="sm"
                data-tag-choice
                :aria-pressed="activeAnnotation.tag === tag.value ? 'true' : 'false'"
                @click="chooseTag(tag.value)"
              >
                <mark :class="swatchClass" :data-color="tagStyles.get(tag.value)?.color" :data-underline="tagStyles.get(tag.value)?.underline" aria-hidden="true">Aa</mark>
                {{ tag.label }}
              </PrButton>
              <PrButton variant="ghost" size="sm" data-tag-choice :aria-pressed="activeAnnotation.tag ? 'false' : 'true'" @click="chooseTag(undefined)">
                {{ messages.noTag }}
              </PrButton>
              <PrButton variant="ghost" size="sm" @click="cancelPanelMode">
                {{ messages.cancel }}
              </PrButton>
            </div>

            <form v-else class="pr:grid pr:gap-[var(--pr-space-2)]" @submit.prevent="saveComment">
              <PrTextarea v-model="draft" :label="messages.commentLabel" :rows="3" />
              <div class="pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-2)]">
                <PrButton variant="ghost" size="sm" @click="cancelPanelMode">
                  {{ messages.cancel }}
                </PrButton>
                <PrButton variant="primary" size="sm" type="submit">
                  {{ messages.save }}
                </PrButton>
              </div>
            </form>
          </template>

          <div v-if="otherAnnotations.length && panelMode === 'menu'" class="pr:grid pr:gap-[var(--pr-space-1)] pr:border-t pr:border-[var(--pr-color-border)] pr:pt-[var(--pr-space-2)]">
            <p class="pr:m-0 pr:text-[color:var(--pr-color-text-muted)]">
              {{ messages.overlapping }}
            </p>
            <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
              <PrButton
                v-for="other in otherAnnotations"
                :key="other.annotation.id"
                variant="ghost"
                size="sm"
                @click="openView(other.annotation.id, { focus: true, others: panel.kind === 'view' ? panel.others : [] })"
              >
                {{ messages.annotation(other.number, styleOf(other.annotation).tag?.label) }}
              </PrButton>
            </div>
          </div>
        </template>

        <!-- Last in the DOM, so Tab from the text reaches the actions first; shown at the top corner. -->
        <PrButton
          variant="ghost"
          size="sm"
          :icon="X"
          :label="messages.close"
          class="pr:absolute pr:top-[var(--pr-space-2)] pr:right-[var(--pr-space-2)]"
          @click="closePanel({ focusText: true })"
        />
      </div>
    </div>

    <slot v-if="slots.list" name="list" :items="listItems" :orphans="orphans" :open="openAnnotation" />
    <section v-else-if="list" class="pr-annotated-text__list pr:grid pr:gap-[var(--pr-space-2)]" :aria-labelledby="listId">
      <p :id="listId" :class="sectionTitleClass">
        {{ messages.list }}
      </p>
      <ol v-if="listItems.length" class="pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-2)] pr:p-0">
        <li v-for="item in listItems" :key="item.annotation.id" class="pr:min-w-0">
          <button
            type="button"
            class="pr-annotated-text__list-item pr:grid pr:w-full pr:min-h-[2.75rem] pr:cursor-pointer pr:gap-[var(--pr-space-1)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-2)] pr:text-start pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
            :data-active="item.annotation.id === activeId || undefined"
            @click="openAnnotation(item.annotation.id)"
          >
            <span class="pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)] pr:font-semibold">
              <mark :class="swatchClass" :data-color="item.color" :data-underline="item.underline" aria-hidden="true">{{ item.number }}</mark>
              {{ messages.annotation(item.number, item.tag?.label ?? (item.annotation.tag ? item.annotation.tag : undefined)) }}
            </span>
            <span class="pr:break-words pr:text-[color:var(--pr-color-text-muted)]">{{ messages.quote(excerpt(item.text)) }}</span>
            <span v-if="item.annotation.comment" class="pr:break-words pr:whitespace-pre-line">{{ item.annotation.comment }}</span>
          </button>
        </li>
      </ol>
      <p v-else class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
        {{ messages.empty }}
      </p>

      <template v-if="orphans.length">
        <p :class="sectionTitleClass">
          {{ messages.orphans }}
        </p>
        <p class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
          {{ messages.orphansHint }}
        </p>
        <ul class="pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-2)] pr:p-0">
          <li v-for="orphan in orphans" :key="orphan.id" class="pr-annotated-text__orphan pr:flex pr:flex-wrap pr:items-center pr:justify-between pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-dashed pr:border-[var(--pr-color-border-strong)] pr:p-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)]">
            <span class="pr:grid pr:min-w-0 pr:gap-[var(--pr-space-1)] pr:break-words">
              <span>{{ messages.quote(excerpt(orphan.quote?.exact ?? '')) }}</span>
              <span v-if="orphan.comment" class="pr:whitespace-pre-line pr:text-[color:var(--pr-color-text-muted)]">{{ orphan.comment }}</span>
            </span>
            <PrButton v-if="!readonly" variant="ghost" tone="danger" size="sm" :icon="Trash2" @click="remove(orphan.id)">
              {{ messages.remove }}
            </PrButton>
          </li>
        </ul>
      </template>
    </section>

    <p class="pr:sr-only" role="status" aria-live="polite">
      {{ announcement }}
    </p>
  </div>
</template>
