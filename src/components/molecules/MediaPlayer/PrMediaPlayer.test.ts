// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { prMessagesEn } from '../../../i18n/en'
import { prMessagesFr } from '../../../i18n/messages'
import { PrMediaPlayer, type PrMediaMarker, type PrMediaPlayerProps } from '.'
import {
  currentSegmentIndex,
  formatMediaTime,
  highlightParts,
  isoMediaDuration,
  sortMediaMarkers,
  spokenMediaTime,
} from './time'

describe('media times', () => {
  it('writes times as players show them', () => {
    expect(formatMediaTime(0)).toBe('0:00')
    expect(formatMediaTime(84.9)).toBe('1:24')
    expect(formatMediaTime(600)).toBe('10:00')
    expect(formatMediaTime(3723)).toBe('1:02:03')
    expect(formatMediaTime(Number.NaN)).toBe('0:00')
    expect(formatMediaTime(-5)).toBe('0:00')
  })

  it('says times in words, in French and in English', () => {
    expect(spokenMediaTime(84, prMessagesFr)).toBe('1 minute 24 secondes')
    expect(spokenMediaTime(0, prMessagesFr)).toBe('0 seconde')
    expect(spokenMediaTime(3600, prMessagesFr)).toBe('1 heure')
    expect(spokenMediaTime(7261, prMessagesFr)).toBe('2 heures 1 minute 1 seconde')
    expect(spokenMediaTime(61, prMessagesEn)).toBe('1 minute 1 second')
    expect(spokenMediaTime(0, prMessagesEn)).toBe('0 seconds')
  })

  it('writes an ISO duration for <time>', () => {
    expect(isoMediaDuration(84)).toBe('PT1M24S')
    expect(isoMediaDuration(3600)).toBe('PT1H0S')
  })

  it('sorts markers by time, keeping the order of equal times', () => {
    const markers: PrMediaMarker[] = [
      { id: 'c', time: 30 },
      { id: 'a', time: 5 },
      { id: 'b', time: 30 },
      { id: 'd', time: 0 },
    ]
    expect(sortMediaMarkers(markers).map(marker => marker.id)).toEqual(['d', 'a', 'c', 'b'])
    // The list given is left as it was.
    expect(markers[0]?.id).toBe('c')
  })

  it('finds the passage being played', () => {
    const segments = [{ start: 0, end: 2, text: 'a' }, { start: 4, text: 'b' }, { start: 8, end: 9, text: 'c' }]
    expect(currentSegmentIndex(segments, 1)).toBe(0)
    expect(currentSegmentIndex(segments, 3)).toBe(-1)
    expect(currentSegmentIndex(segments, 6)).toBe(1)
    expect(currentSegmentIndex(segments, 8.5)).toBe(2)
    expect(currentSegmentIndex(segments, 10)).toBe(-1)
    // Without `end`, until the next passage.
    expect(currentSegmentIndex([{ start: 0, text: 'a' }, { start: 5, text: 'b' }], 7)).toBe(1)
  })

  it('marks the matches of a search, case and accents ignored', () => {
    expect(highlightParts('Élève 1 : rends-moi mon téléphone', 'eleve')).toEqual([
      { text: 'Élève', match: true },
      { text: ' 1 : rends-moi mon téléphone', match: false },
    ])
    expect(highlightParts('Le TÉLÉPHONE, le téléphone', 'telephone').filter(part => part.match)).toHaveLength(2)
    expect(highlightParts('texte', '  ')).toEqual([{ text: 'texte', match: false }])
  })
})

// jsdom does not play media: play, pause and the position are played by hand.
let mediaTime = 0
let mediaPaused = true
let mediaMuted = false

