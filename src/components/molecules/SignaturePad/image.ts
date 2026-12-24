/** Turning a drawing, a photo or a typed name into the same thing: a PNG on a transparent background. */

export const PR_SIGNATURE_WIDTH = 900
export const PR_SIGNATURE_HEIGHT = 300
export const PR_SIGNATURE_INK = '#1b2a6b'

export interface PrInkBox { left: number, top: number, width: number, height: number }

/** The smallest box holding every visible pixel, `null` without any. */
export function inkBox(data: Uint8ClampedArray, width: number, height: number, minAlpha = 25): PrInkBox | null {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < minAlpha) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/**
 * Makes the paper of a photo or a scan transparent, in place: what is about as light as the paper goes,
 * the ink stays. An image already on a transparent background is left alone.
 */
export function removePaper(data: Uint8ClampedArray): void {
  const histogram = new Uint32Array(256)
  let transparent = 0
  const pixels = data.length / 4
  const luminance = (i: number) => Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) transparent++
    else histogram[luminance(i)]++
  }
  if (transparent > pixels * 0.05) return

  // The paper is the most common shade of the light half: a shadow in a corner is lighter than ink still.
  let paper = 255
  for (let shade = 128, best = 0; shade < 256; shade++) {
    if (histogram[shade] > best) {
      best = histogram[shade]
      paper = shade
    }
  }
  const clear = paper - 35
  const solid = paper - 95
  for (let i = 0; i < data.length; i += 4) {
    const opacity = Math.min(1, Math.max(0, (clear - luminance(i)) / (clear - solid)))
    data[i + 3] = Math.round(data[i + 3] * opacity)
  }
}

function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement, context: CanvasRenderingContext2D } | null {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  return context ? { canvas, context } : null
}

/** Cut to the ink and no larger than 900 x 300, as a PNG data URI. `null` when nothing is drawn. */
export function signaturePng(source: HTMLCanvasElement): string | null {
  const context = source.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  const box = inkBox(context.getImageData(0, 0, source.width, source.height).data, source.width, source.height)
  if (!box || box.width * box.height < 40) return null
  const margin = 6
  const ratio = Math.min(1, (PR_SIGNATURE_WIDTH - 2 * margin) / box.width, (PR_SIGNATURE_HEIGHT - 2 * margin) / box.height)
  const target = canvasOf(box.width * ratio + 2 * margin, box.height * ratio + 2 * margin)
  if (!target) return null
  target.context.drawImage(source, box.left, box.top, box.width, box.height, margin, margin, box.width * ratio, box.height * ratio)
  return target.canvas.toDataURL('image/png')
}

/** A photo or a scan, its paper removed. Rejects when the file is not an image the browser reads. */
export async function signatureFromFile(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file)
  try {
    const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height))
    const target = canvasOf(bitmap.width * ratio, bitmap.height * ratio)
    if (!target) return null
    const { canvas, context } = target
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    removePaper(pixels.data)
    context.putImageData(pixels, 0, 0)
    return signaturePng(canvas)
  } finally {
    bitmap.close()
  }
}

/** A typed name in the handwriting font (`fonts.css` brings Allura). */
export async function signatureFromText(text: string, fontFamily: string): Promise<string | null> {
  const written = text.trim()
  if (!written) return null
  const font = (size: number) => `${size}px ${fontFamily}`
  // The canvas does not wait for a web font: without this, the first letters come out in another one.
  await document.fonts?.load(font(120), written).catch(() => undefined)
  const target = canvasOf(2400, 400)
  if (!target) return null
  const { canvas, context } = target
  context.fillStyle = PR_SIGNATURE_INK
  context.textBaseline = 'middle'
  context.font = font(120)
  const width = context.measureText(written).width
  if (width > 2200) context.font = font(120 * 2200 / width)
  context.fillText(written, 100, 200)
  return signaturePng(canvas)
}
