<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from '@lucide/vue'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist/types/src/display/api'
import { usePrMessages } from '../../../i18n/context'
import { PrAlert } from '../../atoms/Alert'
import { PrButton } from '../../atoms/Button'
import { PrSpinner } from '../../atoms/Spinner'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { clampZoom, nextZoomStep, PR_IMAGE_VIEWER_MAX_ZOOM, PR_IMAGE_VIEWER_MIN_ZOOM } from '../ImageViewer/zoom'
import { openPdf, type PrPdfSource } from './pdfjs'

/** A page as shown: cropped and turned as the PDF asks. Sizes in points (72 per inch). */
export interface PrPdfPageInfo {
  /** From 1. */
  page: number
  width: number
  height: number
}

export interface PrPdfViewerProps {
  /** The PDF: its address, a `File` picked by the user, or its bytes. */
  src?: PrPdfSource | null
  /** Name of the document for screen readers: « Convention de partenariat ». */
  label?: string
  /** Page shown, from 1. With `v-model:page`, the viewer follows it. */
  page?: number
  /** Height of the area the pages scroll in (a CSS length). */
  height?: string
  /** Column of small pages, when the viewer is wide enough (48rem) and has several pages. */
  thumbnails?: boolean
}

const props = withDefaults(defineProps<PrPdfViewerProps>(), {
  src: null,
  label: undefined,
  page: undefined,
  height: '75vh',
  thumbnails: true,
})

const emit = defineEmits<{
  'update:page': [page: number]
  /** The PDF is open: its pages and their sizes. */
  'load': [pages: PrPdfPageInfo[]]
  /** `password`: the PDF is locked. `invalid`: it is not a readable PDF, or could not be fetched. */
  'error': [reason: 'password' | 'invalid', error: unknown]
}>()

defineSlots<{
  /** Laid over each page, the whole size of it: position things in percent. */
  page?: (props: PrPdfPageInfo) => unknown
  /** Beside the number of a small page. */
  thumbnail?: (props: { page: number }) => unknown
  /** At the end of the toolbar. */
  toolbar?: () => unknown
}>()

const messages = usePrMessages()
const t = computed(() => messages.pdfViewer)
const uid = useId()
const { message: announcement, announce } = useLiveAnnouncer()

const status = ref<'idle' | 'loading' | 'ready' | 'password' | 'invalid' | 'unreachable'>('idle')
const pages = ref<PrPdfPageInfo[]>([])
const current = ref(1)
const zoom = ref(1)
/** The small page that has the keyboard focus: the only one the Tab key stops at, like the current one otherwise. */
const focusedThumbnail = ref<number | null>(null)
const available = ref(0)
/** Pages without any text (a scan): said to screen readers, which would hear nothing. */
const withoutText = ref(new Set<number>())

const scroller = ref<HTMLElement | null>(null)
const strip = ref<HTMLElement | null>(null)

const PAGE_MARGIN = 16
/** A fitted page is not blown up beyond this on a very wide screen. */
const MAX_FIT = 1.6
/** Canvas limit of phones (iOS refuses larger ones and shows nothing). */
const MAX_PIXELS = 16_000_000
const THUMBNAIL_WIDTH = 96

/** Each page fits the width on its own: one landscape page must not shrink all the others on a phone. */
function scaleOf(info: PrPdfPageInfo): number {
  const fit = available.value > 0 ? (available.value - 2 * PAGE_MARGIN) / info.width : 1
  return Math.min(Math.max(fit, 0.1), MAX_FIT) * zoom.value
}

// PDF.js objects stay out of Vue's reactivity: a proxy breaks their private fields.
let pdfjsModule: typeof import('pdfjs-dist') | undefined
let pdfTask: PDFDocumentLoadingTask | undefined
let pdf: PDFDocumentProxy | undefined
let proxies: PDFPageProxy[] = []
/** Changes with each document: what an earlier one was still doing is dropped. */
let session = 0

interface Rendering { scale: number, task?: RenderTask, cancel: () => void }
const renderings = new Map<number, Rendering>()
const near = new Set<number>()
let observer: IntersectionObserver | undefined
let stripObserver: IntersectionObserver | undefined
let resizer: ResizeObserver | undefined
let renderTimer: ReturnType<typeof setTimeout> | undefined

const pageElement = (page: number) => scroller.value?.querySelector<HTMLElement>(`[data-pr-pdf-page="${page}"]`) ?? null

