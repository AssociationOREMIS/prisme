import { clampRect, newZoneId, roundPercent, type PrImageAnnotatorRect } from '../ImageAnnotator/geometry'

/**
 * The fields to fill in on a PDF, as `PrPdfFieldEditor` places them. Positions are in percent (0 to 100)
 * of the page **as it is shown**, from its top left corner: cropped (CropBox) and turned (/Rotate) as
 * the PDF asks. A server that writes on the PDF must place them on the page seen the same way.
 */
export type PrPdfFieldType = 'signature' | 'initials' | 'date' | 'name' | 'email' | 'text' | 'checkbox'

export interface PrPdfField extends PrImageAnnotatorRect {
  id: string
  type: PrPdfFieldType
  /** From 1. */
  page: number
  /** `value` of one of the `recipients`: who fills it in. */
  recipient?: string
  /** What is asked, for a text or a checkbox: « Fonction », « J'accepte le règlement ». */
  label?: string
  /** `false`: may be left empty. */
  required?: boolean
}

export interface PrPdfRecipient {
  value: string
  label: string
  /** Any CSS color, dark enough to be seen on white. One is given to each by default. */
  color?: string
}

export const PR_PDF_FIELD_TYPES: readonly PrPdfFieldType[] = ['signature', 'initials', 'date', 'name', 'email', 'text', 'checkbox']

/** Filled in by the app when signing, never typed by the person. */
export const PR_PDF_AUTOMATIC_TYPES: readonly PrPdfFieldType[] = ['date', 'name', 'email']

/** Smallest side of a field, in percent of the page. */
export const PR_PDF_FIELD_MIN_SIZE = 1.5

const COLORS = ['#1f6f8b', '#8e44ad', '#b45309', '#106b50', '#c0392b', '#3b3f8f']

/** Sizes in percent of an A4 page, portrait. */
const SIZES: Record<PrPdfFieldType, { width: number, height: number }> = {
  signature: { width: 30, height: 7 },
  initials: { width: 10, height: 5 },
  date: { width: 18, height: 3 },
  name: { width: 26, height: 3 },
  email: { width: 32, height: 3 },
  text: { width: 30, height: 3 },
  checkbox: { width: 3.4, height: 2.4 },
}

export const recipientColor = (recipients: PrPdfRecipient[], value: string | undefined): string => {
  const index = recipients.findIndex(recipient => recipient.value === value)
  return index < 0 ? '#4b5563' : recipients[index].color ?? COLORS[index % COLORS.length]
}

/** The size of a new field: the same on paper whatever the format of the page (points). */
export function defaultFieldSize(type: PrPdfFieldType, page?: { width: number, height: number }): { width: number, height: number } {
  const size = SIZES[type]
  if (!page) return { ...size }
  return {
    width: roundPercent(Math.min(90, size.width * 595 / page.width)),
    height: roundPercent(Math.min(90, size.height * 842 / page.height)),
  }
}

/** Reading order: by page, then from top to bottom and from left to right. */
export function sortPdfFields<T extends PrPdfField>(fields: T[]): T[] {
  return [...fields].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x)
}

/** Fields as received from the app (a Blade attribute, old JSON): unknown types dropped, the others kept inside their page. */
export function normalizePdfFields(fields: unknown): PrPdfField[] {
  if (!Array.isArray(fields)) return []
  return fields
    .filter((field): field is Record<string, unknown> => typeof field === 'object' && field !== null && PR_PDF_FIELD_TYPES.includes((field as PrPdfField).type))
    .map((field) => {
      const normalized: PrPdfField = {
        id: typeof field.id === 'string' || typeof field.id === 'number' ? String(field.id) : newZoneId(),
        type: field.type as PrPdfFieldType,
        page: Math.max(1, Math.floor(Number(field.page)) || 1),
        ...clampRect(field as unknown as PrImageAnnotatorRect, PR_PDF_FIELD_MIN_SIZE),
        required: field.required !== false,
      }
      if (typeof field.recipient === 'string' && field.recipient) normalized.recipient = field.recipient
      if (typeof field.label === 'string' && field.label) normalized.label = field.label
      return normalized
    })
}

/** The recipients who have nothing to sign yet. */
export function recipientsWithoutSignature(fields: PrPdfField[], recipients: PrPdfRecipient[]): PrPdfRecipient[] {
  return recipients.filter(recipient => !fields.some(field => field.type === 'signature' && field.recipient === recipient.value))
}
