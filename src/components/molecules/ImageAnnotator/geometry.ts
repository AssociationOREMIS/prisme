/**
 * Geometry of `PrImageAnnotator`: every zone is a rectangle in percent of the image (0 to 100),
 * so it stays on the same spot whatever the size the image is shown at.
 */

export interface PrImageAnnotatorRect {
  /** Left edge, in percent of the image's width. */
  x: number
  /** Top edge, in percent of the image's height. */
  y: number
  width: number
  height: number
}

export interface PrImageAnnotatorZone extends PrImageAnnotatorRect {
  id: string
  /** `value` of one of the `tags`. */
  tag?: string
  comment?: string
}

export type PrImageAnnotatorCorner = 'nw' | 'ne' | 'sw' | 'se'

/** Smallest side of a zone, in percent of the image, by default. */
export const PR_IMAGE_ANNOTATOR_MIN_SIZE = 2

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Two decimals: enough for a pixel of a 10 000 px image, and short in the posted JSON. */
export const roundPercent = (value: number) => Math.round(value * 100) / 100

const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)

/** Keeps a rectangle inside the image and at least `minSize` wide and high, moving it rather than shrinking it. */
export function clampRect(rect: PrImageAnnotatorRect, minSize = PR_IMAGE_ANNOTATOR_MIN_SIZE): PrImageAnnotatorRect {
  const width = roundPercent(clamp(finite(rect.width, minSize), minSize, 100))
  const height = roundPercent(clamp(finite(rect.height, minSize), minSize, 100))
  return {
    x: roundPercent(clamp(finite(rect.x, 0), 0, 100 - width)),
    y: roundPercent(clamp(finite(rect.y, 0), 0, 100 - height)),
    width,
    height,
  }
}

/** The rectangle between two points (a drag from one corner to the other, in any direction), cut at the image's edges. */
export function rectFromPoints(a: { x: number, y: number }, b: { x: number, y: number }): PrImageAnnotatorRect {
  const left = clamp(Math.min(a.x, b.x), 0, 100)
  const top = clamp(Math.min(a.y, b.y), 0, 100)
  const right = clamp(Math.max(a.x, b.x), 0, 100)
  const bottom = clamp(Math.max(a.y, b.y), 0, 100)
  return { x: roundPercent(left), y: roundPercent(top), width: roundPercent(right - left), height: roundPercent(bottom - top) }
}

/** Moves a rectangle by `dx`, `dy` percent, stopping at the image's edges. */
export function moveRect(rect: PrImageAnnotatorRect, dx: number, dy: number): PrImageAnnotatorRect {
  return {
    ...rect,
    x: roundPercent(clamp(rect.x + dx, 0, 100 - rect.width)),
    y: roundPercent(clamp(rect.y + dy, 0, 100 - rect.height)),
  }
}

/** Grows (or shrinks, with a negative delta) the right and bottom edges, between `minSize` and the image's edges. */
export function resizeRect(rect: PrImageAnnotatorRect, dw: number, dh: number, minSize = PR_IMAGE_ANNOTATOR_MIN_SIZE): PrImageAnnotatorRect {
  return {
    ...rect,
    width: roundPercent(clamp(rect.width + dw, Math.min(minSize, rect.width), 100 - rect.x)),
    height: roundPercent(clamp(rect.height + dh, Math.min(minSize, rect.height), 100 - rect.y)),
  }
}

/** Drags one corner to `point`, the opposite corner staying in place; the zone never turns inside out nor gets smaller than `minSize`. */
export function dragCorner(rect: PrImageAnnotatorRect, corner: PrImageAnnotatorCorner, point: { x: number, y: number }, minSize = PR_IMAGE_ANNOTATOR_MIN_SIZE): PrImageAnnotatorRect {
  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.width
  let bottom = rect.y + rect.height
  if (corner === 'nw' || corner === 'sw') left = clamp(point.x, 0, right - minSize)
  else right = clamp(point.x, left + minSize, 100)
  if (corner === 'nw' || corner === 'ne') top = clamp(point.y, 0, bottom - minSize)
  else bottom = clamp(point.y, top + minSize, 100)
  return { x: roundPercent(left), y: roundPercent(top), width: roundPercent(right - left), height: roundPercent(bottom - top) }
}

/** A zone of the given size in the middle of the image, shifted a little for each zone already there so that they do not pile up. */
export function centeredRect(index: number, size = 20): PrImageAnnotatorRect {
  const shift = (index % 5) * 4
  return clampRect({ x: 50 - size / 2 + shift, y: 50 - size / 2 + shift, width: size, height: size })
}

let counter = 0
/** A fresh id for a zone, unique on the page. The app may replace it with its own when it saves. */
export function newZoneId(): string {
  counter += 1
  return `zone-${Date.now().toString(36)}-${counter}`
}

/** Zones as received from the app (a Blade attribute, old JSON): every field checked, every zone kept inside the image. */
export function normalizeZones(zones: unknown, minSize = PR_IMAGE_ANNOTATOR_MIN_SIZE): PrImageAnnotatorZone[] {
  if (!Array.isArray(zones)) return []
  return zones
    .filter((zone): zone is Record<string, unknown> => typeof zone === 'object' && zone !== null)
    .map((zone) => {
      const normalized: PrImageAnnotatorZone = {
        id: typeof zone.id === 'string' || typeof zone.id === 'number' ? String(zone.id) : newZoneId(),
        ...clampRect(zone as unknown as PrImageAnnotatorRect, minSize),
      }
      if (typeof zone.tag === 'string' && zone.tag) normalized.tag = zone.tag
      if (typeof zone.comment === 'string' && zone.comment) normalized.comment = zone.comment
      return normalized
    })
}
