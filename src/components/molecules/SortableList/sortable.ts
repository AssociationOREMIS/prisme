import { shallowRef } from 'vue'

/** What a list gives the other lists of its group so that an item can travel between them. */
export interface SortableListHandle {
  group: () => string | undefined
  listId: () => string | number | undefined
  /** The list's `aria-label`, read out when an item arrives in it from the keyboard. */
  name: () => string | undefined
  /** The whole list, empty area included: what the pointer has to be over to drop in it. */
  element: () => HTMLElement | null
  items: () => unknown[]
  /** Most items the list takes (`max`), `undefined` without a limit. */
  max: () => number | undefined
  keyOf: (item: unknown) => string
  setItems: (items: unknown[]) => void
  emitChange: (change: PrSortableListChange<unknown>) => void
  /** Index where the dragged item would land at this height, among the other items of the list. */
  dropIndex: (clientY: number, draggedKey: string) => number
  focusHandle: (key: string) => void
  /** Grip or move button of an item's own row, never one of a list nested in it. */
  rowControl: (key: string, selector: string) => HTMLElement | undefined
  announce: (text: string) => void
}

/** Emitted by the list an item was dropped in, once the move is over (not on every step). */
export interface PrSortableListChange<T> {
  item: T
  /** `list-id` of the list the item came from, and of the one it is in now. */
  from: string | number | undefined
  to: string | number | undefined
  oldIndex: number
  newIndex: number
}

interface DragState {
  key: string
  item: unknown
  mode: 'pointer' | 'keyboard'
  origin: SortableListHandle
  originIndex: number
  current: SortableListHandle
  /** Every list of the group as it was before the move, to put them back on Escape. */
  snapshots: Map<SortableListHandle, unknown[]>
}

const groups = new Map<string, Set<SortableListHandle>>()

/** The move in progress, shared by every list on the page: only one item moves at a time. */
export const dragState = shallowRef<DragState | null>(null)

/** A full list that has just refused the item (or that the pointer is over): it shows why. */
export const refusedList = shallowRef<SortableListHandle | null>(null)

let refusedTimer: ReturnType<typeof setTimeout> | undefined

/** Show for a moment that `list` refused the item: a keyboard step, a button, a drop. */
export function flashRefused(list: SortableListHandle, duration = 2500): void {
  clearTimeout(refusedTimer)
  refusedList.value = list
  refusedTimer = setTimeout(() => {
    if (refusedList.value === list) {
      refusedList.value = null
    }
  }, duration)
}

/** Point at the full list under the pointer, or at none, while an item is dragged. */
export function markRefused(list: SortableListHandle | null): void {
  clearTimeout(refusedTimer)
  refusedList.value = list
}

/** The list has no room for the item `key` (an item already in it does not count against it). */
export function isFull(list: SortableListHandle, key: string): boolean {
  const max = list.max()
  if (max === undefined) {
    return false
  }

  return list.items().filter((item) => list.keyOf(item) !== key).length >= max
}

export function joinGroup(handle: SortableListHandle): void {
  const group = handle.group()
  if (group === undefined) {
    return
  }
  if (!groups.has(group)) {
    groups.set(group, new Set())
  }
  groups.get(group)?.add(handle)
}

export function leaveGroup(handle: SortableListHandle): void {
  for (const [name, members] of groups) {
    members.delete(handle)
    if (members.size === 0) {
      groups.delete(name)
    }
  }
  if (dragState.value?.current === handle || dragState.value?.origin === handle) {
    dragState.value = null
  }
  if (refusedList.value === handle) {
    refusedList.value = null
  }
}

/** The lists an item of this one can go to, itself included, in page order. */
export function listsInGroup(handle: SortableListHandle): SortableListHandle[] {
  const group = handle.group()
  const members = group === undefined ? [handle] : [...(groups.get(group) ?? [handle])]

  return members
    .filter((member) => member.element())
    .sort((a, b) => {
      const position = a.element()!.compareDocumentPosition(b.element()!)
      return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    })
}

export function startDrag(handle: SortableListHandle, item: unknown, mode: DragState['mode']): void {
  const key = handle.keyOf(item)
  dragState.value = {
    key,
    item,
    mode,
    origin: handle,
    originIndex: handle.items().findIndex((candidate) => handle.keyOf(candidate) === key),
    current: handle,
    snapshots: new Map(listsInGroup(handle).map((list) => [list, [...list.items()]])),
  }
}

