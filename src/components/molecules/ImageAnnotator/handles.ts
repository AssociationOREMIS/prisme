import type { PrImageAnnotatorCorner } from './geometry'

/*
 * The corner handles of a selected rectangle, shared by `PrImageAnnotator` and `PrPdfFieldEditor`.
 *
 * `--pr-handle` is the side of a handle, set by the component (larger on a touch screen). On a
 * rectangle small in both directions, handles centred on the corners covered it entirely: dragging it
 * resized it. They move out (`--pr-handle-out`) so that the middle, one handle wide, always moves it.
 * `--pr-handle-spread: 0` on the rectangle keeps them on the corners, out of the way of what is around.
 * All in container units: the rectangle needs `container-type: size`.
 */
export const cornerHandles: { corner: PrImageAnnotatorCorner, class: string }[] = [
  { corner: 'nw', class: 'pr:left-0 pr:top-0 pr:cursor-nwse-resize pr:[--pr-handle-x:-1] pr:[--pr-handle-y:-1]' },
  { corner: 'ne', class: 'pr:left-full pr:top-0 pr:cursor-nesw-resize pr:[--pr-handle-x:1] pr:[--pr-handle-y:-1]' },
  { corner: 'sw', class: 'pr:left-0 pr:top-full pr:cursor-nesw-resize pr:[--pr-handle-x:-1] pr:[--pr-handle-y:1]' },
  { corner: 'se', class: 'pr:left-full pr:top-full pr:cursor-nwse-resize pr:[--pr-handle-x:1] pr:[--pr-handle-y:1]' },
]

const out = 'pr:[--pr-handle-out:calc(var(--pr-handle-spread,1)*max(0px,var(--pr-handle)_-_50cqmax))]'

export const handleClass = `${out} pr:absolute pr:grid pr:size-[var(--pr-handle)] pr:touch-none pr:place-items-center pr:translate-x-[calc(var(--pr-handle-x)*var(--pr-handle-out)_-_50%)] pr:translate-y-[calc(var(--pr-handle-y)*var(--pr-handle-out)_-_50%)]`

/** The dot stays as near the corner as its handle allows. `--pr-handle-dot` is its side. */
export const handleDotClass = 'pr:[--pr-handle-back:min(var(--pr-handle-out),(var(--pr-handle)_-_var(--pr-handle-dot))/2)] pr:block pr:size-[var(--pr-handle-dot)] pr:rounded-full pr:border-2 pr:border-solid pr:translate-x-[calc(var(--pr-handle-x)*var(--pr-handle-back)*-1)] pr:translate-y-[calc(var(--pr-handle-y)*var(--pr-handle-back)*-1)]'

/** The middle of a rectangle smaller than a finger, to move it. No size once the handles are on the corners. */
export const handleMiddleClass = `${out} pr:absolute pr:left-1/2 pr:top-1/2 pr:size-[min(var(--pr-handle),99*var(--pr-handle-out))] pr:-translate-x-1/2 pr:-translate-y-1/2`