function closeDocument(): void {
  session += 1
  clearTimeout(renderTimer)
  observer?.disconnect()
  stripObserver?.disconnect()
  renderings.forEach(rendering => rendering.cancel())
  renderings.clear()
  near.clear()
  proxies = []
  pdf = undefined
  void pdfTask?.destroy()
  pdfTask = undefined
}

async function open(): Promise<void> {
  closeDocument()
  const mine = session
  pages.value = []
  withoutText.value = new Set()
  current.value = 1
  // Firefox sends no blur when the focused small page goes away with its document.
  focusedThumbnail.value = null
  if (!props.src) {
    status.value = 'idle'
    return
  }
  status.value = 'loading'
  try {
    const opened = await openPdf(props.src)
    if (mine !== session) {
      void opened.task.destroy()
      return
    }
    pdfjsModule = opened.pdfjs
    pdfTask = opened.task
    const loaded = await opened.task.promise
    const all = await Promise.all(Array.from({ length: loaded.numPages }, (_, index) => loaded.getPage(index + 1)))
    if (mine !== session) return
    pdf = loaded
    proxies = all
    pages.value = all.map((proxy, index) => {
      const viewport = proxy.getViewport({ scale: 1 })
      return { page: index + 1, width: viewport.width, height: viewport.height }
    })
    status.value = 'ready'
    await nextTick()
    if (mine !== session) return
    observePages()
    if (props.page && props.page > 1) goToPage(props.page)
    announce(`${props.label ?? t.value.document}, ${t.value.pageOf(current.value, pages.value.length)}`)
    emit('load', pages.value.map(info => ({ ...info })))
  } catch (error) {
    if (mine !== session) return
    const name = (error as { name?: string } | null)?.name
    const reason = name === 'PasswordException' ? 'password' : 'invalid'
    // An address that gave no file (offline, 404, 500): the person did not pick it, and may try again.
    status.value = reason === 'invalid' && typeof props.src === 'string' && name !== 'InvalidPDFException' ? 'unreachable' : reason
    emit('error', reason, error)
  }
}

function retry(): void {
  // The button goes away with the message: the focus would be lost.
  scroller.value?.focus({ preventScroll: true })
  void open()
}

/** Only the pages on screen and the next ones are drawn: a long PDF would fill the memory of a phone. */
function observePages(): void {
  if (typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const page = Number((entry.target as HTMLElement).dataset.prPdfPage)
      if (entry.isIntersecting) {
        near.add(page)
        void draw(page)
      } else {
        near.delete(page)
        release(page)
      }
    }
  }, { root: scroller.value, rootMargin: '100% 0px' })
  scroller.value?.querySelectorAll('[data-pr-pdf-page]').forEach(element => observer?.observe(element))

  stripObserver = new IntersectionObserver((entries, self) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      self.unobserve(entry.target)
      void drawThumbnail(entry.target as HTMLElement)
    }
  }, { rootMargin: '200px' })
  strip.value?.querySelectorAll('[data-pr-pdf-thumbnail]').forEach(element => stripObserver?.observe(element))
}

function release(page: number): void {
  renderings.get(page)?.cancel()
  renderings.delete(page)
  const element = pageElement(page)
  element?.querySelector('.pr-pdf-viewer__canvas')?.replaceChildren()
  element?.querySelector('.pr-pdf-viewer__text')?.replaceChildren()
}

function newCanvas(width: number, height: number, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(width * ratio))
  canvas.height = Math.max(1, Math.floor(height * ratio))
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  return canvas
}

async function draw(page: number): Promise<void> {
  const proxy = proxies[page - 1]
  const element = pageElement(page)
  if (!proxy || !element || !pdfjsModule) return
  const scale = scaleOf(pages.value[page - 1])
  if (renderings.get(page)?.scale === scale) return
  renderings.get(page)?.cancel()

  const viewport = proxy.getViewport({ scale })
  const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (viewport.width * viewport.height)))
  // A new canvas each time, put in place once drawn: the page never flashes white while zooming.
  const canvas = newCanvas(viewport.width, viewport.height, ratio)
  let cancelled = false
  const task = proxy.render({ canvas, viewport, transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0] })
  const textHost = element.querySelector<HTMLElement>('.pr-pdf-viewer__text')
  let textLayer: { cancel: () => void } | undefined
  renderings.set(page, {
    scale,
    task,
    cancel: () => {
      cancelled = true
      task.cancel()
      textLayer?.cancel()
    },
  })

  try {
    await task.promise
    if (cancelled) return
    element.querySelector('.pr-pdf-viewer__canvas')?.replaceChildren(canvas)
    // The text follows the zoom through --total-scale-factor: written once per visit of the page.
    if (textHost && !textHost.childElementCount) {
      const content = await proxy.getTextContent()
      if (cancelled) return
      if (!content.items.some(item => 'str' in item && item.str.trim())) {
        withoutText.value = new Set([...withoutText.value, page])
        return
      }
      const layer = new pdfjsModule.TextLayer({ textContentSource: content, container: textHost, viewport })
      textLayer = layer
      await layer.render()
    }
  } catch (error) {
    if (!cancelled) console.warn(`[prisme] PrPdfViewer: page ${page} could not be drawn.`, error)
  }
}

