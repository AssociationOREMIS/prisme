import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { Plugin, type EditorState, type StateField } from '@tiptap/pm/state'
import type { DecorationSet } from '@tiptap/pm/view'

type Lowlight = typeof import('./highlighting').lowlight

let lowlight: Lowlight | null = null
let loading: Promise<void> | null = null

function loadLowlight(): Promise<void> {
  loading ??= import('./highlighting').then(
    (module) => { lowlight = module.lowlight },
    // Offline, or a new version of the app: the code stays plain, and the next editor tries again.
    () => { loading = null },
  )

  return loading
}

/** Leaves the code plain until the languages are there. */
const lazyLowlight = {
  highlight: (language: string, code: string) => lowlight?.highlight(language, code) ?? { children: [] },
  highlightAuto: (code: string) => lowlight?.highlightAuto(code) ?? { children: [] },
  listLanguages: () => lowlight?.listLanguages() ?? [],
  registered: (language: string) => lowlight?.registered(language) ?? false,
}

/**
 * tiptap's code block, its coloring loaded once the editor is shown rather than before. Not at the
 * first code block: on a page left open while the app is updated, the file would be gone by then.
 * The colors are decorations: the HTML is the same with or without them.
 */
export const CodeBlock = CodeBlockLowlight.extend({
  addOptions() {
    return { ...this.parent!(), lowlight: lazyLowlight }
  },

  addProseMirrorPlugins() {
    const plugins = this.parent?.() ?? []
    // Already loaded by another editor: nothing to color later.
    return lowlight ? plugins : plugins.map(plugin => plugin.spec.state ? coloredLater(plugin) : plugin)
  },
})

interface CodeColors { set: DecorationSet, isPlain: boolean }

/**
 * tiptap's coloring plugin only colors again when the code changes: this one also does it when the
 * languages arrive. Without a transaction, which would let other extensions change the text (tiptap adds
 * its last empty paragraph at the first one): the app would see a change nobody made.
 */
function coloredLater({ spec }: Plugin): Plugin<CodeColors> {
  const { init, apply } = spec.state as StateField<DecorationSet>
  const color = (state: EditorState): CodeColors => ({ set: init({}, state), isPlain: !lowlight })
  const isLate = (colors: CodeColors) => colors.isPlain && lowlight !== null

  const plugin: Plugin<CodeColors> = new Plugin({
    key: spec.key,
    state: {
      init: (_, state) => color(state),
      apply: (transaction, colors, before, after) => isLate(colors)
        ? color(after)
        : { ...colors, set: apply(transaction, colors.set, before, after) },
    },
    props: {
      decorations(state) {
        const colors = plugin.getState(state)

        return colors && (isLate(colors) ? color(state) : colors).set
      },
    },
    view(view) {
      let isDestroyed = false
      void loadLowlight().then(() => {
        const colors = plugin.getState(view.state)
        if (!isDestroyed && colors && isLate(colors)) view.updateState(view.state)
      })

      return { destroy: () => { isDestroyed = true } }
    },
  })

  return plugin
}
