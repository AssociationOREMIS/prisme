import { Extension } from '@tiptap/core'
import type { Node as PmNode } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'

/**
 * Annotations over a text that is read, never edited (`PrAnnotatedText`): highlighted passages
 * with a tag and a comment, stored apart from the document, on the model of the W3C Web
 * Annotation selectors.
 *
 * - Positions are offsets in the document's plain text (`annotationTextIndex`), a
 *   TextPositionSelector: blocks are joined by `\n`, a line break is a `\n`, images and other
 *   leaves count for nothing. A server can compare them (a found passage against an expected one)
 *   without ProseMirror.
 * - The quote (exact text, a few characters before and after) is a TextQuoteSelector: the robust
 *   anchor. A passage is found again by its quote first, the position only telling apart several
 *   occurrences; the position alone is used only without a quote.
 * - Annotations are drawn with ProseMirror decorations: the document itself never changes.
 */

/** The colors of a highlight, readable on the light and the dark theme (see `annotated-text.css`). */
export type PrAnnotationColor = 'yellow' | 'green' | 'blue' | 'purple' | 'red' | 'gray'
export const PR_ANNOTATION_COLORS: readonly PrAnnotationColor[] = ['yellow', 'green', 'blue', 'purple', 'red', 'gray']

/** The underline of a highlight: with the color, it tells the tags apart without relying on color alone. */
export type PrAnnotationUnderline = 'solid' | 'dashed' | 'dotted' | 'double' | 'wavy'
export const PR_ANNOTATION_UNDERLINES: readonly PrAnnotationUnderline[] = ['solid', 'dashed', 'dotted', 'double', 'wavy']

/** A W3C TextQuoteSelector: the exact text, and some text just before and after it. */
export interface PrAnnotationQuote {
  exact: string
  prefix?: string
  suffix?: string
}

export interface PrAnnotation {
  id: string
  /** Start of the passage, in characters of the document's text (a W3C TextPositionSelector). */
  from?: number
  /** End of the passage (excluded), in characters of the document's text. */
  to?: number
  /** The robust anchor: found again by its text first, `from` only telling apart several occurrences. */
  quote?: PrAnnotationQuote
  /** `value` of one of the tags. */
  tag?: string
  /** Overrides the color of the tag. */
  color?: PrAnnotationColor
  comment?: string
}

/** A run of text of the document: `length` characters from `offset` in the text, from `pos` in the document. */
export interface PrTextSegment {
  offset: number
  pos: number
  length: number
}

export interface PrTextIndex {
  text: string
  segments: PrTextSegment[]
}

/** A passage, in characters of the document's text. */
export interface PrTextRange {
  start: number
  end: number
}

/**
 * The document's plain text, and where each run of it sits in the document. Textblocks are
 * joined by `\n`, a hard break is a `\n`.
 */
export function annotationTextIndex(doc: PmNode): PrTextIndex {
  let text = ''
  const segments: PrTextSegment[] = []
  let started = false

  doc.descendants((node, pos) => {
    if (node.isTextblock) {
      if (started) text += '\n'
      started = true
      return true
    }
    if (node.isText) {
      const value = node.text ?? ''
      segments.push({ offset: text.length, pos, length: value.length })
      text += value
      return false
    }
    if (node.type.name === 'hardBreak') {
      text += '\n'
      return false
    }
    return true
  })

  return { text, segments }
}

/**
 * The document position of a text offset. `start` takes the first character at or after
 * `offset`, `end` the end of the last character before it: an offset on a block separator never
 * lands between two blocks.
 */
export function textOffsetToPos(index: PrTextIndex, offset: number, side: 'start' | 'end'): number | null {
  const { segments } = index
  for (const segment of segments) {
    const inside = side === 'start'
      ? offset >= segment.offset && offset < segment.offset + segment.length
      : offset > segment.offset && offset <= segment.offset + segment.length
    if (inside) return segment.pos + offset - segment.offset
  }
  if (side === 'start') {
    const next = segments.find(segment => segment.offset >= offset)
    return next ? next.pos : null
  }
  for (let i = segments.length - 1; i >= 0; i--) {
    if (segments[i].offset + segments[i].length <= offset) return segments[i].pos + segments[i].length
  }
  return null
}

