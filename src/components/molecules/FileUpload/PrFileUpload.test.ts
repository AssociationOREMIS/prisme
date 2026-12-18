// @vitest-environment jsdom
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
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
})
