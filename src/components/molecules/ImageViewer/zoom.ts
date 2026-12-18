/** Zoom bounds of `PrImageViewer`: 50 % to 400 % of the image fitted in its frame. */
export const PR_IMAGE_VIEWER_MIN_ZOOM = 0.5
export const PR_IMAGE_VIEWER_MAX_ZOOM = 4

/** The levels the buttons and the keys go through. The wheel and the fingers stop anywhere between the bounds. */
export const PR_IMAGE_VIEWER_ZOOM_STEPS = [0.5, 0.75, 1, 1.5, 2, 3, 4] as const

export function clampZoom(level: number): number {
  if (!Number.isFinite(level)) return 1
  return Math.min(PR_IMAGE_VIEWER_MAX_ZOOM, Math.max(PR_IMAGE_VIEWER_MIN_ZOOM, level))
}

/** The next level up (1) or down (-1) from `level`, which may lie between two steps after a pinch. */
export function nextZoomStep(level: number, direction: -1 | 1): number {
  const steps = direction > 0 ? PR_IMAGE_VIEWER_ZOOM_STEPS : [...PR_IMAGE_VIEWER_ZOOM_STEPS].reverse()
  const next = steps.find(step => (direction > 0 ? step > level + 0.001 : step < level - 0.001))
  return next ?? (direction > 0 ? PR_IMAGE_VIEWER_MAX_ZOOM : PR_IMAGE_VIEWER_MIN_ZOOM)
}
