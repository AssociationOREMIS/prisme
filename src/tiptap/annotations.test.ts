import { getSchema } from '@tiptap/core'
import type { Node as PmNode } from '@tiptap/pm/model'
import { StarterKit } from '@tiptap/starter-kit'
import { describe, expect, it } from 'vitest'
import {
  anchorAnnotation,
  anchorQuote,
  annotationTextIndex,
  describeTextRange,
  posToTextOffset,
  regexSentences,
  resolveAnnotations,
  sentenceRanges,
  textOffsetToPos,
  trimTextRange,
} from './annotations'

const schema = getSchema([StarterKit])

function doc(...paragraphs: Array<string | Array<string | 'br'>>): PmNode {
  return schema.nodeFromJSON({
    type: 'doc',
    content: paragraphs.map(paragraph => ({
      type: 'paragraph',
      content: (Array.isArray(paragraph) ? paragraph : [paragraph]).map(part => (part === 'br' ? { type: 'hardBreak' } : { type: 'text', text: part })),
    })),
  })
}

describe('annotationTextIndex', () => {
  it('joins the blocks with a line break, and counts a hard break as one', () => {
    const index = annotationTextIndex(doc('Bonjour.', ['Ligne un', 'br', 'ligne deux']))

    expect(index.text).toBe('Bonjour.\nLigne un\nligne deux')
  })

  it('maps text offsets to document positions and back', () => {
    const node = doc('Bonjour.', 'Au revoir.')
    const index = annotationTextIndex(node)
    const start = index.text.indexOf('revoir')
    const from = textOffsetToPos(index, start, 'start')!
    const to = textOffsetToPos(index, start + 'revoir'.length, 'end')!

    expect(node.textBetween(from, to)).toBe('revoir')
    expect(posToTextOffset(index, from)).toBe(start)
    expect(posToTextOffset(index, to, 'end')).toBe(start + 6)
  })

  it('never lands between two blocks: an offset on the separator goes to the next text, or the end of the last one', () => {
    const node = doc('Un.', 'Deux.')
    const index = annotationTextIndex(node)

    expect(node.textBetween(textOffsetToPos(index, 3, 'start')!, textOffsetToPos(index, 9, 'end')!)).toBe('Deux.')
    expect(node.textBetween(textOffsetToPos(index, 0, 'start')!, textOffsetToPos(index, 4, 'end')!)).toBe('Un.')
  })
})

describe('anchoring', () => {
  const text = 'Je me sens seul. Personne ne me parle. Je me sens seul depuis la rentrée.'

  it('finds a quote at its only place', () => {
    expect(anchorQuote(text, { exact: 'Personne ne me parle' })).toEqual({ start: 17, end: 37 })
  })

  it('tells two occurrences apart by the text around them', () => {
    const second = text.lastIndexOf('Je me sens seul')

    expect(anchorQuote(text, { exact: 'Je me sens seul', prefix: 'me parle. ', suffix: ' depuis' })).toEqual({ start: second, end: second + 15 })
    expect(anchorQuote(text, { exact: 'Je me sens seul', suffix: '. Personne' })).toEqual({ start: 0, end: 15 })
  })

  it('falls back on the position to tell occurrences apart without context', () => {
    const second = text.lastIndexOf('Je me sens seul')

    expect(anchorAnnotation(text, { id: 'a', from: second, to: second + 15, quote: { exact: 'Je me sens seul' } })).toEqual({ start: second, end: second + 15 })
  })

  it('still finds a quote whose case, spaces or apostrophes changed', () => {
    const range = anchorQuote('Il m’a dit :   « laisse-moi »', { exact: 'IL M\'A DIT : « laisse-moi »' })

    expect(range).toEqual({ start: 0, end: 29 })
  })

  it('uses the position alone when there is no quote', () => {
    expect(anchorAnnotation(text, { id: 'a', from: 3, to: 10 })).toEqual({ start: 3, end: 10 })
  })

  it('finds no passage for a missing quote or a position out of the text (an orphan)', () => {
    expect(anchorAnnotation(text, { id: 'a', from: 0, to: 5, quote: { exact: 'texte supprimé' } })).toBeNull()
    expect(anchorAnnotation(text, { id: 'b', from: 10, to: 500 })).toBeNull()
    expect(anchorAnnotation(text, { id: 'c', from: 10, to: 10 })).toBeNull()
    expect(anchorAnnotation(text, { id: 'd' })).toBeNull()
  })

  it('describes a passage with its position and its quote', () => {
    expect(describeTextRange(text, { start: 17, end: 37 }, 10)).toEqual({
      from: 17,
      to: 37,
      quote: { exact: 'Personne ne me parle', prefix: 'ens seul. ', suffix: '. Je me se' },
    })
  })

  it('trims the spaces at the ends of a selection', () => {
    expect(trimTextRange('  un mot \n', { start: 0, end: 10 })).toEqual({ start: 2, end: 8 })
  })
})

describe('resolveAnnotations', () => {
  it('anchors the annotations in the document, sorted, and lists the orphans without failing', () => {
    const node = doc('Je me sens seul.', 'Personne ne me parle.')
    const index = annotationTextIndex(node)
    const { resolved, orphans } = resolveAnnotations(index, [
      { id: 'b', quote: { exact: 'ne me parle' }, tag: 'fait' },
      { id: 'a', from: 0, to: 15 },
      { id: 'lost', quote: { exact: 'Il pleut' } },
    ])

    expect(resolved.map(item => item.annotation.id)).toEqual(['a', 'b'])
    expect(resolved.map(item => node.textBetween(item.from, item.to))).toEqual(['Je me sens seul', 'ne me parle'])
    expect(orphans.map(item => item.id)).toEqual(['lost'])
  })
})

describe('sentenceRanges', () => {
  it('cuts the text into sentences, without their spaces and never across two blocks', () => {
    const text = 'Bonjour. Comment vas-tu ?\nÇa va bien !'
    const ranges = sentenceRanges(text, 'fr')

    expect(ranges.map(range => text.slice(range.start, range.end))).toEqual(['Bonjour.', 'Comment vas-tu ?', 'Ça va bien !'])
  })

  it('cuts by the punctuation without Intl.Segmenter', () => {
    const text = 'Il est parti… Puis « Reviens ! » Rien.\nFin'
    const ranges = sentenceRanges(text, 'fr', false)

    expect(ranges.map(range => text.slice(range.start, range.end))).toEqual(['Il est parti…', 'Puis « Reviens ! »', 'Rien.', 'Fin'])
    expect(regexSentences('Sans point final')).toEqual([{ start: 0, end: 16 }])
  })
})
