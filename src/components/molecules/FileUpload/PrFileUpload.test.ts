// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, nextTick, ref, watch } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrFileUpload } from '.'
import { dragState } from '../SortableList/sortable'

const image = (name: string) => new File([new Uint8Array(10)], name, { type: 'image/png' })
const pdf = (name: string) => new File([new Uint8Array(10)], name, { type: 'application/pdf' })
const names = (files: File[]) => files.map((file) => file.name)

const wrappers: VueWrapper[] = []
let created: string[]
let revoked: string[]

beforeEach(() => {
  created = []
  revoked = []
  let count = 0
  URL.createObjectURL = vi.fn(() => {
    const url = `blob:test/${count++}`
    created.push(url)
    return url
  })
  URL.revokeObjectURL = vi.fn((url: string) => {
    revoked.push(url)
  })
})

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  dragState.value = null
  document.body.innerHTML = ''
})

function mountUpload(props: Record<string, unknown>, template = '') {
  const files = ref<File[]>(props.files as File[])
  const wrapper = mount(defineComponent({
    components: { PrFileUpload },
    setup: () => ({ files, props }),
    template: `<PrFileUpload v-model="files" label="Images du dossier" multiple v-bind="props.attrs">${template}</PrFileUpload>`,
  }), { attachTo: document.body, props: {} })
  wrappers.push(wrapper)

  return { wrapper, files }
}

