<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import {
  Captions,
  CaptionsOff,
  ChevronDown,
  Download,
  MapPin,
  MapPinPlus,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from '@lucide/vue'
import { PrAlert } from '../../atoms/Alert'
import { PrButton } from '../../atoms/Button'
import { PrInput } from '../../atoms/Input'
import { PrSpinner } from '../../atoms/Spinner'
import { usePrMessages } from '../../../i18n/context'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { useFieldValue } from '../../fieldValue'
import { rootOf } from '../../rootNode'
import { usePendingDraft } from '../../pendingDraft'
import MediaMarkerForm from './MediaMarkerForm.vue'
import {
  currentSegmentIndex,
  formatMediaTime,
  highlightParts,
  isoMediaDuration,
  newMarkerId,
  PR_MEDIA_PLAYER_RATES,
  sortMediaMarkers,
  spokenMediaTime,
  type PrMediaMarker,
  type PrMediaTranscriptSegment,
} from './time'

export interface PrMediaPlayerSource {
  src: string
  /** MIME type (`video/webm`, `audio/mpeg`): the browser skips the sources it cannot play. */
  type?: string
}

export interface PrMediaPlayerTrack {
  /** Address of a WebVTT file (`.vtt`). */
  src: string
  /** Language of the track (`fr`, `en`). */
  srclang: string
  /** Name of the track in the list: « Français ». */
  label: string
  /** `subtitles` (by default) or `captions` (sounds described too, for deaf people). */
  kind?: 'subtitles' | 'captions'
  /** Shown from the start. */
  default?: boolean
}

export interface PrMediaPlayerProps {
  /** Address of the media. Or `sources`, for several formats. */
  src?: string
  sources?: PrMediaPlayerSource[]
  /** `video` (by default) or `audio` (a voice message: no picture, the captions under the controls). */
  kind?: 'video' | 'audio'
  /** Accessible name of the player: what the media is (« Mise en situation : dans la cour »). Required. */
  title: string
  /** Subtitles or captions (WebVTT). Required for a video by RGAA 4.3. */
  tracks?: PrMediaPlayerTrack[]
  /** Transcript (RGAA 4.1): a text, or passages with their times, which can be clicked to play from there. */
  transcript?: string | PrMediaTranscriptSegment[]
  /** Image shown before a video plays. */
  poster?: string
  /** Length in seconds, known by the server: shown, and markers placed on the bar, before the media loads. */
  duration?: number
  /** The markers (`v-model`), in any order: shown and sent sorted by time. */
  modelValue?: PrMediaMarker[]
  /** Markers at first, without `v-model` (a Blade form). */
  defaultValue?: PrMediaMarker[]
  /** The candidate can add markers: « Poser un repère ici ». */
  allowMarkers?: boolean
  /** Markers shown but not changed (the examiner's view). */
  readonly?: boolean
  /** Adding a marker pauses the media, to write it calmly. On by default. */
  pauseOnMarker?: boolean
  /** Native form: the markers are sent as JSON under this name (`[]` when there are none). */
  name?: string
  /** Shows a link to download the media. Off by default (an exam's document stays in the page). */
  downloadable?: boolean
  /** Search field above a transcript in passages. On by default. */
  transcriptSearch?: boolean
  /** `crossorigin` of the media, for tracks served from another domain. */
  crossorigin?: 'anonymous' | 'use-credentials'
  /**
   * Keeps the marker being written when the player goes away (a change of step), and sends it with
   * `name`. Off by default: only what was saved is kept. « Annuler » still discards.
   */
  keepDraft?: boolean
  /**
   * When the media does not load (a file gone, a format the browser cannot play, a cut connection),
   * says it above the controls, with « Réessayer ». Off by default, for an app that shows its own
   * message from the `error` event.
   */
  showError?: boolean
}

const props = withDefaults(defineProps<PrMediaPlayerProps>(), {
  src: undefined,
  sources: () => [],
  kind: 'video',
  tracks: () => [],
  transcript: undefined,
  poster: undefined,
  duration: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  allowMarkers: false,
  readonly: false,
  pauseOnMarker: true,
  name: undefined,
  downloadable: false,
  transcriptSearch: true,
  crossorigin: undefined,
  keepDraft: false,
  showError: false,
})

const emit = defineEmits<{
  'update:modelValue': [markers: PrMediaMarker[]]
  /** The markers as they would be with the one being written, as it is typed; `null` once saved or cancelled. */
  'draft': [markers: PrMediaMarker[] | null]
  /** The media does not load: the browser's reason, `null` when none of the `sources` can be played. */
  'error': [error: MediaError | null]
}>()

const messages = usePrMessages()
const uid = `pr-media-player-${useId()}`
const { message: announcement, announce } = useLiveAnnouncer()

/** Seconds skipped by the back and forward buttons, and by the arrow keys. */
const SKIP_BUTTON = 10
const SKIP_KEY = 5

if (props.kind === 'video' && props.tracks.length === 0) {
  console.warn(`[prisme] PrMediaPlayer: "${props.title}" has no subtitles (\`tracks\`): a video needs them (RGAA 4.3).`)
}
if (!props.transcript || (Array.isArray(props.transcript) && props.transcript.length === 0)) {
  console.warn(`[prisme] PrMediaPlayer: "${props.title}" has no \`transcript\`: a video or an audio needs one (RGAA 4.1).`)
}

// ---- The media element and its state -------------------------------------------------------

const media = ref<HTMLMediaElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const playing = ref(false)
const currentTime = ref(0)
const mediaDuration = ref(0)
const volume = ref(1)
const muted = ref(false)
const rate = ref(1)
const isFullscreen = ref(false)
const canFullscreen = ref(false)

const totalTime = computed(() => (mediaDuration.value > 0 ? mediaDuration.value : props.duration && props.duration > 0 ? props.duration : 0))
const spoken = (seconds: number) => spokenMediaTime(seconds, messages)
const positionText = computed(() => messages.mediaPlayer.position(spoken(currentTime.value), spoken(totalTime.value)))
const timeText = computed(() => `${formatMediaTime(currentTime.value)} / ${formatMediaTime(totalTime.value)}`)
// The slider moves by whole seconds: a screen reader on it is told the position once a second at most.
const sliderValue = computed(() => Math.floor(currentTime.value))
const downloadHref = computed(() => props.src ?? props.sources[0]?.src)

function syncTime() {
  if (media.value) currentTime.value = media.value.currentTime || 0
}
function syncDuration() {
  const value = media.value?.duration
  mediaDuration.value = value !== undefined && Number.isFinite(value) ? value : 0
}
function syncVolume() {
  if (!media.value) return
  volume.value = media.value.volume
  muted.value = media.value.muted
}

function play() {
  const element = media.value
  if (!element) return
  // A refused play (no media, a browser rule) leaves the button on « Lecture »: nothing to report here.
  const result = element.play() as Promise<void> | undefined
  result?.catch(() => {})
}
function pause() {
  media.value?.pause()
}
function togglePlay() {
  if (playing.value) pause()
  else play()
}

/** Moves the playback to `seconds`, kept within the media. */
function seek(seconds: number) {
  const max = totalTime.value > 0 ? totalTime.value : Number.POSITIVE_INFINITY
  const time = Math.min(Math.max(0, seconds), max)
  if (media.value) media.value.currentTime = time
  currentTime.value = time
}
function skip(delta: number) {
  seek((media.value?.currentTime ?? currentTime.value) + delta)
}

function setVolume(value: number) {
  const next = Math.min(1, Math.max(0, Math.round(value * 100) / 100))
  volume.value = next
  if (!media.value) return
  media.value.volume = next
  if (next > 0 && media.value.muted) media.value.muted = false
}
function toggleMute() {
  muted.value = !muted.value
  if (media.value) media.value.muted = muted.value
}
function setRate(value: number) {
  rate.value = value
  if (media.value) media.value.playbackRate = value
}
const rateFormat = computed(() => new Intl.NumberFormat(messages.locale, { maximumFractionDigits: 2 }))
const rateLabel = (value: number) => messages.mediaPlayer.speedValue(rateFormat.value.format(value))

// ---- Loading and failure ---------------------------------------------------------------------

const failed = ref(false)
const buffering = ref(false)
let bufferingTimer: ReturnType<typeof setTimeout> | undefined

/** The media waits for its data. Shown after a moment: a jump in a loaded video waits a few ms too. */
function onWaiting() {
  clearTimeout(bufferingTimer)
  bufferingTimer = setTimeout(() => {
    buffering.value = true
  }, 500)
}
function stopWaiting() {
  clearTimeout(bufferingTimer)
  buffering.value = false
}

function onFailure() {
  stopWaiting()
  failed.value = true
  playing.value = false
  emit('error', media.value?.error ?? null)
}
/** The browser tries the sources in order, and says nothing on the media itself when all of them failed. */
function onSourceError(index: number) {
  if (index === props.sources.length - 1) onFailure()
}
/** A new attempt, or another `src`: `load()` pauses the media without a `pause` event. */
function onLoadStart() {
  stopWaiting()
  failed.value = false
  playing.value = media.value?.paused === false
}

function retry() {
  const element = media.value
  if (!element) return
  const position = currentTime.value
  // The pressed button leaves with the message: the focus goes to « Lecture », the next thing to press.
  stage.value?.querySelector<HTMLElement>('.pr-media-player__play')?.focus()
  element.load()
  // Where the connection was cut, not the beginning.
  if (position > 0) element.currentTime = position
}

// ---- Captions --------------------------------------------------------------------------------

// The track shown, -1 for none. A video draws its captions itself (with the person's own caption
// settings); an audio has no picture, so the current cue is written under the controls.
const captionIndex = ref(props.tracks.findIndex(track => track.default))
const lastCaptionIndex = ref(Math.max(0, captionIndex.value))
const captionsOn = computed(() => captionIndex.value >= 0)
const cueText = ref('')
const trackElements: HTMLTrackElement[] = []

function setTrackElement(element: unknown, index: number) {
  if (element) trackElements[index] = element as HTMLTrackElement
}

function readCues(track: TextTrack | undefined) {
  const cues = track?.activeCues
  if (!cues) {
    cueText.value = ''
    return
  }
  const texts: string[] = []
  for (let index = 0; index < cues.length; index++) {
    const cue = cues[index] as VTTCue | undefined
    if (!cue) continue
    // getCueAsHTML drops the WebVTT tags (<v Élève 1>, <i>) and keeps their text.
    texts.push(cue.getCueAsHTML?.().textContent ?? cue.text ?? '')
  }
  cueText.value = texts.join('\n')
}

function applyTracks() {
  trackElements.forEach((element, index) => {
    const track = element?.track
    if (!track) return
    if (index !== captionIndex.value) track.mode = 'disabled'
    else track.mode = props.kind === 'video' ? 'showing' : 'hidden'
  })
  readCues(trackElements[captionIndex.value]?.track)
}

function onCueChange(index: number) {
  if (index === captionIndex.value) readCues(trackElements[index]?.track)
}

function setCaptions(index: number) {
  captionIndex.value = index
  if (index >= 0) lastCaptionIndex.value = index
}
function toggleCaptions() {
  if (props.tracks.length === 0) return
  setCaptions(captionsOn.value ? -1 : Math.min(lastCaptionIndex.value, props.tracks.length - 1))
}
watch(captionIndex, applyTracks)

// ---- Full screen -----------------------------------------------------------------------------

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

function onFullscreenChange() {
  // In a shadow root, the document only names the host.
  isFullscreen.value = stage.value !== null && rootOf(stage.value).fullscreenElement === stage.value
}
async function toggleFullscreen() {
  if (props.kind !== 'video') return
  if (document.fullscreenElement) {
    await document.exitFullscreen?.().catch(() => {})
    return
  }
  if (stage.value?.requestFullscreen && document.fullscreenEnabled) {
    // The stage, not the video: the Prisme controls and the markers on the bar stay on screen.
    await stage.value.requestFullscreen().catch(() => {})
  }
  else {
    // iPhone: only the video itself goes full screen, with the system's controls.
    (media.value as WebkitVideo | null)?.webkitEnterFullscreen?.()
  }
}

// ---- Keyboard shortcuts ----------------------------------------------------------------------

/** Space, K, the arrows, M, C and F when the focus is in the player; never in a text field. */
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
  const target = event.target as HTMLElement
  const tag = target.tagName
  const isRange = tag === 'INPUT' && (target as HTMLInputElement).type === 'range'
  if ((tag === 'INPUT' && !isRange) || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return
  // A button already answers Space and Enter itself.
  const isControl = tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY'

  switch (event.key.length === 1 ? event.key.toLowerCase() : event.key) {
    case ' ':
      if (isControl) return
      togglePlay()
      break
    case 'k':
      togglePlay()
      break
    case 'ArrowLeft':
    case 'ArrowRight':
      // The sliders move themselves with the arrows.
      if (isRange) return
      skip(event.key === 'ArrowLeft' ? -SKIP_KEY : SKIP_KEY)
      break
    case 'ArrowUp':
    case 'ArrowDown':
      if (isRange) return
      setVolume(volume.value + (event.key === 'ArrowUp' ? 0.1 : -0.1))
      break
    case 'm':
      toggleMute()
      break
    case 'c':
      if (props.tracks.length === 0) return
      toggleCaptions()
      break
    case 'f':
      if (!canFullscreen.value) return
      void toggleFullscreen()
      break
    default:
      return
  }
  event.preventDefault()
}

// ---- Markers ---------------------------------------------------------------------------------

const { value: markerValue, set: setMarkerValue } = useFieldValue<PrMediaMarker[]>(props, () => [])
const markers = computed(() => sortMediaMarkers(markerValue.value ?? []))
const canEdit = computed(() => props.allowMarkers && !props.readonly)
const showMarkers = computed(() => canEdit.value || markers.value.length > 0)
const markersJson = computed(() => JSON.stringify(((props.keepDraft && pendingMarkers.value) || markers.value).map(({ id, time, label, comment }) => ({ id, time, label: label ?? '', comment: comment ?? '' }))))
const markerPosition = (time: number) => `calc(0.5rem + (100% - 1rem) * ${Math.min(1, Math.max(0, time / totalTime.value))})`

function commit(next: PrMediaMarker[]) {
  const sorted = sortMediaMarkers(next)
  setMarkerValue(sorted)
  emit('update:modelValue', sorted)
}

interface Draft { id: string, time: number, label: string, comment: string, isNew: boolean }
const draft = ref<Draft | null>(null)
const addButton = ref<{ $el?: HTMLElement } | null>(null)
const goId = (marker: PrMediaMarker) => `${uid}-go-${marker.id}`
const editId = (marker: PrMediaMarker) => `${uid}-edit-${marker.id}`

function markerOf(current: Draft): PrMediaMarker {
  const label = current.label.trim()
  const comment = current.comment.trim()
  return { id: current.id, time: current.time, ...(label ? { label } : {}), ...(comment ? { comment } : {}) }
}
const withMarker = (marker: PrMediaMarker) => sortMediaMarkers([...markers.value.filter(item => item.id !== marker.id), marker])

const pendingMarkers = usePendingDraft(() => {
  const current = draft.value
  if (!current || !canEdit.value) return null
  const saved = markers.value.find(item => item.id === current.id)
  // The marker being edited was removed by the app: its form is gone too.
  if (!saved && !current.isNew) return null
  const marker = markerOf(current)
  if ((marker.label ?? '') === (saved?.label ?? '').trim() && (marker.comment ?? '') === (saved?.comment ?? '').trim()) return null
  return withMarker(marker)
}, {
  notify: value => emit('draft', value),
  keep: () => props.keepDraft,
  save: commit,
})

function focusById(id: string) {
  void nextTick(() => rootOf(stage.value).getElementById(id)?.focus())
}
function focusAddButton() {
  void nextTick(() => {
    const element = addButton.value?.$el
    const button = element?.tagName === 'BUTTON' ? element : element?.querySelector?.('button')
    button?.focus()
  })
}

/** Another marker is opened: the one being written is saved first, there is only one form. */
function saveBeforeAnother() {
  const current = draft.value
  if (!current || !pendingMarkers.value) return
  commit(pendingMarkers.value)
  announce(current.isNew ? messages.mediaPlayer.markerAdded(spoken(current.time)) : messages.mediaPlayer.markerSaved(spoken(current.time)))
}

function addMarker() {
  saveBeforeAnother()
  if (props.pauseOnMarker && playing.value) pause()
  const time = Math.round((media.value?.currentTime ?? currentTime.value) * 10) / 10
  draft.value = { id: newMarkerId(), time, label: '', comment: '', isNew: true }
}
function editMarker(marker: PrMediaMarker) {
  saveBeforeAnother()
  draft.value = { id: marker.id, time: marker.time, label: marker.label ?? '', comment: marker.comment ?? '', isNew: false }
}
function saveDraft() {
  const current = draft.value
  if (!current) return
  const marker = markerOf(current)
  commit(withMarker(marker))
  draft.value = null
  announce(current.isNew ? messages.mediaPlayer.markerAdded(spoken(marker.time)) : messages.mediaPlayer.markerSaved(spoken(marker.time)))
  focusById(goId(marker))
}
function cancelDraft() {
  const current = draft.value
  draft.value = null
  if (current && !current.isNew) focusById(`${uid}-edit-${current.id}`)
  else focusAddButton()
}
function removeMarker(marker: PrMediaMarker) {
  const list = markers.value
  const index = list.findIndex(item => item.id === marker.id)
  const next = list[index + 1] ?? list[index - 1]
  commit(list.filter(item => item.id !== marker.id))
  if (draft.value?.id === marker.id) draft.value = null
  announce(messages.mediaPlayer.markerRemoved(spoken(marker.time)))
  if (next) focusById(goId(next))
  else focusAddButton()
}

// ---- Transcript ------------------------------------------------------------------------------

const segments = computed<PrMediaTranscriptSegment[]>(() => (Array.isArray(props.transcript) ? [...props.transcript].sort((a, b) => a.start - b.start) : []))
const paragraphs = computed(() => (typeof props.transcript === 'string' ? props.transcript.split(/\n\s*\n/).map(text => text.trim()).filter(Boolean) : []))
const hasTranscript = computed(() => segments.value.length > 0 || paragraphs.value.length > 0)
const current = computed(() => currentSegmentIndex(segments.value, currentTime.value))
// On a narrow player, the transcript folds under the player; side by side, it is always shown.
const transcriptOpen = ref(false)
const query = ref('')
const shownSegments = computed(() => {
  const all = segments.value.map((segment, index) => ({ segment, index }))
  if (!query.value.trim()) return all
  return all.filter(({ segment }) => highlightParts(`${segment.speaker ?? ''} ${segment.text}`, query.value).some(part => part.match))
})
watch(query, (value) => {
  if (value.trim()) announce(messages.mediaPlayer.searchResults(shownSegments.value.length), 500)
})

const transcriptScroller = ref<HTMLElement | null>(null)
// Keeps the passage being played in view inside the transcript box (never the page), while the
// media plays and the person is not reading or clicking in the transcript.
watch(current, (index) => {
  const scroller = transcriptScroller.value
  if (!playing.value || index < 0 || !scroller || scroller.contains(rootOf(scroller).activeElement)) return
  const item = scroller.querySelector<HTMLElement>(`[data-segment="${index}"]`)
  if (!item) return
  const box = scroller.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  if (rect.top < box.top || rect.bottom > box.bottom) scroller.scrollTop += rect.top - box.top - 8
})

// ---- Lifecycle -------------------------------------------------------------------------------

const cueListeners: { track: TextTrack, listener: () => void }[] = []

onMounted(() => {
  const element = media.value
  if (element) {
    syncDuration()
    syncVolume()
    if (props.kind === 'video') {
      canFullscreen.value = Boolean((document.fullscreenEnabled && stage.value?.requestFullscreen) || (element as WebkitVideo).webkitEnterFullscreen)
    }
  }
  trackElements.forEach((trackElement, index) => {
    const track = trackElement?.track
    if (!track) return
    const listener = () => onCueChange(index)
    track.addEventListener('cuechange', listener)
    cueListeners.push({ track, listener })
  })
  applyTracks()
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  cueListeners.forEach(({ track, listener }) => track.removeEventListener('cuechange', listener))
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  clearTimeout(bufferingTimer)
})

defineExpose({ play, pause, seek, media })

const iconButtonClass = 'pr-media-player__control pr:shrink-0'
const selectClass = 'pr-media-player__select pr:h-11 pr:min-w-0 pr:max-w-full pr:cursor-pointer pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:pointer-coarse:text-[length:var(--pr-font-size-field)] pr:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const rangeClass = 'pr:h-6 pr:min-w-0 pr:cursor-pointer pr:accent-[var(--pr-color-primary)] pr:pointer-coarse:h-11 pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const timeButtonClass = 'pr-media-player__time-button pr:inline-flex pr:min-h-6 pr:shrink-0 pr:cursor-pointer pr:items-center pr:rounded-[var(--pr-radius-sm)] pr:border-0 pr:bg-transparent pr:px-[var(--pr-space-1)] pr:font-semibold pr:tabular-nums pr:text-[color:var(--pr-color-primary)] pr:underline-offset-4 pr:hover:underline pr:pointer-coarse:min-h-11 pr:pointer-coarse:min-w-11 pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const mutedTextClass = 'pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]'
</script>