beforeEach(() => {
  mediaTime = 0
  mediaPaused = true
  mediaMuted = false
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    mediaPaused = false
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    mediaPaused = true
    this.dispatchEvent(new Event('pause'))
  })
  Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
    configurable: true,
    get: () => mediaTime,
    set: (value: number) => { mediaTime = value },
  })
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get: () => mediaPaused })
  Object.defineProperty(HTMLMediaElement.prototype, 'muted', {
    configurable: true,
    get: () => mediaMuted,
    set: (value: boolean) => { mediaMuted = value },
  })
  Object.defineProperty(HTMLMediaElement.prototype, 'duration', { configurable: true, get: () => 120 })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const transcript = [
  { start: 0, end: 4, text: 'Bonjour, c’est la maman de Sam.' },
  { start: 4, end: 9, speaker: 'Élève 1', text: 'Rends-moi mon téléphone.' },
  { start: 9, text: 'Pouvez-vous me rappeler ?' },
]

function mountPlayer(props: Partial<PrMediaPlayerProps> = {}, attrs: Record<string, unknown> = {}) {
  return mount(PrMediaPlayer, {
    props: {
      src: '/media/scene.webm',
      title: 'Mise en situation',
      tracks: [{ src: '/media/scene.fr.vtt', srclang: 'fr', label: 'Français' }],
      transcript,
      ...props,
    },
    attrs,
    attachTo: document.body,
  })
}

function media(wrapper: VueWrapper) {
  return wrapper.find('video, audio').element as HTMLMediaElement
}

async function playTo(wrapper: VueWrapper, seconds: number) {
  mediaTime = seconds
  media(wrapper).dispatchEvent(new Event('timeupdate'))
  await nextTick()
}

const button = (wrapper: VueWrapper, name: string | RegExp) => {
  const found = wrapper.findAll('button').find((item) => {
    const label = item.attributes('aria-label') ?? item.text()
    return typeof name === 'string' ? label === name : name.test(label)
  })
  if (!found) throw new Error(`No button named ${String(name)}`)
  return found
}

