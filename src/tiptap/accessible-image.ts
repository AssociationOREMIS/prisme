import type { DOMOutputSpec, Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { NodeView } from '@tiptap/pm/view'
import { ImageResize } from 'tiptap-extension-resize-image'

/** Widths offered by `setImageWidth`, the keyboard alternative to dragging the resize handles. */
export const PR_IMAGE_WIDTHS = { small: 240, medium: 480, full: 1200 } as const

export type PrImageWidth = keyof typeof PR_IMAGE_WIDTHS

/** Node attributes of an image `width` wide, the same style string the resize handles write. */
export function imageWidthAttributes(width: PrImageWidth | number): { width: number, containerStyle: string } {
  const pixels = typeof width === 'number' ? width : PR_IMAGE_WIDTHS[width]

  return { width: pixels, containerStyle: `width: ${pixels}px; height: auto; cursor: pointer;` }
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    accessibleImage: {
      /** Sets the width of the selected image (the keyboard alternative to its resize handles). */
      setImageWidth: (width: PrImageWidth | number) => ReturnType
      /** Sets the caption of the selected image, shown under it (empty: no caption). */
      setImageCaption: (caption: string) => ReturnType
    }
  }
}

/**
 * `tiptap-extension-resize-image`'s image node (same name, `imageResize`, same HTML) with an
 * `alt` attribute that keeps the difference between a decorative image (`alt=""`) and an image
 * with no alternative text at all (no `alt`), and is never turned into a number (`alt="2024"`).
 *
 * It also reads an image inside a `<figure>` (WordPress puts nearly all its images there): the
 * package skips them (`img[src]:not(figure img)`, for figure nodes Prisme does not register), so
 * they vanished from a text opened in the editor.
 *
 * An image may have a caption (`caption`, plain text): written as `<figure><img><figcaption>`, the
 * caption tied to its image for assistive technologies, and shown under the image in the editor.
 * The `<figcaption>` of a figure opened in the editor becomes this caption.
 */
function captionOf(node: ProseMirrorNode): string {
  return typeof node.attrs.caption === 'string' ? node.attrs.caption : ''
}

export const AccessibleImage = ImageResize.extend({
  parseHTML() {
    // The figcaption's text is read by the image's `caption` attribute: without `ignore`, it became a paragraph.
    return [{ tag: 'img[src]' }, { tag: 'figcaption', ignore: true }]
  },

  renderHTML(props) {
    const image = this.parent!(props)
    const caption = captionOf(props.node)

    return (caption ? ['figure', {}, image, ['figcaption', {}, caption]] : image) as DOMOutputSpec
  },

  addNodeView() {
    const parentView = this.parent!()
    if (!parentView) return null

    return (props) => {
      const view = parentView(props) as NodeView
      const caption = document.createElement('p')
      caption.className = 'pr-editor-image-caption'
      caption.contentEditable = 'false'
      const render = (node: ProseMirrorNode) => {
        caption.textContent = captionOf(node)
        caption.hidden = !captionOf(node)
      }
      render(props.node)
      view.dom.appendChild(caption)
      const update = view.update?.bind(view)
      const captioned: NodeView = {
        ...view,
        update: (node, decorations, innerDecorations) => {
          const kept = update ? update(node, decorations, innerDecorations) : false
          if (kept) render(node)

          return kept
        },
      }

      return captioned
    }
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      caption: {
        default: '',
        parseHTML: (element: HTMLElement) => element.closest('figure')?.querySelector('figcaption')?.textContent?.trim() ?? '',
        // Written as the figure's figcaption by `renderHTML`, not as an attribute.
        renderHTML: () => ({}),
      },
      alt: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('alt'),
        renderHTML: (attributes: Record<string, unknown>) => (typeof attributes.alt === 'string' ? { alt: attributes.alt } : {}),
      },
    }
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setImageWidth: (width: PrImageWidth | number) => ({ commands }) => commands.updateAttributes(this.name, imageWidthAttributes(width)),
      setImageCaption: (caption: string) => ({ commands }) => commands.updateAttributes(this.name, { caption: caption.trim() }),
    }
  },
})