async function drawThumbnail(element: HTMLElement): Promise<void> {
  const proxy = proxies[Number(element.dataset.prPdfThumbnail) - 1]
  if (!proxy) return
  const viewport = proxy.getViewport({ scale: THUMBNAIL_WIDTH / proxy.getViewport({ scale: 1 }).width })
  const ratio = window.devicePixelRatio || 1
  const canvas = newCanvas(viewport.width, viewport.height, ratio)
  try {
    await proxy.render({ canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0] }).promise
    element.replaceChildren(canvas)
  } catch {
    // The document was closed meanwhile: its number is still there.
  }
}

// Zooming or resizing stretches what is drawn at once, then draws it sharp when it stops.
watch([available, zoom], () => {
  clearTimeout(renderTimer)
  renderTimer = setTimeout(() => near.forEach(page => void draw(page)), 150)
}, { flush: 'post' })

function setPage(page: number): void {
  if (page === current.value) return
  current.value = page
  emit('update:page', page)
}

function onScroll(): void {
  const box = scroller.value
  if (!box) return
  const middle = box.getBoundingClientRect().top + box.clientHeight / 2
  const found = pages.value.find(info => (pageElement(info.page)?.getBoundingClientRect().bottom ?? 0) >= middle)
  if (found) setPage(found.page)
}

function goToPage(page: number): void {
  const target = Math.min(Math.max(1, Math.round(page) || 1), Math.max(1, pages.value.length))
  const box = scroller.value
  const element = pageElement(target)
  if (box && element) {
    box.scrollTop += element.getBoundingClientRect().top - box.getBoundingClientRect().top - PAGE_MARGIN
  }
  setPage(target)
}

/**
 * The page asked for in the viewer itself, said to screen readers: the focus stays on the button.
 * Not for `goToPage` nor `page`: the app that turns the page moves the focus or says it its own way.
 */
function turnTo(page: number): void {
  const before = current.value
  goToPage(page)
  // Beyond the last page, or not a number: says where the person still is.
  if (pages.value.length && (current.value !== before || page !== before)) announce(t.value.pageOf(current.value, pages.value.length))
}

/** The column is one stop of the Tab key: the arrows go through it, Enter or Space turns to the page. */
function onThumbnailKeydown(event: KeyboardEvent): void {
  const items = Array.from(strip.value?.querySelectorAll<HTMLElement>('.pr-pdf-viewer__thumbnail') ?? [])
  const index = items.indexOf(event.target as HTMLElement)
  if (index < 0) return
  const next = {
    ArrowDown: Math.min(index + 1, items.length - 1),
    ArrowUp: Math.max(index - 1, 0),
    Home: 0,
    End: items.length - 1,
  }[event.key]
  if (next === undefined) return
  event.preventDefault()
  items[next]?.focus()
}

watch(() => props.page, (page) => {
  if (page !== undefined && page !== current.value && status.value === 'ready') goToPage(page)
})

/** Keeps the same spot of the document in view while the pages grow or shrink. */
function setZoom(level: number): void {
  const box = scroller.value
  const next = clampZoom(level)
  if (!box || next === zoom.value) return
  const y = (box.scrollTop + box.clientHeight / 2) / Math.max(1, box.scrollHeight)
  const x = (box.scrollLeft + box.clientWidth / 2) / Math.max(1, box.scrollWidth)
  zoom.value = next
  void nextTick(() => {
    box.scrollTop = y * box.scrollHeight - box.clientHeight / 2
    box.scrollLeft = x * box.scrollWidth - box.clientWidth / 2
  })
}

