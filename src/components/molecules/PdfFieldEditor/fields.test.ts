import { describe, expect, it } from 'vitest'
import { defaultFieldSize, normalizePdfFields, recipientColor, recipientsWithoutSignature, sortPdfFields, type PrPdfField } from './fields'

const field = (patch: Partial<PrPdfField>): PrPdfField => ({ id: 'a', type: 'signature', page: 1, x: 10, y: 10, width: 30, height: 7, ...patch })

describe('normalizePdfFields', () => {
  it('drops what is not a field and keeps the others inside their page', () => {
    const fields = normalizePdfFields([null, 'x', { type: 'script' }, field({ x: 95, y: -4, page: 0 }), { type: 'date', page: '3' }])

    expect(fields).toHaveLength(2)
    expect(fields[0]).toMatchObject({ x: 70, y: 0, width: 30, page: 1, required: true })
    expect(fields[1]).toMatchObject({ type: 'date', page: 3, width: 1.5, height: 1.5 })
    expect(fields[1].id).not.toBe('')
  })

  it('reads anything but a list as no field', () => {
    expect(normalizePdfFields('[]')).toEqual([])
    expect(normalizePdfFields(undefined)).toEqual([])
  })

  it('keeps an optional field optional', () => {
    expect(normalizePdfFields([field({ required: false })])[0].required).toBe(false)
  })
})

it('sorts by page, then as one reads, without touching the list', () => {
  const fields = [field({ id: 'c', page: 2, y: 1 }), field({ id: 'b', x: 50 }), field({ id: 'a' })]

  expect(sortPdfFields(fields).map(item => item.id)).toEqual(['a', 'b', 'c'])
  expect(fields[0].id).toBe('c')
})

it('gives a new field the same size on paper whatever the format of the page', () => {
  const a4 = defaultFieldSize('signature', { width: 595, height: 842 })
  const landscape = defaultFieldSize('signature', { width: 842, height: 595 })

  expect(a4).toEqual({ width: 30, height: 7 })
  expect(landscape.width * 842).toBeCloseTo(a4.width * 595, -1)
  expect(landscape.height * 595).toBeCloseTo(a4.height * 842, -1)
})

it('names the recipients who have nothing to sign, a date not being enough', () => {
  const recipients = [{ value: 'camille', label: 'Camille MARTIN' }, { value: 'alex', label: 'Alex DURAND', color: 'teal' }]
  const fields = [field({ recipient: 'camille' }), field({ id: 'b', type: 'date', recipient: 'alex' })]

  expect(recipientsWithoutSignature(fields, recipients).map(recipient => recipient.value)).toEqual(['alex'])
  expect(recipientColor(recipients, 'alex')).toBe('teal')
  expect(recipientColor(recipients, 'camille')).not.toBe(recipientColor(recipients, 'unknown'))
})