<template>
  <div
    class="pr-media-player pr:@container pr:min-w-0 pr:text-[color:var(--pr-color-text)]"
    :class="`pr-media-player--${kind}`"
  >
    <div
      class="pr-media-player__body pr:grid pr:min-w-0 pr:gap-[var(--pr-space-4)]"
      :class="kind === 'video' && hasTranscript ? 'pr:@3xl:grid-cols-[minmax(0,3fr)_minmax(15rem,2fr)] pr:@3xl:items-start' : ''"
    >
      <div class="pr-media-player__main pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-4)]">
        <!-- The player: the media and its controls. Full screen takes this whole block, so that the
             controls and the markers on the bar stay. The shortcuts work while the focus is in it. -->
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- keyboard shortcuts of the controls inside, caught as they bubble -->
        <div
          ref="stage"
          class="pr-media-player__stage pr:grid pr:min-w-0 pr:overflow-hidden pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :class="isFullscreen ? 'pr:h-full pr:grid-rows-[minmax(0,1fr)_auto] pr:rounded-none pr:border-0' : ''"
          role="group"
          :aria-label="title"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div v-if="kind === 'video'" class="pr-media-player__screen pr:relative pr:min-h-0 pr:bg-[#000]">
            <!-- No native controls: Prisme's, named in French, 44 px, the same in every browser, with
                 the markers on the bar. A click on the picture plays or pauses, like the button. -->
            <!-- eslint-disable-next-line vuejs-accessibility/media-has-caption, vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- tracks from the `tracks` prop (warned about when missing); the click is a shortcut of the play button, which the keyboard reaches -->
            <video
              ref="media"
              class="pr-media-player__media pr:block pr:w-full pr:object-contain"
              :class="isFullscreen ? 'pr:h-full' : 'pr:aspect-video pr:h-auto'"
              :src="src"
              :poster="poster"
              :aria-label="title"
              :crossorigin="crossorigin"
              preload="metadata"
              playsinline
              :controlslist="downloadable ? undefined : 'nodownload'"
              @click="togglePlay"
              @contextmenu="downloadable ? undefined : $event.preventDefault()"
              @play="playing = true"
              @pause="playing = false; stopWaiting()"
              @ended="playing = false; stopWaiting()"
              @waiting="onWaiting"
              @playing="stopWaiting"
              @canplay="stopWaiting"
              @loadstart="onLoadStart"
              @error="onFailure"
              @timeupdate="syncTime"
              @seeked="syncTime"
              @loadedmetadata="syncDuration(); applyTracks()"
              @durationchange="syncDuration"
              @volumechange="syncVolume"
              @ratechange="rate = media?.playbackRate ?? 1"
            >
              <source v-for="(source, index) in sources" :key="source.src" :src="source.src" :type="source.type" @error="onSourceError(index)">
              <track
                v-for="(track, index) in tracks"
                :key="track.src"
                :ref="(element) => setTrackElement(element, index)"
                :src="track.src"
                :srclang="track.srclang"
                :label="track.label"
                :kind="track.kind ?? 'subtitles'"
              >
              {{ messages.mediaPlayer.unsupported }}
            </video>
            <!-- Decorative, the announcement says it. It never catches a click meant for the picture. -->
            <span v-if="buffering" class="pr-media-player__loading pr:pointer-events-none pr:absolute pr:inset-0 pr:grid pr:place-items-center pr:text-[color:var(--pr-neutral-0)]" aria-hidden="true">
              <span class="pr:grid pr:place-items-center pr:rounded-[var(--pr-radius-full)] pr:bg-[rgb(0_0_0/0.65)] pr:p-[var(--pr-space-3)]"><PrSpinner size="lg" /></span>
            </span>
          </div>
          <!-- eslint-disable-next-line vuejs-accessibility/media-has-caption -- the tracks come from the `tracks` prop -->
          <audio
            v-else
            ref="media"
            class="pr-media-player__media"
            :src="src"
            :aria-label="title"
            :crossorigin="crossorigin"
            preload="metadata"
            :controlslist="downloadable ? undefined : 'nodownload'"
            @play="playing = true"
            @pause="playing = false; stopWaiting()"
            @ended="playing = false; stopWaiting()"
            @waiting="onWaiting"
            @playing="stopWaiting"
            @canplay="stopWaiting"
            @loadstart="onLoadStart"
            @error="onFailure"
            @timeupdate="syncTime"
            @seeked="syncTime"
            @loadedmetadata="syncDuration(); applyTracks()"
            @durationchange="syncDuration"
            @volumechange="syncVolume"
            @ratechange="rate = media?.playbackRate ?? 1"
          >
            <source v-for="(source, index) in sources" :key="source.src" :src="source.src" :type="source.type" @error="onSourceError(index)">
            <track
              v-for="(track, index) in tracks"
              :key="track.src"
              :ref="(element) => setTrackElement(element, index)"
              :src="track.src"
              :srclang="track.srclang"
              :label="track.label"
              :kind="track.kind ?? 'subtitles'"
            >
            {{ messages.mediaPlayer.unsupported }}
          </audio>

          <div class="pr-media-player__controls pr:grid pr:min-w-0 pr:gap-[var(--pr-space-2)] pr:border-t pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:p-[var(--pr-space-2)] pr:sm:p-[var(--pr-space-3)]">
            <PrAlert v-if="showError && failed" class="pr-media-player__error" variant="warning" :title="messages.mediaPlayer.failed">
              <div class="pr:grid pr:justify-items-start pr:gap-[var(--pr-space-2)]">
                {{ messages.mediaPlayer.failedHint }}
                <PrButton variant="secondary" size="lg" @click="retry">{{ messages.loadFailed.retry }}</PrButton>
              </div>
            </PrAlert>
            <!-- An audio has no picture: its current caption is written here, in a box that keeps its
                 height so the controls do not jump. Not a live region: the transcript holds the text. -->
            <p
              v-if="kind === 'audio' && captionsOn"
              class="pr-media-player__cue pr:m-0 pr:min-h-[3lh] pr:whitespace-pre-line pr:rounded-[var(--pr-radius-md)] pr:bg-[var(--pr-neutral-900)] pr:px-[var(--pr-space-3)] pr:py-[var(--pr-space-2)] pr:text-center pr:text-[length:var(--pr-font-size-lg)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-neutral-0)] pr:[overflow-wrap:anywhere]"
              :lang="tracks[captionIndex]?.srclang"
            >
              {{ cueText }}
            </p>

            <div class="pr-media-player__timeline pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)_auto] pr:items-center pr:gap-x-[var(--pr-space-3)]">
              <div class="pr:relative pr:min-w-0">
                <input
                  class="pr-media-player__seek pr:block pr:w-full"
                  :class="rangeClass"
                  type="range"
                  min="0"
                  :max="Math.max(1, Math.ceil(totalTime))"
                  step="1"
                  :value="sliderValue"
                  :aria-label="messages.mediaPlayer.seek"
                  :aria-valuetext="positionText"
                  @input="seek(Number(($event.target as HTMLInputElement).value))"
                >
                <!-- The markers over the bar, each a button to its time. The list below says the same. -->
                <div
                  v-if="markers.length > 0 && totalTime > 0"
                  class="pr-media-player__bar-markers pr:relative pr:h-6 pr:pointer-coarse:h-11"
                  role="group"
                  :aria-label="messages.mediaPlayer.markersOnBar"
                >
                  <button
                    v-for="marker in markers"
                    :key="marker.id"
                    type="button"
                    class="pr-media-player__bar-marker pr:absolute pr:top-0 pr:inline-flex pr:h-full pr:w-6 pr:-translate-x-1/2 pr:cursor-pointer pr:items-start pr:justify-center pr:border-0 pr:bg-transparent pr:p-0 pr:text-[color:var(--pr-color-primary)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-0 pr:focus-visible:outline-[var(--pr-color-focus)] pr:hover:text-[color:var(--pr-color-primary-hover)]"
                    :style="{ left: markerPosition(marker.time) }"
                    :aria-label="messages.mediaPlayer.markerAt(spoken(marker.time), marker.label)"
                    :title="`${formatMediaTime(marker.time)}${marker.label ? ` ${marker.label}` : ''}`"
                    @click="seek(marker.time)"
                  >
                    <MapPin :size="18" aria-hidden="true" class="pr:shrink-0 pr:fill-[var(--pr-color-surface)]" />
                  </button>
                </div>
              </div>
              <span class="pr-media-player__time pr:self-start pr:whitespace-nowrap pr:pt-[0.125rem] pr:text-[length:var(--pr-font-size-sm)] pr:tabular-nums pr:pointer-coarse:pt-[0.75rem]" aria-hidden="true"><PrSpinner v-if="buffering && kind === 'audio'" class="pr-media-player__loading pr:me-[var(--pr-space-2)]" size="sm" />{{ timeText }}</span>
            </div>

            <div class="pr-media-player__buttons pr:flex pr:min-w-0 pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-1)]">
              <PrButton :class="iconButtonClass" variant="ghost" size="lg" :icon="RotateCcw" :label="messages.mediaPlayer.back(SKIP_BUTTON)" @click="skip(-SKIP_BUTTON)" />
              <PrButton
                :class="iconButtonClass"
                class="pr-media-player__play"
                size="lg"
                shape="round"
                :icon="playing ? Pause : Play"
                :label="playing ? messages.mediaPlayer.pause : messages.mediaPlayer.play"
                aria-keyshortcuts="Space K"
                @click="togglePlay"
              />
              <PrButton :class="iconButtonClass" variant="ghost" size="lg" :icon="RotateCw" :label="messages.mediaPlayer.forward(SKIP_BUTTON)" @click="skip(SKIP_BUTTON)" />
              <PrButton
                :class="iconButtonClass"
                class="pr-media-player__mute"
                variant="ghost"
                size="lg"
                :icon="muted || volume === 0 ? VolumeX : Volume2"
                :label="muted ? messages.mediaPlayer.unmute : messages.mediaPlayer.mute"
                aria-keyshortcuts="M"
                @click="toggleMute"
              />
              <!-- Phones have their own volume keys: the slider shows from 28rem of player up. -->
              <input
                class="pr-media-player__volume pr:hidden pr:w-24 pr:@md:block"
                :class="rangeClass"
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="muted ? 0 : volume"
                :aria-label="messages.mediaPlayer.volume"
                :aria-valuetext="messages.mediaPlayer.volumeValue(Math.round((muted ? 0 : volume) * 100))"
                @input="setVolume(Number(($event.target as HTMLInputElement).value))"
              >

              <span class="pr:ms-auto" aria-hidden="true" />

              <select
                class="pr-media-player__speed"
                :class="selectClass"
                :value="String(rate)"
                :aria-label="messages.mediaPlayer.speed"
                @change="setRate(Number(($event.target as HTMLSelectElement).value))"
              >
                <option v-for="value in PR_MEDIA_PLAYER_RATES" :key="value" :value="String(value)">{{ rateLabel(value) }}</option>
              </select>
              <template v-if="tracks.length > 0">
                <PrButton
                  :class="iconButtonClass"
                  class="pr-media-player__captions"
                  variant="ghost"
                  size="lg"
                  :icon="captionsOn ? Captions : CaptionsOff"
                  :label="messages.mediaPlayer.captions"
                  :aria-pressed="captionsOn ? 'true' : 'false'"
                  aria-keyshortcuts="C"
                  @click="toggleCaptions"
                />
                <select
                  v-if="tracks.length > 1"
                  class="pr-media-player__track"
                  :class="selectClass"
                  :value="String(captionIndex)"
                  :aria-label="messages.mediaPlayer.captionsTrack"
                  @change="setCaptions(Number(($event.target as HTMLSelectElement).value))"
                >
                  <option value="-1">{{ messages.mediaPlayer.captionsOff }}</option>
                  <option v-for="(track, index) in tracks" :key="track.src" :value="String(index)">{{ track.label }}</option>
                </select>
              </template>
              <PrButton
                v-if="kind === 'video' && canFullscreen"
                :class="iconButtonClass"
                class="pr-media-player__fullscreen"
                variant="ghost"
                size="lg"
                :icon="isFullscreen ? Minimize : Maximize"
                :label="isFullscreen ? messages.mediaPlayer.exitFullscreen : messages.mediaPlayer.fullscreen"
                aria-keyshortcuts="F"
                @click="toggleFullscreen"
              />
            </div>
          </div>
        </div>

        <div class="pr-media-player__extras pr:flex pr:min-w-0 pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-4)] pr:gap-y-[var(--pr-space-2)]">
          <details class="pr-media-player__shortcuts pr:min-w-0" :class="mutedTextClass">
            <summary class="pr:w-fit pr:cursor-pointer pr:rounded-[var(--pr-radius-sm)] pr:py-[0.125rem] pr:pointer-coarse:py-[0.625rem] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]">
              {{ messages.mediaPlayer.shortcuts }}
            </summary>
            <ul class="pr:m-0 pr:mt-[var(--pr-space-1)] pr:grid pr:gap-[var(--pr-space-1)] pr:ps-[var(--pr-space-5)]">
              <li v-for="shortcut in messages.mediaPlayer.shortcutsList" :key="shortcut">{{ shortcut }}</li>
            </ul>
          </details>
          <PrButton
            v-if="downloadable && downloadHref"
            class="pr-media-player__download"
            variant="link"
            size="sm"
            :icon="Download"
            :href="downloadHref"
            download
          >
            {{ messages.mediaPlayer.download }}
          </PrButton>
        </div>

        <div
          v-if="showMarkers"
          class="pr-media-player__markers pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)]"
          role="group"
          :aria-labelledby="`${uid}-markers`"
        >
          <div class="pr:flex pr:min-w-0 pr:flex-wrap pr:items-center pr:justify-between pr:gap-[var(--pr-space-2)]">
            <p :id="`${uid}-markers`" class="pr-media-player__markers-title pr:m-0 pr:font-semibold">
              {{ messages.mediaPlayer.markers }}<span v-if="markers.length" class="pr:font-normal pr:text-[color:var(--pr-color-text-muted)]"> ({{ markers.length }})</span>
            </p>
            <PrButton
              v-if="canEdit"
              ref="addButton"
              class="pr-media-player__add"
              variant="secondary"
              size="lg"
              :icon="MapPinPlus"
              :disabled="draft?.isNew === true"
              @click="addMarker"
            >
              {{ messages.mediaPlayer.addMarker }}
            </PrButton>
          </div>

          <MediaMarkerForm
            v-if="draft?.isNew"
            v-model:label="draft.label"
            v-model:comment="draft.comment"
            :title="messages.mediaPlayer.newMarker(spoken(draft.time))"
            :id-prefix="`${uid}-draft`"
            @save="saveDraft"
            @cancel="cancelDraft"
          />

          <p v-if="markers.length === 0 && !draft" class="pr:m-0" :class="mutedTextClass">{{ messages.mediaPlayer.noMarkers }}</p>
          <ol v-else-if="markers.length > 0" class="pr-media-player__marker-list pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-2)] pr:p-0">
            <li
              v-for="marker in markers"
              :key="marker.id"
              class="pr-media-player__marker pr:min-w-0"
            >
              <MediaMarkerForm
                v-if="draft && !draft.isNew && draft.id === marker.id"
                v-model:label="draft.label"
                v-model:comment="draft.comment"
                :title="messages.mediaPlayer.editMarker(spoken(marker.time))"
                :id-prefix="`${uid}-draft`"
                @save="saveDraft"
                @cancel="cancelDraft"
              />
              <!-- A row on a wide player; on a phone, the text goes under the time and the buttons. -->
              <div v-else class="pr:grid pr:min-w-0 pr:grid-cols-[auto_minmax(0,1fr)] pr:items-start pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-2)] pr:@md:grid-cols-[auto_minmax(0,1fr)_auto]">
                <PrButton
                  :id="goId(marker)"
                  class="pr-media-player__go pr:shrink-0 pr:tabular-nums"
                  variant="secondary"
                  size="lg"
                  :icon="Play"
                  @click="seek(marker.time)"
                >
                  <span aria-hidden="true">{{ formatMediaTime(marker.time) }}</span>
                  <span class="pr:sr-only">{{ messages.mediaPlayer.goTo(spoken(marker.time)) }}</span>
                </PrButton>
                <div
                  v-if="marker.label || marker.comment"
                  class="pr:grid pr:min-w-0 pr:gap-[var(--pr-space-1)] pr:self-center"
                  :class="canEdit ? 'pr:col-span-full pr:row-start-2 pr:@md:col-span-1 pr:@md:col-start-2 pr:@md:row-start-1' : 'pr:col-start-2'"
                >
                  <p v-if="marker.label" class="pr-media-player__marker-label pr:m-0 pr:font-semibold pr:[overflow-wrap:anywhere]">{{ marker.label }}</p>
                  <p v-if="marker.comment" class="pr-media-player__marker-comment pr:m-0 pr:whitespace-pre-line pr:[overflow-wrap:anywhere]" :class="marker.label ? mutedTextClass : ''">{{ marker.comment }}</p>
                </div>
                <div v-if="canEdit" class="pr:col-start-2 pr:row-start-1 pr:flex pr:shrink-0 pr:justify-self-end pr:@md:col-start-3">
                  <PrButton :id="editId(marker)" action="edit" size="lg" :label="messages.mediaPlayer.editMarker(spoken(marker.time))" @click="editMarker(marker)" />
                  <PrButton action="delete" size="lg" :label="messages.mediaPlayer.removeMarker(spoken(marker.time))" @click="removeMarker(marker)" />
                </div>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <div
        v-if="hasTranscript"
        class="pr-media-player__transcript pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)]"
        role="group"
        :aria-labelledby="`${uid}-transcript`"
      >
        <!-- Narrow player: a button folds the transcript; wide, the title alone. -->
        <p :id="`${uid}-transcript`" class="pr:m-0 pr:hidden pr:font-semibold pr:@2xl:block">{{ messages.mediaPlayer.transcript }}</p>
        <button
          type="button"
          class="pr-media-player__transcript-toggle pr:inline-flex pr:min-h-11 pr:w-full pr:cursor-pointer pr:items-center pr:justify-between pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:bg-transparent pr:p-0 pr:text-start pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:@2xl:hidden pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :aria-expanded="transcriptOpen ? 'true' : 'false'"
          :aria-controls="`${uid}-transcript-content`"
          @click="transcriptOpen = !transcriptOpen"
        >
          <span>{{ transcriptOpen ? messages.mediaPlayer.hideTranscript : messages.mediaPlayer.showTranscript }}</span>
          <ChevronDown :size="20" aria-hidden="true" class="pr:shrink-0 pr:motion-safe:transition-transform" :class="transcriptOpen ? 'pr:rotate-180' : ''" />
        </button>

        <div
          :id="`${uid}-transcript-content`"
          class="pr-media-player__transcript-content pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:@2xl:grid"
          :class="transcriptOpen ? 'pr:grid' : 'pr:hidden'"
        >
          <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- keeps Enter in the search from sending the app's form -->
          <div v-if="segments.length > 0 && transcriptSearch" @keydown.enter.prevent>
            <PrInput
              v-model="query"
              class="pr-media-player__search"
              type="search"
              :label="messages.mediaPlayer.searchTranscript"
              autocomplete="off"
            />
          </div>

          <!-- A box that scrolls by itself, reachable from the keyboard (tabindex) to scroll a plain text. -->
          <div
            ref="transcriptScroller"
            class="pr-media-player__transcript-scroll pr:max-h-[24rem] pr:min-w-0 pr:overflow-y-auto pr:rounded-[var(--pr-radius-md)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
            :class="kind === 'video' ? 'pr:@3xl:max-h-[min(32rem,70vh)]' : ''"
            tabindex="0"
            role="region"
            :aria-label="messages.mediaPlayer.transcript"
          >
            <ol v-if="segments.length > 0" class="pr-media-player__segments pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-1)] pr:p-0">
              <li
                v-for="{ segment, index } in shownSegments"
                :key="index"
                class="pr-media-player__segment pr:flex pr:min-w-0 pr:items-start pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border-s-4 pr:px-[var(--pr-space-2)] pr:py-[var(--pr-space-1)]"
                :class="index === current ? 'pr-media-player__segment--current pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-primary-soft)]' : 'pr:border-transparent'"
                :data-segment="index"
                :aria-current="index === current ? 'true' : undefined"
              >
                <button
                  type="button"
                  :class="timeButtonClass"
                  @click="seek(segment.start)"
                >
                  <time :datetime="isoMediaDuration(segment.start)" aria-hidden="true">{{ formatMediaTime(segment.start) }}</time>
                  <span class="pr:sr-only">{{ messages.mediaPlayer.goTo(spoken(segment.start)) }}</span>
                </button>
                <p class="pr:m-0 pr:min-w-0 pr:flex-1 pr:py-[0.125rem] pr:[overflow-wrap:anywhere] pr:pointer-coarse:py-[0.625rem]">
                  <span v-if="index === current" class="pr:sr-only">{{ `${messages.mediaPlayer.currentPassage} ` }}</span>
                  <template v-if="segment.speaker">
                    <strong><template v-for="(part, partIndex) in highlightParts(segment.speaker, query)" :key="partIndex"><mark v-if="part.match" class="pr:rounded-[var(--pr-radius-xs)] pr:bg-[var(--pr-color-warning-soft)] pr:text-[color:inherit]">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template></strong>{{ ' : ' }}
                  </template>
                  <template v-for="(part, partIndex) in highlightParts(segment.text, query)" :key="partIndex"><mark v-if="part.match" class="pr:rounded-[var(--pr-radius-xs)] pr:bg-[var(--pr-color-warning-soft)] pr:text-[color:inherit]">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template>
                </p>
              </li>
            </ol>
            <template v-else>
              <p v-for="(paragraph, index) in paragraphs" :key="index" class="pr:m-0 pr:mb-[var(--pr-space-3)] pr:whitespace-pre-line pr:[overflow-wrap:anywhere] pr:last:mb-0">{{ paragraph }}</p>
            </template>
            <p v-if="segments.length > 0 && shownSegments.length === 0" class="pr:m-0" :class="mutedTextClass">{{ messages.mediaPlayer.searchResults(0) }}</p>
          </div>
        </div>
      </div>
    </div>

    <input v-if="name" type="hidden" :name="name" :value="markersJson">
    <p class="pr:sr-only" role="status">{{ announcement }}</p>
    <!-- Its own region: emptied when the wait ends, without erasing the announcement of a marker or a search. -->
    <p class="pr:sr-only" role="status">{{ buffering ? messages.common.loading : '' }}</p>
  </div>
</template>