describe('PrFileUpload', () => {
  it('shows that a required file is required, and says it in the description of the drop zone', () => {
    const wrapper = mount(PrFileUpload, { props: { label: 'Pièce', required: true } })
    const describedBy = wrapper.find('.pr-file-upload__dropzone').attributes('aria-describedby') ?? ''

    expect(wrapper.find('.pr-label__required').exists()).toBe(true)
    expect(describedBy.split(' ').map(id => wrapper.find(`[id="${id}"]`).text())).toContain('Obligatoire')
  })

  it('without the new props, shows no thumbnail, no grip and keeps its small remove buttons', () => {
    const { wrapper } = mountUpload({ files: [image('plan.png'), pdf('note.pdf')], attrs: {} })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.pr-file-upload__preview').exists()).toBe(false)
    expect(wrapper.find('.pr-sortable-list').exists()).toBe(false)
    expect(wrapper.find('[role="group"]').exists()).toBe(false)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    const items = wrapper.findAll('.pr-file-upload__list > li')
    expect(items).toHaveLength(2)
    expect(items[0]!.classes()).toEqual(expect.arrayContaining(['pr:flex', 'pr:items-center']))
    expect(wrapper.get('.pr-file-upload__remove').classes()).toContain('pr:size-6')
    // A finger needs a larger target than the mouse.
    expect(wrapper.get('.pr-file-upload__remove').classes()).toContain('pr:pointer-coarse:size-11')
  })

  it('shows a decorative thumbnail for each image and a type icon for other files', () => {
    const { wrapper } = mountUpload({ files: [image('plan.png'), pdf('note.pdf')], attrs: { previews: true } })

    const previews = wrapper.findAll('.pr-file-upload__preview')
    expect(previews).toHaveLength(2)
    const thumbnail = previews[0]!.get('img')
    expect(thumbnail.attributes('src')).toBe('blob:test/0')
    expect(thumbnail.attributes('alt')).toBe('')
    expect(previews[1]!.find('img').exists()).toBe(false)
    expect(previews[1]!.get('svg').attributes('aria-hidden')).toBe('true')
    // Only the image gets an object URL.
    expect(created).toEqual(['blob:test/0'])
    expect(wrapper.get('.pr-file-upload__remove').classes()).toContain('pr:size-11')
  })

  it('frees the object URL of a removed file, and all of them on unmount', async () => {
    const { wrapper, files } = mountUpload({ files: [image('a.png'), image('b.png'), image('c.png')], attrs: { previews: true } })
    expect(created).toHaveLength(3)

    await wrapper.get('button[aria-label="Supprimer b.png"]').trigger('click')
    await nextTick()
    expect(names(files.value)).toEqual(['a.png', 'c.png'])
    expect(revoked).toEqual(['blob:test/1'])
    expect(wrapper.findAll('img').map((img) => img.attributes('src'))).toEqual(['blob:test/0', 'blob:test/2'])

    wrappers.splice(0).forEach((mounted) => mounted.unmount())
    expect(revoked.sort()).toEqual(['blob:test/0', 'blob:test/1', 'blob:test/2'])
  })

  it('creates a thumbnail for a file added later, and swaps an unreadable image for its icon', async () => {
    const { wrapper, files } = mountUpload({ files: [image('a.png')], attrs: { previews: true } })
    files.value = [...files.value, image('b.heic')]
    await nextTick()
    expect(created).toEqual(['blob:test/0', 'blob:test/1'])

    await wrapper.findAll('img')[1]!.trigger('error')
    expect(revoked).toEqual(['blob:test/1'])
    expect(wrapper.findAll('img')).toHaveLength(1)
    expect(wrapper.findAll('.pr-file-upload__type-icon')).toHaveLength(1)
  })

  it('puts the files in another order with the move buttons, and the v-model follows', async () => {
    const { wrapper, files } = mountUpload({ files: [image('a.png'), image('b.png'), image('c.png')], attrs: { sortable: true } })

    const list = wrapper.get('ul[aria-label="Fichiers choisis : Images du dossier"]')
    expect(list.findAll('li')).toHaveLength(3)
    expect(wrapper.get('button[aria-label="Déplacer b.png"]').classes()).toContain('pr-sortable-list__handle')

    await wrapper.get('button[aria-label="Monter c.png"]').trigger('click')
    await nextTick()
    expect(names(files.value)).toEqual(['a.png', 'c.png', 'b.png'])
    expect(wrapper.findAll('.pr-file-upload__item p:first-child').map((name) => name.text())).toEqual(['a.png', 'c.png', 'b.png'])
    expect(wrapper.text()).toContain('Déplacement terminé : c.png, position 2 sur 3.')
  })

  it('moves a file with the keyboard on its grip', async () => {
    const { wrapper, files } = mountUpload({ files: [image('a.png'), image('b.png')], attrs: { sortable: true } })
    const press = async (key: string) => {
      await wrapper.get('button[aria-label="Déplacer b.png"]').trigger('keydown', { key })
      await nextTick()
      await nextTick()
    }

    await press(' ')
    await press('ArrowUp')
    await press(' ')
    expect(names(files.value)).toEqual(['b.png', 'a.png'])
  })

  it('removes the right file after a move', async () => {
    const { wrapper, files } = mountUpload({ files: [image('a.png'), image('b.png')], attrs: { sortable: true, previews: true } })
    await wrapper.get('button[aria-label="Descendre a.png"]').trigger('click')
    await nextTick()
    await wrapper.get('button[aria-label="Supprimer a.png"]').trigger('click')
    await nextTick()
    expect(names(files.value)).toEqual(['b.png'])
    expect(revoked).toEqual(['blob:test/0'])
  })

  it('renders the file slot under each file, in a group named by the file name', async () => {
    const { wrapper, files } = mountUpload(
      { files: [image('a.png'), image('b.png')], attrs: { sortable: true } },
      `<template #file="{ file, index, fileKey, nameId }">
        <label :for="'alt-' + fileKey">Texte alternatif</label>
        <input :id="'alt-' + fileKey" :name="'images[' + index + '][alt]'" :data-file="file.name" :data-name-id="nameId">
      </template>`,
    )

    const groups = wrapper.findAll('[role="group"]')
    expect(groups).toHaveLength(2)
    const firstName = wrapper.get(`#${groups[0]!.attributes('aria-labelledby')}`)
    expect(firstName.text()).toBe('a.png')
    expect(groups[0]!.get('input').attributes('data-name-id')).toBe(groups[0]!.attributes('aria-labelledby'))
    expect(wrapper.findAll('input[data-file]').map((input) => [input.attributes('data-file'), input.attributes('name')])).toEqual([
      ['a.png', 'images[0][alt]'],
      ['b.png', 'images[1][alt]'],
    ])
    const firstId = wrapper.get('input[data-file="a.png"]').attributes('id')

    await wrapper.get('button[aria-label="Monter b.png"]').trigger('click')
    await nextTick()
    expect(names(files.value)).toEqual(['b.png', 'a.png'])
    // The index follows the order, the key stays with its file.
    expect(wrapper.findAll('input[data-file]').map((input) => [input.attributes('data-file'), input.attributes('name')])).toEqual([
      ['b.png', 'images[0][alt]'],
      ['a.png', 'images[1][alt]'],
    ])
    expect(wrapper.get('input[data-file="a.png"]').attributes('id')).toBe(firstId)
  })

  it('renders the file slot without sortable too', () => {
    const { wrapper } = mountUpload(
      { files: [pdf('note.pdf')], attrs: {} },
      '<template #file="{ index }"><span class="field">champ {{ index }}</span></template>',
    )

    expect(wrapper.find('.pr-sortable-list').exists()).toBe(false)
    expect(wrapper.get('[role="group"] .field').text()).toBe('champ 0')
    expect(wrapper.get('.pr-file-upload__remove').classes()).toContain('pr:size-11')
  })

  describe('replacing and taking back a file', () => {
    type Transfer = { file: File, signal: AbortSignal, resolve: () => void, reject: (error: Error) => void }

    function mountSingle(attrs: Record<string, unknown> = {}, initial: File[] = []) {
      const transfers: Transfer[] = []
      const upload = vi.fn((file: File, _onProgress: (percent: number) => void, signal: AbortSignal) =>
        new Promise<void>((resolve, reject) => transfers.push({ file, signal, resolve, reject })))
      const files = ref<File[]>(initial)
      const events: string[] = []
      const wrapper = mount(defineComponent({
        components: { PrFileUpload },
        setup: () => ({ files, attrs: { upload, ...attrs }, events }),
        template: `<PrFileUpload v-model="files" label="Image" v-bind="attrs"
          @uploaded="events.push('uploaded ' + $event.name)"
          @upload-error="events.push('error ' + $event.file.name)"
          @reject="events.push('refused ' + $event.map(({ file }) => file.name).join(','))" />`,
      }), { attachTo: document.body })
      wrappers.push(wrapper)
      const drop = async (...dropped: File[]) => {
        await wrapper.get('.pr-file-upload__dropzone').trigger('drop', { dataTransfer: { files: dropped } })
        await flushPromises()
      }
      return { wrapper, files, events, transfers, upload, drop }
    }

    it('replaces the file of a single field with max-files 1, sent or failed', async () => {
      const { files, events, transfers, drop } = mountSingle({ maxFiles: 1 })
      await drop(image('a.png'))
      transfers[0]!.resolve()
      await flushPromises()
      await drop(image('b.png'))
      expect(names(files.value)).toEqual(['b.png'])
      transfers[1]!.reject(new Error('Coupure'))
      await flushPromises()
      await drop(image('c.png'))
      expect(names(files.value)).toEqual(['c.png'])
      expect(events).toEqual(['uploaded a.png', 'error b.png'])
    })

    it('says which file was replaced, with the ones refused', async () => {
      const { wrapper, drop } = mountSingle({ upload: undefined }, [image('a.png')])
      await drop(image('b.png'), image('c.png'))
      await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).not.toBe(''))
      expect(wrapper.get('[role="status"]').text()).toBe('a.png supprimé. c.png refusé : Nombre maximum de fichiers atteint (1)')
    })

    it('still counts the files already there with multiple', async () => {
      const { files, events, drop } = mountSingle({ maxFiles: 2, multiple: true }, [image('a.png')])
      await drop(image('b.png'), image('c.png'))
      expect(names(files.value)).toEqual(['a.png', 'b.png'])
      expect(events).toEqual(['refused c.png'])
    })

    it('sends the new file once the app knows that the replaced one is gone', async () => {
      const files = ref<File[]>([])
      const sending = ref<string[]>([])
      const refused: string[] = []
      // As an app that counts its files: one place, given back when the v-model loses the file.
      const upload = (file: File) => {
        if (sending.value.length) refused.push(file.name)
        sending.value.push(file.name)
        return new Promise<void>(() => {})
      }
      const wrapper = mount(defineComponent({
        components: { PrFileUpload },
        setup() {
          watch(files, (now, before) => {
            const gone = before.filter((file) => !now.includes(file)).map((file) => file.name)
            sending.value = sending.value.filter((name) => !gone.includes(name))
          })
          return { files, upload }
        },
        template: '<PrFileUpload v-model="files" label="Image" :max-files="1" :upload="upload" />',
      }), { attachTo: document.body })
      wrappers.push(wrapper)
      for (const name of ['a.png', 'b.png']) {
        await wrapper.get('.pr-file-upload__dropzone').trigger('drop', { dataTransfer: { files: [image(name)] } })
        await flushPromises()
      }
      expect(refused).toEqual([])
      expect(sending.value).toEqual(['b.png'])
    })

    it('sends only the file kept by a single field, the others are shown as refused', async () => {
      const { wrapper, files, events, upload, drop } = mountSingle()
      await drop(image('a.png'), image('b.png'), image('c.png'))
      expect(names(files.value)).toEqual(['a.png'])
      expect(upload).toHaveBeenCalledTimes(1)
      expect(events).toEqual(['refused b.png,c.png'])
      expect(wrapper.get('.pr-file-upload__rejected').text()).toContain('b.png refusé : Nombre maximum de fichiers atteint (1)')
    })

    it('aborts the upload of a file removed or replaced by the person, and says nothing more of it', async () => {
      const { wrapper, events, transfers, drop } = mountSingle()
      await drop(image('a.png'))
      await drop(image('b.png'))
      expect(transfers.map(({ signal }) => signal.aborted)).toEqual([true, false])
      await wrapper.get('.pr-file-upload__remove').trigger('click')
      expect(transfers[1]!.signal.aborted).toBe(true)
      // An `upload` that ignores the signal ends all the same.
      transfers[0]!.resolve()
      transfers[1]!.reject(new Error('Coupure'))
      await flushPromises()
      expect(events).toEqual([])
    })

    it('keeps the focus on « Réessayer » during the new attempt, then moves it to the name of the file', async () => {
      const { wrapper, upload, transfers, drop } = mountSingle()
      await drop(image('a.png'))
      transfers[0]!.reject(new Error('Coupure'))
      await flushPromises()
      const retry = wrapper.get('button[aria-label^="Réessayer"]')
      ;(retry.element as HTMLElement).focus()

      for (const attempt of [1, 2]) {
        await retry.trigger('click')
        await flushPromises()
        expect(document.activeElement).toBe(retry.element)
        expect(retry.attributes('aria-disabled')).toBe('true')
        // A second press during the attempt sends nothing more.
        await retry.trigger('click')
        expect(upload).toHaveBeenCalledTimes(attempt + 1)
        if (attempt === 1) transfers[1]!.reject(new Error('Coupure'))
        else transfers[2]!.resolve()
        await flushPromises()
        if (attempt === 1) {
          expect(document.activeElement).toBe(retry.element)
          expect(retry.attributes('aria-disabled')).toBeUndefined()
        }
      }
      expect(wrapper.find('button[aria-label^="Réessayer"]').exists()).toBe(false)
      expect(document.activeElement?.textContent?.trim()).toBe('a.png')
    })

    it('does not take a focus that is elsewhere when the new attempt succeeds', async () => {
      const { wrapper, transfers, drop } = mountSingle()
      await drop(image('a.png'))
      transfers[0]!.reject(new Error('Coupure'))
      await flushPromises()
      await wrapper.get('button[aria-label^="Réessayer"]').trigger('click')
      const dropzone = wrapper.get('.pr-file-upload__dropzone').element as HTMLElement
      dropzone.focus()
      transfers[1]!.resolve()
      await flushPromises()
      expect(document.activeElement).toBe(dropzone)
    })

    it('goes on when the app takes the file out of the list itself, or when the component goes', async () => {
      const { wrapper, files, events, transfers, drop } = mountSingle()
      await drop(image('a.png'))
      files.value = []
      await nextTick()
      transfers[0]!.resolve()
      await flushPromises()
      expect(events).toEqual(['uploaded a.png'])

      await drop(image('b.png'))
      wrapper.unmount()
      expect(transfers[1]!.signal.aborted).toBe(false)
    })
  })
})