describe('PrMediaPlayer', () => {
  it('plays and pauses from the button, without autoplay', async () => {
    const wrapper = mountPlayer()
    expect(media(wrapper).hasAttribute('autoplay')).toBe(false)
    expect(media(wrapper).getAttribute('aria-label')).toBe('Mise en situation')

    await button(wrapper, 'Lecture').trigger('click')
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce()
    await button(wrapper, 'Pause').trigger('click')
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledOnce()
    expect(button(wrapper, 'Lecture').exists()).toBe(true)
  })

  it('says the position in words on the slider', async () => {
    const wrapper = mountPlayer()
    media(wrapper).dispatchEvent(new Event('loadedmetadata'))
    await playTo(wrapper, 84)
    const seek = wrapper.find('input.pr-media-player__seek')
    expect(seek.attributes('aria-valuetext')).toBe('1 minute 24 secondes sur 2 minutes')
    expect(wrapper.find('.pr-media-player__time').text()).toBe('1:24 / 2:00')

    await seek.setValue('30')
    expect(mediaTime).toBe(30)
  })

  it('skips back and forward 10 seconds, within the media', async () => {
    const wrapper = mountPlayer()
    media(wrapper).dispatchEvent(new Event('loadedmetadata'))
    await playTo(wrapper, 5)
    await button(wrapper, 'Reculer de 10 secondes').trigger('click')
    expect(mediaTime).toBe(0)
    await playTo(wrapper, 115)
    await button(wrapper, 'Avancer de 10 secondes').trigger('click')
    expect(mediaTime).toBe(120)
  })

  describe('keyboard shortcuts', () => {
    it('plays, seeks, mutes and toggles captions from the player', async () => {
      const wrapper = mountPlayer()
      media(wrapper).dispatchEvent(new Event('loadedmetadata'))
      const stage = wrapper.find('.pr-media-player__stage')

      await stage.trigger('keydown', { key: ' ' })
      expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce()
      await stage.trigger('keydown', { key: 'k' })
      expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledOnce()

      await playTo(wrapper, 20)
      await stage.trigger('keydown', { key: 'ArrowRight' })
      expect(mediaTime).toBe(25)
      await stage.trigger('keydown', { key: 'ArrowLeft' })
      expect(mediaTime).toBe(20)

      await stage.trigger('keydown', { key: 'M' })
      expect(mediaMuted).toBe(true)
      expect(button(wrapper, 'Remettre le son').exists()).toBe(true)

      const captions = button(wrapper, 'Sous-titres')
      expect(captions.attributes('aria-pressed')).toBe('false')
      await stage.trigger('keydown', { key: 'c' })
      expect(captions.attributes('aria-pressed')).toBe('true')
    })

    it('leaves Space to a focused button, the arrows to the sliders, and keys with a modifier', async () => {
      const wrapper = mountPlayer()
      await button(wrapper, 'Couper le son').trigger('keydown', { key: ' ' })
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()

      await playTo(wrapper, 20)
      await wrapper.find('input.pr-media-player__seek').trigger('keydown', { key: 'ArrowRight' })
      expect(mediaTime).toBe(20)

      await wrapper.find('.pr-media-player__stage').trigger('keydown', { key: 'm', ctrlKey: true })
      expect(mediaMuted).toBe(false)
    })

    it('never takes the keys of a text field', async () => {
      const wrapper = mountPlayer({ allowMarkers: true })
      await button(wrapper, 'Poser un repère ici').trigger('click')
      const field = wrapper.find('.pr-media-player__marker-form input')
      for (const key of [' ', 'k', 'm', 'c', 'ArrowRight']) await field.trigger('keydown', { key })
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
      expect(mediaMuted).toBe(false)
      expect(mediaTime).toBe(0)
    })
  })

  describe('markers', () => {
    it('adds a marker at the current time, pausing the media', async () => {
      const wrapper: VueWrapper = mountPlayer({ allowMarkers: true, modelValue: [] }, { 'onUpdate:modelValue': (markers: PrMediaMarker[]) => wrapper.setProps({ modelValue: markers }) })
      await button(wrapper, 'Lecture').trigger('click')
      await playTo(wrapper, 84.34)

      await button(wrapper, 'Poser un repère ici').trigger('click')
      expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledOnce()
      const form = wrapper.find('.pr-media-player__marker-form')
      expect(form.text()).toContain('Nouveau repère à 1 minute 24 secondes')
      const label = form.find('input')
      expect(document.activeElement).toBe(label.element)

      await label.setValue('  Signal d’alerte ')
      await form.find('textarea').setValue('Le téléphone est pris de force.')
      // Enter saves the marker instead of sending the app's form.
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      label.element.dispatchEvent(enter)
      await flushPromises()
      expect(enter.defaultPrevented).toBe(true)

      const emitted = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as PrMediaMarker[]
      expect(emitted).toEqual([expect.objectContaining({ time: 84.3, label: 'Signal d’alerte', comment: 'Le téléphone est pris de force.' })])
      expect(wrapper.find('.pr-media-player__marker-list').text()).toContain('1:24')
      expect(wrapper.find('[role="status"]').exists()).toBe(true)
      await vi.waitFor(() => expect(document.activeElement?.textContent).toContain('Aller à 1 minute 24 secondes'))
    })

    it('cancels a new marker with Escape', async () => {
      const wrapper = mountPlayer({ allowMarkers: true })
      await button(wrapper, 'Poser un repère ici').trigger('click')
      await wrapper.find('.pr-media-player__marker-form input').trigger('keydown', { key: 'Escape' })
      expect(wrapper.find('.pr-media-player__marker-form').exists()).toBe(false)
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    describe('being written', () => {
      const saved: PrMediaMarker[] = [{ id: 'm1', time: 10, label: 'Avant' }]
      // Heard by listeners: test-utils forgets the events of a component once it is unmounted.
      function heard() {
        const updates: PrMediaMarker[][] = []
        const drafts: (PrMediaMarker[] | null)[] = []
        const listeners = { 'onUpdate:modelValue': (value: PrMediaMarker[]) => updates.push(value), 'onDraft': (value: PrMediaMarker[] | null) => drafts.push(value) }
        return { updates, drafts, listeners }
      }
      async function write(wrapper: VueWrapper, comment: string) {
        await button(wrapper, 'Poser un repère ici').trigger('click')
        await wrapper.find('.pr-media-player__marker-form textarea').setValue(comment)
      }

      it('is told as it is typed, then `null` once cancelled', async () => {
        const { updates, drafts, listeners } = heard()
        const wrapper = mountPlayer({ allowMarkers: true, keepDraft: true, modelValue: saved }, listeners)
        await write(wrapper, 'Il hésite')
        expect(drafts.at(-1)).toEqual([expect.objectContaining({ comment: 'Il hésite' }), saved[0]])
        await button(wrapper, 'Annuler').trigger('click')
        expect(drafts.at(-1)).toBeNull()
        wrapper.unmount()
        expect(updates).toEqual([])
      })

      it('says nothing for a form left as it was', async () => {
        const { updates, drafts, listeners } = heard()
        const wrapper = mountPlayer({ allowMarkers: true, keepDraft: true, modelValue: saved }, listeners)
        await button(wrapper, 'Modifier le repère à 10 secondes').trigger('click')
        await button(wrapper, 'Poser un repère ici').trigger('click')
        wrapper.unmount()
        expect(drafts).toEqual([])
        expect(updates).toEqual([])
      })

      it('goes away with the player, unless `keepDraft`', async () => {
        const dropped = heard()
        const first = mountPlayer({ allowMarkers: true, modelValue: [] }, dropped.listeners)
        await write(first, 'Perdu')
        first.unmount()
        expect(dropped.updates).toEqual([])
        expect(dropped.drafts.at(-1)).toBeNull()

        const kept = heard()
        const second = mountPlayer({ allowMarkers: true, keepDraft: true, name: 'markers', modelValue: [] }, kept.listeners)
        await write(second, 'Gardé')
        expect(JSON.parse(second.find('input[name="markers"]').attributes('value') ?? '')).toEqual([expect.objectContaining({ comment: 'Gardé' })])
        second.unmount()
        expect(kept.updates).toEqual([[expect.objectContaining({ comment: 'Gardé' })]])
        expect(kept.drafts.at(-1)).toBeNull()
      })

      it('is saved when another marker is opened', async () => {
        const wrapper = mountPlayer({ allowMarkers: true, defaultValue: saved })
        await playTo(wrapper, 30)
        await write(wrapper, 'Il hésite')
        await button(wrapper, 'Modifier le repère à 10 secondes').trigger('click')
        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[saved[0], expect.objectContaining({ time: 30, comment: 'Il hésite' })]])

        await wrapper.find('.pr-media-player__marker-form input').setValue('Après')
        await button(wrapper, 'Poser un repère ici').trigger('click')
        expect((wrapper.emitted('update:modelValue')?.at(-1)?.[0] as PrMediaMarker[])[0]).toEqual({ id: 'm1', time: 10, label: 'Après' })
        expect(wrapper.findAll('.pr-media-player__marker-form')).toHaveLength(1)
      })

      // As in an app whose hidden field holds the answers of several steps: the field must be right
      // when the form is sent, a value given by a submit listener comes too late.
      it('is in the app\'s hidden field before the form is sent, without rendering for ever', async () => {
        const answer = ref<PrMediaMarker[] | null>(null)
        const pending = ref<PrMediaMarker[] | null>(null)
        const json = computed(() => JSON.stringify(pending.value ?? answer.value ?? []))
        const App = defineComponent(() => () => h('form', [
          h(PrMediaPlayer, {
            'src': '/media/scene.webm',
            'title': 'Scène',
            'allowMarkers': true,
            // A new array at each render, as `answer ?? []` in a template.
            'modelValue': answer.value ?? [],
            'onUpdate:modelValue': (value: PrMediaMarker[]) => { answer.value = value },
            'onDraft': (value: PrMediaMarker[] | null) => { pending.value = value },
          }),
          h('input', { type: 'hidden', name: 'tasks', value: json.value }),
        ]))
        const app = mount(App, { attachTo: document.body })
        await write(app, 'Il hésite')

        const sent = new FormData(app.find('form').element).get('tasks')
        expect(JSON.parse(String(sent))).toEqual([expect.objectContaining({ comment: 'Il hésite' })])
        expect(app.findComponent(PrMediaPlayer).emitted('draft')).toHaveLength(1)
      })
    })

    it('goes to a marker, from the list and from the bar', async () => {
      const wrapper = mountPlayer({ defaultValue: [{ id: 'm1', time: 42, label: 'Moquerie' }] })
      media(wrapper).dispatchEvent(new Event('loadedmetadata'))
      await nextTick()

      await button(wrapper, /Aller à 42 secondes/).trigger('click')
      expect(mediaTime).toBe(42)

      mediaTime = 0
      const onBar = button(wrapper, 'Repère à 42 secondes : Moquerie')
      expect(onBar.attributes('style')).toContain('0.35')
      await onBar.trigger('click')
      expect(mediaTime).toBe(42)
    })

    it('edits and deletes a marker', async () => {
      const wrapper = mountPlayer({ allowMarkers: true, defaultValue: [{ id: 'm1', time: 10, label: 'Avant' }, { id: 'm2', time: 50 }] })
      await button(wrapper, 'Modifier le repère à 10 secondes').trigger('click')
      await wrapper.find('.pr-media-player__marker-form input').setValue('Après')
      await button(wrapper, 'Enregistrer le repère').trigger('click')
      expect(wrapper.find('.pr-media-player__marker-label').text()).toBe('Après')

      await button(wrapper, 'Supprimer le repère à 10 secondes').trigger('click')
      expect(wrapper.findAll('.pr-media-player__marker')).toHaveLength(1)
      expect((wrapper.emitted('update:modelValue')?.at(-1)?.[0] as PrMediaMarker[]).map(marker => marker.id)).toEqual(['m2'])
    })

    it('sends the markers sorted, as JSON, with a native form', async () => {
      const wrapper = mountPlayer({
        name: 'markers',
        defaultValue: [{ id: 'b', time: 90, comment: 'Plus tard' }, { id: 'a', time: 12.5, label: 'Début' }],
      })
      const input = wrapper.find('input[type="hidden"][name="markers"]')
      expect(JSON.parse(input.attributes('value') ?? '')).toEqual([
        { id: 'a', time: 12.5, label: 'Début', comment: '' },
        { id: 'b', time: 90, label: '', comment: 'Plus tard' },
      ])

      const empty = mountPlayer({ name: 'markers' })
      expect(empty.find('input[name="markers"]').attributes('value')).toBe('[]')
    })

    it('only shows the markers when read-only (the examiner)', () => {
      const wrapper = mountPlayer({ allowMarkers: true, readonly: true, defaultValue: [{ id: 'm1', time: 84, label: 'Signal', comment: 'Bien vu' }] })
      expect(wrapper.text()).not.toContain('Poser un repère ici')
      expect(wrapper.findAll('button').some(item => /^(Modifier|Supprimer)/.test(item.attributes('aria-label') ?? ''))).toBe(false)
      expect(wrapper.find('.pr-media-player__marker-comment').text()).toBe('Bien vu')
    })

    it('shows no markers block when markers are neither allowed nor given', () => {
      expect(mountPlayer().find('.pr-media-player__markers').exists()).toBe(false)
    })
  })

  describe('transcript', () => {
    it('plays from a passage and marks the current one', async () => {
      const wrapper = mountPlayer()
      await wrapper.findAll('.pr-media-player__segment button')[1]!.trigger('click')
      expect(mediaTime).toBe(4)
      const current = wrapper.find('[aria-current="true"]')
      expect(current.text()).toContain('Rends-moi mon téléphone')
      expect(current.find('button').text()).toContain('Aller à 4 secondes')
    })

    it('searches the passages, accents ignored', async () => {
      const wrapper = mountPlayer()
      await wrapper.find('input[type="search"]').setValue('telephone')
      expect(wrapper.findAll('.pr-media-player__segment')).toHaveLength(1)
      expect(wrapper.find('mark').text()).toBe('téléphone')
    })

    it('shows a plain text transcript in paragraphs', () => {
      const wrapper = mountPlayer({ transcript: 'Premier paragraphe.\n\nSecond paragraphe.' })
      expect(wrapper.findAll('.pr-media-player__transcript-scroll p').map(item => item.text())).toEqual(['Premier paragraphe.', 'Second paragraphe.'])
      expect(wrapper.find('input[type="search"]').exists()).toBe(false)
    })

    it('folds on a narrow player behind a button', async () => {
      const wrapper = mountPlayer()
      const toggle = wrapper.find('.pr-media-player__transcript-toggle')
      expect(toggle.attributes('aria-expanded')).toBe('false')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-expanded')).toBe('true')
      expect(toggle.text()).toBe('Masquer la transcription')
    })
  })

  describe('failure and waiting', () => {
    const fire = async (element: Element, name: string) => {
      element.dispatchEvent(new Event(name))
      await nextTick()
    }

    it('emits `error`, and shows the message only with `show-error`', async () => {
      const silent = mountPlayer()
      await fire(media(silent), 'error')
      expect(silent.emitted('error')).toEqual([[null]])
      expect(silent.find('.pr-media-player__error').exists()).toBe(false)

      const wrapper = mountPlayer({ showError: true })
      expect(wrapper.find('.pr-media-player__error').exists()).toBe(false)
      await fire(media(wrapper), 'error')
      expect(wrapper.get('.pr-media-player__error').attributes('role')).toBe('alert')
      expect(wrapper.get('.pr-media-player__error').text()).toContain('Le média ne se charge pas')
    })

    it('fails once the last of the sources failed', async () => {
      const wrapper = mountPlayer({ src: undefined, sources: [{ src: '/a.webm' }, { src: '/a.mp4' }] })
      const [first, last] = wrapper.findAll('source')
      await fire(first!.element, 'error')
      expect(wrapper.emitted('error')).toBeUndefined()
      await fire(last!.element, 'error')
      expect(wrapper.emitted('error')).toHaveLength(1)
    })

    it('loads again from the same place, with the focus on the play button', async () => {
      const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {
        mediaTime = 0
        mediaPaused = true
      })
      const wrapper = mountPlayer({ showError: true })
      await button(wrapper, 'Lecture').trigger('click')
      await playTo(wrapper, 42)
      await fire(media(wrapper), 'error')
      await button(wrapper, 'Réessayer').trigger('click')
      expect(load).toHaveBeenCalledTimes(1)
      expect(mediaTime).toBe(42)
      expect(document.activeElement).toBe(button(wrapper, 'Lecture').element)
      await fire(media(wrapper), 'loadstart')
      expect(wrapper.find('.pr-media-player__error').exists()).toBe(false)
      // The focus opened the tooltip of the play button, which draws itself in the page.
      wrapper.unmount()
    })

    it.each(['video', 'audio'] as const)('shows that a slow %s is waiting, not a short pause', async (kind) => {
      vi.useFakeTimers()
      try {
        const wrapper = mountPlayer({ kind })
        const waits = () => wrapper.find('.pr-media-player__loading').exists()
        const announced = () => wrapper.findAll('p[role="status"]').map(region => region.text()).join('')
        await fire(media(wrapper), 'waiting')
        vi.advanceTimersByTime(100)
        await fire(media(wrapper), 'playing')
        vi.advanceTimersByTime(1000)
        await nextTick()
        expect(waits()).toBe(false)

        await fire(media(wrapper), 'waiting')
        vi.advanceTimersByTime(600)
        await nextTick()
        expect(waits()).toBe(true)
        vi.advanceTimersByTime(200)
        await nextTick()
        expect(announced()).toBe('Chargement')
        await fire(media(wrapper), 'playing')
        vi.advanceTimersByTime(200)
        await nextTick()
        expect(waits()).toBe(false)
        expect(announced()).toBe('')
      }
      finally {
        vi.useRealTimers()
      }
    })
  })

  it('warns when subtitles or the transcript are missing', () => {
    mountPlayer({ tracks: [], transcript: undefined })
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('has no subtitles'))
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('has no `transcript`'))
  })

  it('plays an audio, with no full screen', () => {
    const wrapper = mountPlayer({ kind: 'audio' })
    expect(wrapper.find('audio').exists()).toBe(true)
    expect(wrapper.find('.pr-media-player__fullscreen').exists()).toBe(false)
  })

  it('offers a download only when asked', () => {
    expect(mountPlayer().find('a[download]').exists()).toBe(false)
    expect(mountPlayer({ downloadable: true }).find('a[download]').attributes('href')).toBe('/media/scene.webm')
  })
})