const sameOrder = (list: SortableListHandle, a: unknown[], b: unknown[]): boolean =>
  a.length === b.length && a.every((item, index) => list.keyOf(item) === list.keyOf(b[index]))

/**
 * Put the dragged item at `index` of `target` (counted without the item itself). A full list
 * (`max`) refuses an item from another list: nothing moves and `false` comes back.
 */
export function moveTo(target: SortableListHandle, index: number): boolean {
  const state = dragState.value
  if (!state) {
    return false
  }

  const without = (list: SortableListHandle) => list.items().filter((item) => list.keyOf(item) !== state.key)

  if (target === state.current) {
    const next = without(target)
    next.splice(index, 0, state.item)
    if (!sameOrder(target, next, target.items())) {
      target.setItems(next)
    }
    return true
  }
  if (isFull(target, state.key)) {
    return false
  }

  state.current.setItems(without(state.current))
  const next = without(target)
  next.splice(index, 0, state.item)
  target.setItems(next)
  dragState.value = { ...state, current: target }
  return true
}

/** Position of the dragged item in its current list: [index, total]. */
export function currentPosition(): [number, number] {
  return dragState.value ? currentPositionOf(dragState.value) : [-1, 0]
}

export interface SortableStepMessages {
  moved: (position: number, total: number, list?: string) => string
  /** `list`: the `aria-label` of the full list. */
  full: (list?: string) => string
}

/**
 * One step up or down from the keyboard; past the ends, into the previous or next list of the
 * group. A full list (`max`) is skipped for the next one with room (`skipped`: what was said
 * about it); when none has room, the item stays where it is and `'refused'` comes back.
 */
export function step(direction: -1 | 1, messages: SortableStepMessages): { status: 'moved' | 'refused' | 'none', skipped?: string } {
  const state = dragState.value
  if (!state) {
    return { status: 'none' }
  }

  const [index, total] = currentPosition()
  const target = index + direction

  if (target >= 0 && target < total) {
    moveTo(state.current, target)
    state.current.announce(messages.moved(target + 1, total))
  } else {
    const lists = listsInGroup(state.current)
    const ahead = direction < 0
      ? lists.slice(0, lists.indexOf(state.current)).reverse()
      : lists.slice(lists.indexOf(state.current) + 1)
    if (!ahead.length) {
      return { status: 'none' }
    }
    const full = ahead[0]!
    const next = ahead.find((list) => !isFull(list, state.key))
    if (!next) {
      flashRefused(full)
      state.current.announce(messages.full(full.name()))
      return { status: 'refused' }
    }
    moveTo(next, direction < 0 ? next.items().length : 0)
    const [newIndex, newTotal] = currentPosition()
    const skipped = next === full ? undefined : messages.full(full.name())
    next.announce([skipped, messages.moved(newIndex + 1, newTotal, next.name())].filter(Boolean).join(' '))
    dragState.value?.current.focusHandle(state.key)
    return { status: 'moved', skipped }
  }

  dragState.value?.current.focusHandle(state.key)
  return { status: 'moved' }
}

/** End the move where the item is, and tell the list it landed in. */
export function finishDrag(): DragState | null {
  const state = dragState.value
  if (!state) {
    return null
  }
  dragState.value = null

  const [newIndex] = currentPositionOf(state)
  if (state.current !== state.origin || newIndex !== state.originIndex) {
    state.current.emitChange({
      item: state.item,
      from: state.origin.listId(),
      to: state.current.listId(),
      oldIndex: state.originIndex,
      newIndex,
    })
  }

  return state
}

/** Put every list back as it was before the move. */
export function cancelDrag(): DragState | null {
  const state = dragState.value
  if (!state) {
    return null
  }
  dragState.value = null

  for (const [list, items] of state.snapshots) {
    if (!sameOrder(list, items, list.items())) {
      list.setItems(items)
    }
  }

  return state
}

function currentPositionOf(state: DragState): [number, number] {
  const items = state.current.items()

  return [items.findIndex((item) => state.current.keyOf(item) === state.key), items.length]
}