/** The text offset of a document position (the nearest text, on the `side` given, outside of text). */
export function posToTextOffset(index: PrTextIndex, pos: number, side: 'start' | 'end' = 'start'): number {
  const { segments } = index
  for (const segment of segments) {
    if (pos >= segment.pos && pos <= segment.pos + segment.length) return segment.offset + pos - segment.pos
  }
  if (side === 'start') {
    const next = segments.find(segment => segment.pos > pos)
    return next ? next.offset : index.text.length
  }
  for (let i = segments.length - 1; i >= 0; i--) {
    if (segments[i].pos + segments[i].length < pos) return segments[i].offset + segments[i].length
  }
  return 0
}

/** A range without the spaces and line breaks at its ends. */
export function trimTextRange(text: string, range: PrTextRange): PrTextRange {
  let { start, end } = range
  while (start < end && /\s/.test(text[start])) start++
  while (end > start && /\s/.test(text[end - 1])) end--
  return { start, end }
}

/** How many characters of `context` the quote keeps before and after the passage. */
export const PR_ANNOTATION_QUOTE_CONTEXT = 32

/** The anchor of a passage: its position and its quote, to store with the annotation. */
export function describeTextRange(text: string, range: PrTextRange, context = PR_ANNOTATION_QUOTE_CONTEXT): Required<Pick<PrAnnotation, 'from' | 'to' | 'quote'>> {
  return {
    from: range.start,
    to: range.end,
    quote: {
      exact: text.slice(range.start, range.end),
      prefix: text.slice(Math.max(0, range.start - context), range.start),
      suffix: text.slice(range.end, range.end + context),
    },
  }
}

function occurrences(text: string, search: string): number[] {
  const result: number[] = []
  if (!search) return result
  for (let index = text.indexOf(search); index !== -1; index = text.indexOf(search, index + 1)) result.push(index)
  return result
}

function commonSuffix(a: string, b: string): number {
  let count = 0
  while (count < a.length && count < b.length && a[a.length - 1 - count] === b[b.length - 1 - count]) count++
  return count
}

function commonPrefix(a: string, b: string): number {
  let count = 0
  while (count < a.length && count < b.length && a[count] === b[count]) count++
  return count
}

/** How well a candidate fits the quote's context (0 to 2) and the position hint (0 to 0.5). */
function score(text: string, range: PrTextRange, quote: PrAnnotationQuote, hint?: number): number {
  let result = 0
  if (quote.prefix) result += commonSuffix(text.slice(Math.max(0, range.start - quote.prefix.length), range.start), quote.prefix) / quote.prefix.length
  if (quote.suffix) result += commonPrefix(text.slice(range.end, range.end + quote.suffix.length), quote.suffix) / quote.suffix.length
  if (hint !== undefined && Number.isFinite(hint)) result += 0.5 / (1 + Math.abs(range.start - hint) / 100)
  return result
}