function onPageInput(event: Event): void {
  const input = event.target as HTMLInputElement
  turnTo(Number(input.value))
  input.value = String(current.value)
}

watch(() => props.src, () => void open())
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && scroller.value) {
    resizer = new ResizeObserver(() => {
      available.value = scroller.value?.clientWidth ?? 0
    })
    resizer.observe(scroller.value)
  }
  available.value = scroller.value?.clientWidth ?? 0
  void open()
})
onBeforeUnmount(() => {
  resizer?.disconnect()
  closeDocument()
})

defineExpose({
  goToPage,
  setZoom,
  /** The element of a page (its box is the page), and the one that scrolls. */
  pageElement,
  scrollElement: () => scroller.value,
  /** The document of PDF.js, for what the viewer does not do. */
  pdfDocument: () => pdf,
})

const toolClass = 'pr:inline-grid pr:size-11 pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:bg-transparent pr:p-0 pr:text-[color:var(--pr-color-text)] pr:hover:not-aria-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-50'
const pageStyle = (info: PrPdfPageInfo) => ({
  'width': `${info.width * scaleOf(info)}px`,
  'height': `${info.height * scaleOf(info)}px`,
  '--total-scale-factor': scaleOf(info),
  '--scale-round-x': '1px',
  '--scale-round-y': '1px',
})
</script>

