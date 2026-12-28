import type { Slice } from '@tiptap/pm/model'

/**
 * Addresses no reader of the saved text can open, that is any scheme but http(s): an image written in
 * the text itself (`data:`), a file of the author's computer (`file:`, Word), a picture that lives only
 * in the page or the e-mail it was copied from (`blob:`, `cid:`, `webkit-fake-url:`).
 */
const UNREACHABLE_IMAGE = /^\s*(?!https?:)[a-z][a-z\d+.-]*:/i

/**
 * Pasted or dropped HTML without the images that would be lost: servers drop `data:` images when
 * they clean the HTML, and a `file:` or `blob:` one shows only to its author. HTML copied from an
 * editor (`data-pm-slice`) is left alone: cutting and pasting an image already saved in a text
 * must not lose it.
 */
export function dropUnreachableImages(html: string): { html: string, dropped: number } {
  if (!/<img/i.test(html) || html.includes('data-pm-slice')) return { html, dropped: 0 }

  // A template's content is inert: nothing is loaded while reading it.
  const template = document.createElement('template')
  template.innerHTML = html
  const images = Array.from(template.content.querySelectorAll('img')).filter(image => UNREACHABLE_IMAGE.test(image.getAttribute('src') ?? ''))
  if (images.length === 0) return { html, dropped: 0 }
  images.forEach(image => image.remove())

  return { html: template.innerHTML, dropped: images.length }
}

/** Whether a pasted slice brings nothing to read: no text, and no block of its own (a table, an image...). */
export function isBlankSlice(slice: Slice): boolean {
  let blank = true
  slice.content.descendants((node) => {
    if (node.isText ? node.text?.trim() : !['paragraph', 'hardBreak'].includes(node.type.name)) blank = false

    return blank
  })

  return blank
}

/** The image files of a clipboard or of a drop. */
export function imageFilesOf(data: DataTransfer | null | undefined): File[] {
  return Array.from(data?.files ?? []).filter(file => file.type.startsWith('image/'))
}