/** Lower case, one space for any run of spaces, plain apostrophes and quotes, with the original index of each character. */
function normalize(value: string): { text: string, map: number[] } {
  let text = ''
  const map: number[] = []
  let space = false
  for (let i = 0; i < value.length; i++) {
    const char = value[i]
    if (/\s/.test(char)) {
      if (!space) {
        text += ' '
        map.push(i)
      }
      space = true
      continue
    }
    space = false
    const plain = char.replace(/[’‘`]/g, '\'').replace(/[«»“”]/g, '"').toLowerCase()
    for (const piece of plain) {
      text += piece
      map.push(i)
    }
  }
  return { text, map }
}

/** Finds a quote in the text: exactly first, then ignoring case, spaces and typographic quotes. */
export function anchorQuote(text: string, quote: PrAnnotationQuote, hint?: number): PrTextRange | null {
  const best = (ranges: PrTextRange[]) => ranges.reduce<{ range: PrTextRange, score: number } | null>((current, range) => {
    const value = score(text, range, quote, hint)
    return !current || value > current.score ? { range, score: value } : current
  }, null)?.range ?? null

  const exact = occurrences(text, quote.exact).map(start => ({ start, end: start + quote.exact.length }))
  if (exact.length) return best(exact)

  const haystack = normalize(text)
  const needle = normalize(quote.exact).text.trim()
  if (!needle) return null
  const loose = occurrences(haystack.text, needle).map(start => ({
    start: haystack.map[start],
    end: haystack.map[start + needle.length - 1] + 1,
  }))

  return best(loose)
}

/**
 * The passage of an annotation in the text: by its quote, else by its position. `null` when it
 * cannot be found (the text changed): an orphan, to report rather than to draw at random.
 */
export function anchorAnnotation(text: string, annotation: PrAnnotation): PrTextRange | null {
  if (annotation.quote?.exact) return anchorQuote(text, annotation.quote, annotation.from)

  const { from, to } = annotation
  if (typeof from === 'number' && typeof to === 'number' && Number.isInteger(from) && Number.isInteger(to)
    && from >= 0 && to > from && to <= text.length) {
    return { start: from, end: to }
  }

  return null
}

export interface PrResolvedAnnotation<T extends PrAnnotation = PrAnnotation> {
  annotation: T
  /** In characters of the text. */
  start: number
  end: number
  /** In document positions. */
  from: number
  to: number
}

/** Anchors every annotation: the ones found, sorted by position, and the orphans. */
export function resolveAnnotations<T extends PrAnnotation>(index: PrTextIndex, annotations: readonly T[]): { resolved: PrResolvedAnnotation<T>[], orphans: T[] } {
  const resolved: PrResolvedAnnotation<T>[] = []
  const orphans: T[] = []

  for (const annotation of annotations) {
    const range = anchorAnnotation(index.text, annotation)
    const from = range ? textOffsetToPos(index, range.start, 'start') : null
    const to = range ? textOffsetToPos(index, range.end, 'end') : null
    if (!range || from === null || to === null || to <= from) {
      orphans.push(annotation)
      continue
    }
    resolved.push({ annotation, start: range.start, end: range.end, from, to })
  }

  resolved.sort((a, b) => a.start - b.start || b.end - a.end)

  return { resolved, orphans }
}

type Segmenter = new (locale?: string, options?: { granularity: 'sentence' }) => { segment: (input: string) => Iterable<{ index: number, segment: string }> }

/** Sentences of one paragraph by punctuation, where `Intl.Segmenter` is missing. */
export function regexSentences(block: string): PrTextRange[] {
  const result: PrTextRange[] = []
  // The end mark, then closing quotes or brackets (a French « » keeps a space before it).
  const end = /[.!?…]+(?:[\s\u00a0\u202f]*[»”])?["’')\]]*(?=\s|$)/g
  let start = 0
  for (let match = end.exec(block); match; match = end.exec(block)) {
    const stop = match.index + match[0].length
    result.push({ start, end: stop })
    start = stop
  }
  if (start < block.length) result.push({ start, end: block.length })
  return result
}

/**
 * The sentences of the text, without their surrounding spaces, never across two blocks.
 * `Intl.Segmenter` cuts them by the rules of the language (Unicode UAX 29), the punctuation
 * where it is missing.
 */
export function sentenceRanges(text: string, locale?: string, useSegmenter = true): PrTextRange[] {
  const SegmenterClass = useSegmenter ? (Intl as unknown as { Segmenter?: Segmenter }).Segmenter : undefined
  const segmenter = SegmenterClass ? new SegmenterClass(locale, { granularity: 'sentence' }) : null
  const result: PrTextRange[] = []
  let offset = 0

  for (const block of text.split('\n')) {
    const ranges = segmenter
      ? Array.from(segmenter.segment(block), part => ({ start: part.index, end: part.index + part.segment.length }))
      : regexSentences(block)
    for (const range of ranges) {
      const trimmed = trimTextRange(block, range)
      if (trimmed.end > trimmed.start) result.push({ start: offset + trimmed.start, end: offset + trimmed.end })
    }
    offset += block.length + 1
  }

  return result
}

/** What a highlight looks like: one per annotation found, plus the passage being annotated. */
export interface PrAnnotationDecoration {
  id: string
  /** Document positions. */
  from: number
  to: number
  color?: PrAnnotationColor
  underline?: PrAnnotationUnderline
  /** Read by screen readers on the highlight (`aria-description`): its tag and comment. */
  description?: string
  /** A short visible mark after the passage (its number in the list of annotations). */
  marker?: string
  active?: boolean
  /** The passage being annotated (the menu is open on it), not a saved annotation. */
  pending?: boolean
}

export const prAnnotationsKey = new PluginKey<DecorationSet>('prAnnotations')

function buildDecorations(doc: PmNode, items: readonly PrAnnotationDecoration[]): DecorationSet {
  const decorations: Decoration[] = []
  const max = doc.content.size

  for (const item of items) {
    const from = Math.max(0, Math.min(item.from, max))
    const to = Math.max(0, Math.min(item.to, max))
    if (to <= from) continue

    if (item.pending) {
      decorations.push(Decoration.inline(from, to, { class: 'pr-annotation-pending' }, { id: item.id, kind: 'pending' }))
      continue
    }

    const attributes: Record<string, string> = {
      'nodeName': 'mark',
      'class': 'pr-annotation',
      'data-annotation-id': item.id,
      'data-color': item.color ?? 'yellow',
      'data-underline': item.underline ?? 'solid',
    }
    if (item.description) attributes['aria-description'] = item.description
    if (item.active) attributes['data-active'] = 'true'
    decorations.push(Decoration.inline(from, to, attributes, { id: item.id, kind: 'mark' }))

    if (item.marker) {
      // A widget rather than a decoration of the last character, which would cut the mark in two.
      const marker = item.marker
      decorations.push(Decoration.widget(to, () => {
        const element = document.createElement('span')
        element.className = 'pr-annotation-end'
        element.dataset.marker = marker
        element.setAttribute('aria-hidden', 'true')
        element.contentEditable = 'false'
        return element
      }, { id: item.id, kind: 'end', side: -1, key: `pr-annotation-end-${item.id}-${marker}`, ignoreSelection: true }))
    }
  }

  return DecorationSet.create(doc, decorations)
}

/** Draws the highlights given (replacing the previous ones), without touching the document or the history. */
export function setAnnotationDecorations(view: EditorView, items: readonly PrAnnotationDecoration[]): void {
  view.dispatch(view.state.tr.setMeta(prAnnotationsKey, items).setMeta('addToHistory', false))
}

/** The ids of the highlights at a document position, the shortest first. */
export function annotationsAt(view: EditorView, pos: number): string[] {
  const set = prAnnotationsKey.getState(view.state)
  if (!set) return []
  return set.find(pos, pos, spec => spec.kind === 'mark')
    .filter(decoration => decoration.from <= pos && pos <= decoration.to)
    .sort((a, b) => (a.to - a.from) - (b.to - b.from))
    .map(decoration => decoration.spec.id as string)
    .filter((id, index, ids) => ids.indexOf(id) === index)
}

/** Highlights drawn as decorations, set with `setAnnotationDecorations`. */
export const PrAnnotations = Extension.create({
  name: 'prAnnotations',

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: prAnnotationsKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            const items = tr.getMeta(prAnnotationsKey) as PrAnnotationDecoration[] | undefined
            if (items) return buildDecorations(tr.doc, items)
            return tr.docChanged ? set.map(tr.mapping, tr.doc) : set
          },
        },
        props: {
          decorations: state => prAnnotationsKey.getState(state),
        },
      }),
    ]
  },
})

/** Transaction meta that lets a document change through `PrReadingGuard` (loading another text). */
export const PR_READING_ALLOW_META = 'prReadingAllow'

const NAVIGATION_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown',
  'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape', 'ContextMenu',
])

/**
 * A text to read and select, never to change: the caret moves (arrows, Shift + arrows to
 * select), nothing is typed, pasted, cut or dropped. The editor stays `editable` for that
 * caret, which a `contenteditable="false"` text has not: without it a keyboard cannot select.
 * Any transaction that changes the document is refused, unless it carries `PR_READING_ALLOW_META`.
 */
export const PrReadingGuard = Extension.create({
  name: 'prReadingGuard',
  priority: 1000,

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('prReadingGuard'),
        filterTransaction: tr => !tr.docChanged || tr.getMeta(PR_READING_ALLOW_META) === true,
        props: {
          handlePaste: () => true,
          handleDrop: () => true,
          handleTextInput: () => true,
          handleDOMEvents: {
            beforeinput: (_view, event) => {
              event.preventDefault()
              return true
            },
            cut: (_view, event) => {
              event.preventDefault()
              return true
            },
            dragstart: (_view, event) => {
              event.preventDefault()
              return true
            },
            keydown: (_view, event) => {
              // Tab leaves the text, as in any page: no keymap of the editor (lists indent on Tab).
              if (event.key === 'Tab') return true
              if (NAVIGATION_KEYS.has(event.key)) return false
              // Shortcuts (Ctrl + C, Ctrl + F...) go to the browser, not to the editor's keymaps;
              // the ones that would edit end in a `beforeinput`, refused above.
              if (event.ctrlKey || event.metaKey || event.altKey) return true
              event.preventDefault()
              return true
            },
          },
        },
      }),
    ]
  },
})