<template>
  <div class="pr-pdf-viewer pr:relative pr:@container pr:min-w-0 pr:overflow-hidden pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)]">
    <div class="pr-pdf-viewer__toolbar pr:flex pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-4)] pr:gap-y-[var(--pr-space-1)] pr:border-b pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-2)] pr:py-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)]">
      <div class="pr:flex pr:items-center pr:gap-[var(--pr-space-1)]">
        <button type="button" :class="toolClass" :aria-label="t.previous" :aria-disabled="current <= 1 ? 'true' : undefined" @click="turnTo(current - 1)">
          <ChevronLeft :size="18" aria-hidden="true" />
        </button>
        <label :for="`pr-pdf-viewer-${uid}-page`">{{ t.page }}</label>
        <input
          :id="`pr-pdf-viewer-${uid}-page`"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          class="pr-pdf-viewer__page-input pr:h-9 pr:w-12 pr:rounded-[var(--pr-radius-sm)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:text-center pr:pointer-coarse:text-[length:var(--pr-font-size-field)] pr:text-[color:var(--pr-color-text)] pr:tabular-nums pr:focus-visible:outline-2 pr:focus-visible:outline-offset-1 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :value="current"
          @change="onPageInput"
          @keydown.enter.prevent="onPageInput"
        >
        <span v-if="pages.length || status === 'loading'" class="pr-pdf-viewer__count pr:tabular-nums">{{ t.of(pages.length) }}</span>
        <button type="button" :class="toolClass" :aria-label="t.next" :aria-disabled="current >= pages.length ? 'true' : undefined" @click="turnTo(current + 1)">
          <ChevronRight :size="18" aria-hidden="true" />
        </button>
      </div>
      <div class="pr:flex pr:items-center pr:gap-[var(--pr-space-1)]" role="group" :aria-label="t.zoom">
        <button type="button" :class="toolClass" :aria-label="t.zoomOut" :aria-disabled="zoom <= PR_IMAGE_VIEWER_MIN_ZOOM ? 'true' : undefined" @click="setZoom(nextZoomStep(zoom, -1))">
          <ZoomOut :size="18" aria-hidden="true" />
        </button>
        <button type="button" :class="[toolClass, 'pr:w-auto pr:min-w-14 pr:px-[var(--pr-space-2)] pr:tabular-nums']" :aria-label="t.fit(Math.round(zoom * 100))" @click="setZoom(1)">
          {{ Math.round(zoom * 100) }} %
        </button>
        <button type="button" :class="toolClass" :aria-label="t.zoomIn" :aria-disabled="zoom >= PR_IMAGE_VIEWER_MAX_ZOOM ? 'true' : undefined" @click="setZoom(nextZoomStep(zoom, 1))">
          <ZoomIn :size="18" aria-hidden="true" />
        </button>
      </div>
      <div v-if="$slots.toolbar" class="pr:ms-auto pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]">
        <slot name="toolbar" />
      </div>
    </div>

    <div class="pr:flex pr:min-w-0" :style="{ height }">
      <nav
        v-if="thumbnails && pages.length > 1"
        ref="strip"
        class="pr-pdf-viewer__thumbnails pr:hidden pr:w-36 pr:shrink-0 pr:overflow-y-auto pr:border-e pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-2)] pr:@min-[48rem]:block"
        :aria-label="t.thumbnails"
      >
        <button
          v-for="info in pages"
          :key="info.page"
          type="button"
          class="pr-pdf-viewer__thumbnail pr:mb-[var(--pr-space-2)] pr:grid pr:w-full pr:cursor-pointer pr:justify-items-center pr:gap-[var(--pr-space-1)] pr:rounded-[var(--pr-radius-md)] pr:border-2 pr:border-transparent pr:bg-transparent pr:p-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:aria-[current=page]:border-[var(--pr-color-primary)] pr:aria-[current=page]:font-bold pr:focus-visible:outline-2 pr:focus-visible:outline-offset-[-2px] pr:focus-visible:outline-[var(--pr-color-focus)]"
          :aria-current="info.page === current ? 'page' : undefined"
          :tabindex="info.page === (focusedThumbnail ?? current) ? 0 : -1"
          @focus="focusedThumbnail = info.page"
          @blur="focusedThumbnail = null"
          @keydown="onThumbnailKeydown"
          @click="turnTo(info.page)"
        >
          <span
            :data-pr-pdf-thumbnail="info.page"
            class="pr:block pr:bg-white pr:shadow-[0_0_0_1px_var(--pr-color-border)]"
            :style="{ width: `${THUMBNAIL_WIDTH}px`, height: `${THUMBNAIL_WIDTH * info.height / info.width}px` }"
            aria-hidden="true"
          />
          <span>{{ t.page }} {{ info.page }}</span>
          <slot name="thumbnail" :page="info.page" />
        </button>
      </nav>

      <!-- eslint-disable vuejs-accessibility/no-noninteractive-tabindex, vuejs-accessibility/no-static-element-interactions -- a scrolling area must take the focus to be scrolled from the keyboard -->
      <div
        ref="scroller"
        class="pr-pdf-viewer__scroll pr:relative pr:min-w-0 pr:flex-1 pr:overflow-auto pr:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-[-2px] pr:focus-visible:outline-[var(--pr-color-focus)]"
        role="region"
        tabindex="0"
        :aria-label="label ?? t.document"
        :aria-busy="status === 'loading' ? 'true' : undefined"
        @scroll.passive="onScroll"
      >
        <!-- eslint-enable -->
        <div v-if="status === 'loading'" class="pr:grid pr:h-full pr:place-items-center">
          <PrSpinner :aria-label="t.loading" />
        </div>
        <div v-else-if="status === 'password' || status === 'invalid'" class="pr:p-[var(--pr-space-4)]">
          <PrAlert variant="danger">{{ status === 'password' ? t.password : t.invalid }}</PrAlert>
        </div>
        <div v-else-if="status === 'unreachable'" class="pr:grid pr:justify-items-start pr:gap-[var(--pr-space-3)] pr:p-[var(--pr-space-4)]">
          <PrAlert variant="danger" class="pr:w-full">{{ t.unreachable }}</PrAlert>
          <PrButton type="button" variant="secondary" class="pr-pdf-viewer__retry" @click="retry">{{ t.retry }}</PrButton>
        </div>
        <div v-else class="pr:grid pr:w-max pr:min-w-full pr:justify-items-center pr:gap-[var(--pr-space-4)] pr:p-[var(--pr-space-4)]">
          <div
            v-for="info in pages"
            :key="info.page"
            :data-pr-pdf-page="info.page"
            class="pr-pdf-viewer__page pr:relative pr:bg-white pr:shadow-[var(--pr-shadow-md)]"
            role="group"
            :aria-label="t.pageOf(info.page, pages.length)"
            :style="pageStyle(info)"
          >
            <div class="pr-pdf-viewer__canvas pr:absolute pr:inset-0" aria-hidden="true" />
            <div class="pr-pdf-viewer__text" />
            <p v-if="withoutText.has(info.page)" class="pr:sr-only">{{ t.noText }}</p>
            <slot name="page" v-bind="info" />
          </div>
        </div>
      </div>
    </div>
    <!-- Kept in the viewer by `pr:relative` on the root: it would lengthen the page around a scrolling container. -->
    <p class="pr:sr-only" role="status">{{ announcement }}</p>
  </div>
</template>
