<script setup lang="ts">
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronsDownUp,
  Clapperboard,
  Code,
  GripVertical,
  Minus,
  Pilcrow,
  Strikethrough,
  Underline as UnderlineIcon,
  Eraser,
  Heading2,
  Heading3,
  Highlighter,
  Hourglass,
  Image,
  Info,
  Italic,
  Link as LinkIcon,
  List,
  ListChecks,
  ListOrdered,
  CircleCheck,
  OctagonX,
  Palette,
  Quote,
  Redo2,
  ScanText,
  Smile,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table2,
  TableProperties,
  TriangleAlert,
  Undo2,
  Plus,
} from '@lucide/vue'
import { Extension, type AnyExtension, type Editor } from '@tiptap/core'
import { CharacterCount } from '@tiptap/extension-character-count'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import { Emoji, emojis as defaultEmojis } from '@tiptap/extension-emoji'
import { Highlight } from '@tiptap/extension-highlight'
import { isAllowedUri, Link } from '@tiptap/extension-link'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'
import { TableKit } from '@tiptap/extension-table'
import { TaskList } from '@tiptap/extension-task-list'
import { TextAlign } from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { Typography } from '@tiptap/extension-typography'
import { getEmbedUrlFromYoutubeUrl } from '@tiptap/extension-youtube'
import { StarterKit } from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { NodeSelection, Selection, type Transaction } from '@tiptap/pm/state'
import { findTable } from '@tiptap/pm/tables'
import { exitSuggestion, type SuggestionFloatingUiOptions, type SuggestionProps } from '@tiptap/suggestion'
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, reactive, ref, useId, watch, type ComponentPublicInstance, type Ref } from 'vue'
import { AccessibleImage, imageWidthAttributes, PR_IMAGE_WIDTHS, type PrImageWidth } from '../../../tiptap/accessible-image'
import { AccessibleTaskItem, taskText } from '../../../tiptap/accessible-task-item'
import { AccessibleYoutube } from '../../../tiptap/accessible-youtube'
import { Callout } from '../../../tiptap/callout'
import { AccessibleTable, PR_COLUMN_WIDTHS, type PrColumnWidth } from '../../../tiptap/accessible-table'
import { ScopedTableHeader } from '../../../tiptap/scoped-table-header'
import { PR_TEXT_COLORS, textColorNamed, type PrTextColorName } from '../../../tiptap/text-colors'
import { toHexColor } from '../../../utils/color'
import { PrColorPicker } from '../ColorPicker'
import { PrPopover } from '../Popover'
import { PrButton } from '../../atoms/Button'
import { PrCheckbox } from '../../atoms/Checkbox'
import { PrInput } from '../../atoms/Input'
import { PrLabel } from '../../atoms/Label'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { usePrMessages } from '../../../i18n/context'
import type { PrRichTextEditorBlock } from '../../../i18n/messages'
import { BlockKeys, htmlToSource, SlashCommand, slashMenuPluginKey, type PrBlockMoveResult, type PrRichTextEditorSlashItem, type PrSlashMenuRenderer } from './blocks'
import { CodeBlock } from './codeBlock'
import { contentIssues, type PrContentIssues } from './checks'
import { completeHref } from './links'
import { dropUnreachableImages, imageFilesOf, isBlankSlice } from './paste'
import PrRichTextEditorBlockHandle from './PrRichTextEditorBlockHandle.vue'
import PrRichTextEditorSlashMenu from './PrRichTextEditorSlashMenu.vue'

export interface PrRichTextEditorProps {
  modelValue?: string
  label?: string
  hint?: string
  error?: PrFieldError
  disabled?: boolean
  required?: boolean
  placeholder?: string
  id?: string
  name?: string
  /**
   * Called when an image is inserted (toolbar button, dropped or pasted into the
   * editor). Resolve with the uploaded image's URL: the editor then asks for
   * its alternative text and inserts it. Reject (or throw) to surface an error
   * message instead. Without this prop, image insertion is disabled.
   */
  uploadImage?: (file: File, onProgress?: (percent: number) => void) => Promise<string>
  /**
   * `toolbar` (default): the fixed formatting toolbar. `blocks`: a Notion-like editor, with a "/"
   * menu to insert blocks, a handle and a menu to move them, a toolbar over selected text, and the
   * "Écrire" / "Aperçu" / "Code HTML" tabs. Read once, when the editor is created.
   */
  variant?: 'toolbar' | 'blocks'
  /** Extra tiptap extensions, added after the editor's own (an app's layout blocks). Read once. */
  extensions?: AnyExtension[]
  /** Extra items of the "/" menu (`variant="blocks"`), listed after the editor's own blocks. */
  slashItems?: PrRichTextEditorSlashItem[]
  /**
   * `variant="blocks"`: the fixed formatting toolbar too, led by « Insérer un bloc » (the "/" menu,
   * found without knowing it). On by default: people who never used Notion find their way. `false`
   * leaves only the "/" menu, the handle and the toolbar over selected text.
   */
  formattingToolbar?: boolean
  /**
   * `restricted` (default): six text colors readable on both themes, a yellow highlight.
   * `extended`: `PrColorPicker` for the text and the highlight (the brand, a wide palette, recent and
   * custom colors), each telling whether the text stays readable, and the checker reporting the
   * passages that do not. The text is then shown on white « paper » in both themes, as it will be
   * read (an e-mail): free colors have no dark theme shade. Read once.
   */
  colors?: 'restricted' | 'extended'
}

const props = withDefaults(defineProps<PrRichTextEditorProps>(), {
  modelValue: '',
  label: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  required: false,
  placeholder: undefined,
  id: undefined,
  name: undefined,
  uploadImage: undefined,
  variant: 'toolbar',
  extensions: () => [],
  slashItems: () => [],
  formattingToolbar: true,
  colors: 'restricted',
})

const messages = usePrMessages()

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

defineOptions({ inheritAttrs: false })

const TEXT_ALIGNMENTS = [
  { align: 'left' as const, label: messages.richTextEditor.alignLeft, icon: AlignLeft },
  { align: 'center' as const, label: messages.richTextEditor.alignCenter, icon: AlignCenter },
  { align: 'right' as const, label: messages.richTextEditor.alignRight, icon: AlignRight },
]

const EMOJI_PICKER_ITEMS = [
  'bulb', 'white_check_mark', 'warning', 'pushpin', 'dart', 'thumbsup',
  'fire', 'memo', 'clock3', 'date', 'sparkles', 'rocket',
  'mortar_board', 'books', 'bell', 'exclamation', 'question', 'clap',
  'raised_hands', 'speech_balloon', 'paperclip', 'framed_picture', 'tada', 'blush',
]

const CALLOUT_VARIANTS = [
  { variant: 'info' as const, label: messages.richTextEditor.calloutInfo, icon: Info },
  { variant: 'success' as const, label: messages.richTextEditor.calloutSuccess, icon: CircleCheck },
  { variant: 'warning' as const, label: messages.richTextEditor.calloutWarning, icon: TriangleAlert },
  { variant: 'danger' as const, label: messages.richTextEditor.calloutDanger, icon: OctagonX },
]

const IMAGE_WIDTHS: { width: PrImageWidth, label: string }[] = [
  { width: 'small', label: messages.richTextEditor.imageWidthSmall },
  { width: 'medium', label: messages.richTextEditor.imageWidthMedium },
  { width: 'full', label: messages.richTextEditor.imageWidthFull },
]

// `!` (Tailwind v4 important marker) is required here: these classes are
// appended alongside `toolbarButtonClass`'s own `bg-transparent`/`border-transparent`/
// `text-[color:var(--pr-color-text-muted)]`, which target the same properties.
// Same specificity (single class selector each) means the winner is whichever
// rule Tailwind happens to emit later in the generated stylesheet, not DOM
// class order, so without `!` these "active" overrides can silently lose.
const calloutVariantClass: Record<typeof CALLOUT_VARIANTS[number]['variant'], string> = {
  info: 'pr:border-[var(--pr-color-info-border)]! pr:bg-[var(--pr-color-info-soft)]! pr:text-[color:var(--pr-color-info)]!',
  success: 'pr:border-[var(--pr-color-success-border)]! pr:bg-[var(--pr-color-success-soft)]! pr:text-[color:var(--pr-color-success)]!',
  warning: 'pr:border-[var(--pr-color-warning-border)]! pr:bg-[var(--pr-color-warning-soft)]! pr:text-[color:var(--pr-color-warning)]!',
  danger: 'pr:border-[var(--pr-color-danger-border)]! pr:bg-[var(--pr-color-danger-soft)]! pr:text-[color:var(--pr-color-danger)]!',
}

const generatedId = useId()
const fieldId = computed(() => props.id ?? `pr-rich-text-editor-${generatedId}`)
const hintId = computed(() => `${fieldId.value}-hint`)
const errorId = computed(() => `${fieldId.value}-error`)
const labelId = computed(() => `${fieldId.value}-label`)
const emojiTriggerId = computed(() => `${fieldId.value}-emoji-trigger`)
const emojiMenuId = computed(() => `${fieldId.value}-emoji-menu`)
const colorTriggerId = computed(() => `${fieldId.value}-color-trigger`)
const colorMenuId = computed(() => `${fieldId.value}-color-menu`)
const imagePanelTitleId = computed(() => `${fieldId.value}-image-panel-title`)
const tablePanelTitleId = computed(() => `${fieldId.value}-table-panel-title`)
const blocksHelpId = computed(() => `${fieldId.value}-blocks-help`)
const slashMenuId = computed(() => `${fieldId.value}-slash-menu`)
const blockMenuId = computed(() => `${fieldId.value}-block-menu`)
const sourceFieldId = computed(() => `${fieldId.value}-source`)
// Read once, like the extensions: switching variants would mean another editor.
const isBlocks = props.variant === 'blocks'
const isExtendedColors = props.colors === 'extended'
// The error, then the hint: the hint stays shown with the error (RGAA 11.10). In the blocks
// variant, the help line (the "/" menu, Alt+arrows) comes last.
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
  isBlocks ? blocksHelpId.value : undefined,
].filter(Boolean).join(' ') || undefined)

// Name and state go on ProseMirror's contenteditable itself, the element screen readers
// announce as the text field (they were on the wrapper <div>, leaving the field unnamed).
function contentAttributes(): Record<string, string> {
  const attributes: Record<string, string> = { 'role': 'textbox', 'aria-multiline': 'true' }
  if (props.label) attributes['aria-labelledby'] = labelId.value
  if (describedBy.value) attributes['aria-describedby'] = describedBy.value
  if (errorText.value) attributes['aria-invalid'] = 'true'
  if (props.required) attributes['aria-required'] = 'true'
  if (props.disabled) attributes['aria-disabled'] = 'true'
  return attributes
}

const isUploadingImage = ref(false)
const uploadError = ref<string | null>(null)
// The form was sent during the upload: it was held, or it would have gone without the image.
const isFormWaiting = ref(false)
const formWaitingRef = ref<HTMLElement | null>(null)
// A link or video the editor refused: its address, or the place of the cursor.
const addressError = ref<string | null>(null)
// Polite status of the image upload, for screen readers (the hourglass icon only shows it).
const uploadStatus = ref('')
const isEmojiPickerOpen = ref(false)
const emojiPickerRef = ref<HTMLElement | null>(null)
const emojiTriggerRef = ref<HTMLButtonElement | null>(null)
const emojiMenuRef = ref<HTMLElement | null>(null)
// Left shift of the emoji popover, in px: anchored to the left of its button, it ran off the right
// edge of a phone screen (320 px) when the button sat near the end of the toolbar.
const emojiPopoverShift = ref(0)
// Text color menu: a closed palette, readable in both themes, instead of a free color picker.
const isColorMenuOpen = ref(false)
const colorPickerRef = ref<HTMLElement | null>(null)
const colorTriggerRef = ref<HTMLButtonElement | null>(null)
const colorMenuRef = ref<HTMLElement | null>(null)
const colorPopoverShift = ref(0)
const toolbarRef = ref<HTMLElement | null>(null)
// Accessibility issues of the text (images without `alt`, skipped heading levels, tables without
// header cells): author-facing warnings under the editor (EN 301 549 11.8.4).
const issues = ref<PrContentIssues>({ imagesMissingAlt: 0, skippedHeadings: 0, tablesWithoutHeaders: 0, lowContrastText: 0 })

const emojiPickerEmojis = computed(() => EMOJI_PICKER_ITEMS
  .map(name => defaultEmojis.find(emoji => emoji.name === name))
  .filter((emoji): emoji is NonNullable<typeof emoji> => Boolean(emoji)))

function closeEmojiPickerOnOutsideClick(event: MouseEvent) {
  if (isEmojiPickerOpen.value && emojiPickerRef.value && !emojiPickerRef.value.contains(event.target as Node)) {
    isEmojiPickerOpen.value = false
  }
  if (isColorMenuOpen.value && colorPickerRef.value && !colorPickerRef.value.contains(event.target as Node)) {
    isColorMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', closeEmojiPickerOnOutsideClick)
})

async function handleImageUpload(file: File): Promise<string | null> {
  if (!props.uploadImage) {
    uploadError.value = messages.richTextEditor.noUploadHandler

    return null
  }

  uploadError.value = null
  uploadStatus.value = messages.richTextEditor.imageUploading
  isUploadingImage.value = true

  try {
    const url = await props.uploadImage(file, () => {})
    uploadStatus.value = messages.richTextEditor.imageUploaded

    return url
  }
  catch {
    uploadStatus.value = ''
    uploadError.value = messages.richTextEditor.uploadFailed

    return null
  }
  finally {
    isUploadingImage.value = false
    isFormWaiting.value = false
  }
}

function checkContent(instance: Editor) {
  issues.value = contentIssues(instance.state.doc, AccessibleImage.name, { checkContrast: isExtendedColors })
}

/*
 * Blocks variant (`variant="blocks"`): live announcements, the "/" menu, the toolbar over selected
 * text, the block handle and the "Écrire" / "Aperçu" / "Code HTML" tabs.
 */
const blockStatus = ref('')
let announceTimer: ReturnType<typeof setTimeout> | undefined

/** Says `message` in the polite live region (emptied first, so the same message is said again). */
function announce(message: string) {
  blockStatus.value = ''
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => {
    blockStatus.value = message
  }, 30)
}

function announceMove(result: PrBlockMoveResult) {
  announce({
    up: messages.richTextEditor.blockMovedUp,
    down: messages.richTextEditor.blockMovedDown,
    first: messages.richTextEditor.blockAlreadyFirst,
    last: messages.richTextEditor.blockAlreadyLast,
  }[result])
}

function slashItem(block: PrRichTextEditorBlock, icon: PrRichTextEditorSlashItem['icon'], command: (instance: Editor) => void): PrRichTextEditorSlashItem {
  return { ...messages.richTextEditor.slashBlock(block), icon, command }
}

/** The editor's own blocks, then the app's (`slashItems`). The image needs `uploadImage`. */
const allSlashItems = computed<PrRichTextEditorSlashItem[]>(() => [
  slashItem('paragraph', Pilcrow, instance => instance.chain().focus().setParagraph().run()),
  slashItem('heading', Heading2, instance => instance.chain().focus().setHeading({ level: 2 }).run()),
  slashItem('subheading', Heading3, instance => instance.chain().focus().setHeading({ level: 3 }).run()),
  slashItem('bulletList', List, instance => instance.chain().focus().toggleBulletList().run()),
  slashItem('orderedList', ListOrdered, instance => instance.chain().focus().toggleOrderedList().run()),
  slashItem('taskList', ListChecks, instance => instance.chain().focus().toggleTaskList().run()),
  slashItem('blockquote', Quote, instance => instance.chain().focus().toggleBlockquote().run()),
  slashItem('calloutInfo', Info, instance => instance.chain().focus().toggleCallout('info').run()),
  slashItem('calloutSuccess', CircleCheck, instance => instance.chain().focus().toggleCallout('success').run()),
  slashItem('calloutWarning', TriangleAlert, instance => instance.chain().focus().toggleCallout('warning').run()),
  slashItem('calloutDanger', OctagonX, instance => instance.chain().focus().toggleCallout('danger').run()),
  ...(props.uploadImage ? [slashItem('image', Image, () => pickAndUploadImage())] : []),
  slashItem('table', Table2, () => insertTable()),
  slashItem('youtube', Clapperboard, () => promptForYoutubeVideo()),
  slashItem('details', ChevronsDownUp, instance => instance.chain().focus().setDetails().run()),
  slashItem('separator', Minus, instance => instance.chain().focus().setHorizontalRule().run()),
  ...props.slashItems,
])

/*
 * The "/" menu: the suggestion plugin finds the query and positions the list (Floating UI, `fixed`);
 * this component renders it and keeps it 8 px away from the edges of the screen.
 */
const slash = reactive({
  open: false,
  items: [] as PrRichTextEditorSlashItem[],
  index: 0,
})
let slashCommand: ((item: PrRichTextEditorSlashItem) => void) | null = null
let slashUnmount: (() => void) | null = null
// Said once, not again at each letter that still matches nothing.
let isSlashEmptySaid = false
const slashMenuRef = ref<ComponentPublicInstance<{ root: HTMLElement | null, optionId: (index: number) => string }> | null>(null)

const slashFloatingUi: SuggestionFloatingUiOptions = {
  strategy: 'fixed',
  middleware: [{
    name: 'prKeepOnScreen',
    fn: ({ x, y, rects }) => ({
      x: Math.max(8, Math.min(x, document.documentElement.clientWidth - rects.floating.width - 8)),
      y: Math.max(8, y),
    }),
  }],
}

/** The text field points to the list and to its active option (aria-controls, aria-activedescendant). */
function syncSlashAria() {
  const dom = editor.value?.view.dom
  if (!dom) return
  if (slash.open) dom.setAttribute('aria-controls', slashMenuId.value)
  else dom.removeAttribute('aria-controls')
  if (slash.open && slash.items.length > 0) dom.setAttribute('aria-activedescendant', `${slashMenuId.value}-option-${slash.index}`)
  else dom.removeAttribute('aria-activedescendant')
}

function takeSlashProps(suggestion: SuggestionProps<PrRichTextEditorSlashItem, PrRichTextEditorSlashItem>) {
  const sameItems = suggestion.items.length === slash.items.length && suggestion.items.every((item, index) => item === slash.items[index])
  slash.items = suggestion.items
  if (!sameItems) slash.index = 0
  slashCommand = suggestion.command

  // The items come after a first call without any, while they are looked for.
  if (suggestion.loading) return
  const isEmpty = suggestion.items.length === 0
  if (isEmpty && !isSlashEmptySaid) announce(messages.richTextEditor.slashEmpty)
  isSlashEmptySaid = isEmpty
}

/** The menu goes with the focus. Another window in front is not leaving: the text is still the active element. */
function closeSlashMenuOnBlur(instance: Editor) {
  if (slash.open && document.activeElement !== instance.view.dom) exitSuggestion(instance.view, slashMenuPluginKey)
}

function slashRenderer(): PrSlashMenuRenderer {
  return {
    onStart: async (suggestion) => {
      takeSlashProps(suggestion)
      slash.index = 0
      slash.open = true
      await nextTick()
      const element = slashMenuRef.value?.root
      if (slash.open && element) {
        slashUnmount?.()
        slashUnmount = suggestion.mount(element)
      }
      syncSlashAria()
    },
    onUpdate: async (suggestion) => {
      takeSlashProps(suggestion)
      await nextTick()
      syncSlashAria()
    },
    onKeyDown: ({ event }) => {
      if (!slash.open) return false
      const count = Math.max(slash.items.length, 1)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        slash.index = (slash.index + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
        void nextTick(syncSlashAria)

        return true
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        const item = slash.items[slash.index]
        if (!item) return false
        selectSlashItem(slash.index)

        return true
      }

      // Escape: the plugin closes the menu; the focus never left the text.
      return event.key === 'Escape'
    },
    onExit: () => {
      slashUnmount?.()
      slashUnmount = null
      slash.open = false
      slash.items = []
      slashCommand = null
      isSlashEmptySaid = false
      syncSlashAria()
      // After the plugin's own update: a choice has already replaced the "/".
      void nextTick(removeLoneSlash)
    },
  }
}

function selectSlashItem(index: number) {
  const item = slash.items[index]
  if (item) slashCommand?.(item)
}

/**
 * « Insérer un bloc » of the toolbar: types the "/" that opens the menu, in the current paragraph
 * when it is empty, else in a new one after the current block. The "/" left alone when the menu
 * closes without a choice is removed.
 */
let slashFromToolbar = false
function insertBlockFromToolbar() {
  const instance = editor.value
  if (!instance) return
  const { $from } = instance.state.selection
  const inEmptyParagraph = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0
  const chain = instance.chain().focus()

  if (!inEmptyParagraph) {
    const after = $from.depth > 0 ? $from.after(1) : instance.state.doc.content.size
    chain.insertContentAt(after, { type: 'paragraph' }).setTextSelection(after + 1)
  }

  slashFromToolbar = true
  chain.insertContent('/').run()
}

function removeLoneSlash() {
  if (!slashFromToolbar) return
  slashFromToolbar = false
  const instance = editor.value
  const $from = instance?.state.selection.$from
  if (instance && $from && $from.parent.type.name === 'paragraph' && $from.parent.textContent === '/') {
    instance.chain().deleteRange({ from: $from.pos - 1, to: $from.pos }).run()
  }
}

/* Toolbar over selected text: shown while writing, over a text selection, in the focused editor. */
const selectionToolbarRef = ref<ComponentPublicInstance | null>(null)
const bubbleOptions = { placement: 'top' as const, offset: 8, flip: { padding: 8 }, shift: { padding: 8 } }

function selectionToolbarElement(): HTMLElement | null {
  const element = selectionToolbarRef.value?.$el

  return element instanceof HTMLElement ? element : null
}

function shouldShowSelectionToolbar({ editor: instance, view, from, to }: { editor: Editor, view: Editor['view'], from: number, to: number }) {
  const toolbar = selectionToolbarElement()

  return from !== to
    && currentView.value === 'write'
    && instance.isEditable
    && (view.hasFocus() || Boolean(toolbar?.contains(document.activeElement)))
    && !instance.isActive(AccessibleImage.name) && !instance.isActive('youtube') && !instance.isActive('table')
    // A block selected as a whole (an app's own block, a separator): nothing in it to put in bold.
    && !(instance.state.selection instanceof NodeSelection && instance.state.selection.node.isAtom)
}

function selectionToolbarItems(): HTMLElement[] {
  return Array.from(selectionToolbarElement()?.querySelectorAll<HTMLElement>('button') ?? [])
}

function focusSelectionToolbar(): boolean {
  const toolbar = selectionToolbarElement()
  if (!toolbar || toolbar.style.visibility !== 'visible') return false
  const items = selectionToolbarItems()
  items.forEach((item, index) => item.setAttribute('tabindex', index === 0 ? '0' : '-1'))
  items[0]?.focus()

  return true
}

function onSelectionToolbarKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    focusEditor()

    return
  }
  const items = selectionToolbarItems()
  const current = items.indexOf(event.target as HTMLElement)
  if (current === -1) return
  const next = {
    ArrowRight: (current + 1) % items.length,
    ArrowLeft: (current - 1 + items.length) % items.length,
    Home: 0,
    End: items.length - 1,
  }[event.key]
  if (next === undefined) return
  event.preventDefault()
  items.forEach((item, index) => item.setAttribute('tabindex', index === next ? '0' : '-1'))
  items[next].focus()
}

const SELECTION_MARKS = [
  { mark: 'bold', label: messages.richTextEditor.bold, icon: Bold, toggle: (instance: Editor) => instance.chain().focus().toggleBold().run() },
  { mark: 'italic', label: messages.richTextEditor.italic, icon: Italic, toggle: (instance: Editor) => instance.chain().focus().toggleItalic().run() },
  { mark: 'underline', label: messages.richTextEditor.underline, icon: UnderlineIcon, toggle: (instance: Editor) => instance.chain().focus().toggleUnderline().run() },
  { mark: 'strike', label: messages.richTextEditor.strike, icon: Strikethrough, toggle: (instance: Editor) => instance.chain().focus().toggleStrike().run() },
]

/* Block handle, and its menu opened from the "Options du bloc" button. */
const surfaceRef = ref<HTMLElement | null>(null)
const blockHandleRef = ref<InstanceType<typeof PrRichTextEditorBlockHandle> | null>(null)

function openBlockMenu(event: MouseEvent) {
  blockHandleRef.value?.openMenuForCursor(event.currentTarget as HTMLElement)
}

function editImageAt(pos: number) {
  editor.value?.chain().focus().setNodeSelection(pos).run()
  openSelectedImageProperties()
}

/*
 * "Écrire" / "Aperçu" / "Code HTML" (WAI-ARIA APG "Tabs", automatic activation). The preview shows
 * the HTML read-only with the content styles; the code is one block per line, loaded back into the
 * editor (cleaned by its schema) when leaving the tab, or when the form is sent from it.
 */
type EditorView = 'write' | 'preview' | 'source'
const VIEWS: EditorView[] = ['write', 'preview', 'source']
const currentView = ref<EditorView>('write')
const previewHtml = ref('')
const sourceCode = ref('')
/** The code as shown when the tab opened: unchanged, nothing to load back. */
let shownSource = ''
const tablistRef = ref<HTMLElement | null>(null)

const viewLabels = computed<Record<EditorView, string>>(() => ({
  write: messages.richTextEditor.viewWrite,
  preview: messages.richTextEditor.viewPreview,
  source: messages.richTextEditor.viewSource,
}))

function tabId(view: EditorView) {
  return `${fieldId.value}-tab-${view}`
}

function panelId(view: EditorView) {
  return `${fieldId.value}-panel-${view}`
}

/** Loads the "Code HTML" tab into the editor, as one step "Annuler" can undo. */
function applySource() {
  if (!editor.value || sourceCode.value === shownSource) return
  editor.value.commands.setContent(sourceCode.value, { emitUpdate: true })
  shownSource = sourceCode.value
  announce(messages.richTextEditor.sourceLoaded)
}

function showView(view: EditorView, focus: 'editor' | 'tab' | 'none' = 'none') {
  if (currentView.value === 'source' && view !== 'source') applySource()
  currentView.value = view
  blockHandleRef.value?.closeMenu(false)
  const instance = editor.value
  if (view === 'preview' && instance) previewHtml.value = instance.isEmpty ? '' : instance.getHTML()
  if (view === 'source' && instance) {
    sourceCode.value = htmlToSource(instance.isEmpty ? '' : instance.getHTML())
    shownSource = sourceCode.value
  }
  if (view !== 'write') instance?.view.dispatch(instance.state.tr.setMeta('bubbleMenu', 'hide').setMeta('addToHistory', false))
  if (focus === 'editor' && view === 'write') focusEditor()
  else if (focus === 'tab') void nextTick(() => tablistRef.value?.querySelector<HTMLElement>(`[id="${tabId(view)}"]`)?.focus())
}

function onTabKeydown(event: KeyboardEvent, index: number) {
  const target = {
    ArrowLeft: VIEWS[(index + VIEWS.length - 1) % VIEWS.length],
    ArrowRight: VIEWS[(index + 1) % VIEWS.length],
    Home: VIEWS[0],
    End: VIEWS[VIEWS.length - 1],
  }[event.key]
  if (!target) return
  event.preventDefault()
  showView(target, 'tab')
}

function onLabelClick() {
  if (currentView.value === 'write') focusEditor()
  else showView('write', 'editor')
}

/*
 * The hidden input always sends the latest HTML: a form sent from the "Code HTML" tab loads the code
 * first, and the value is written into the input (and the form data) directly, as Vue would patch
 * the input too late. `submit` is listened to in the capture phase, before the app's own handlers.
 */
const rootRef = ref<HTMLElement | null>(null)
const hiddenInputRef = ref<HTMLInputElement | null>(null)
let watchedForm: HTMLFormElement | null = null

function syncHiddenInput(): string | null {
  if (!props.name || !editor.value) return null
  if (currentView.value === 'source') applySource()
  const latest = editor.value.getHTML()
  html.value = latest
  if (hiddenInputRef.value) hiddenInputRef.value.value = latest

  return latest
}

function holdForm(event: Event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}

/**
 * What is still in a panel goes with the text: the form was sent without it, and without a word. An
 * image without its alternative text (a `novalidate` form), or still uploading, holds the form.
 */
function onFormSubmit(event: Event) {
  if (isUploadingImage.value) {
    holdForm(event)
    isFormWaiting.value = true
    // At the bottom of the editor, maybe far above the button that sent the form.
    void nextTick(() => formWaitingRef.value?.scrollIntoView?.({ block: 'nearest' }))

    return
  }

  const hasOpenPanel = Boolean(imagePanel.value) || isTablePanelOpen.value
  // First: loading the code afterwards would replace the text, and what the panels add to it.
  if (hasOpenPanel && currentView.value !== 'write') showView('write')
  // The focus stays on the button that sent the form, unless it was in the panel, which closes.
  if (imagePanel.value && !confirmImagePanel(Boolean(imagePanelRef.value?.contains(document.activeElement)), true)) {
    holdForm(event)

    return
  }
  if (isTablePanelOpen.value) confirmTablePanel(Boolean(tablePanelRef.value?.contains(document.activeElement)))
  if (hasOpenPanel || isBlocks) syncHiddenInput()
}

function onFormData(event: FormDataEvent) {
  const latest = syncHiddenInput()
  if (latest !== null && props.name) event.formData.set(props.name, latest)
}

function watchForm() {
  const form = rootRef.value?.closest('form') ?? null
  if (form === watchedForm) return
  watchedForm?.removeEventListener('submit', onFormSubmit, true)
  watchedForm?.removeEventListener('formdata', onFormData)
  form?.addEventListener('submit', onFormSubmit, true)
  if (isBlocks) form?.addEventListener('formdata', onFormData)
  watchedForm = form
}

onMounted(watchForm)
onUpdated(watchForm)

// Counted while the pasted (or dropped) HTML is read, just before `handlePaste` (or `handleDrop`) runs.
let pastedImagesDropped = 0

// An extension, not `editorProps.transformPastedHTML`: tiptap sets the editor props again after it has
// chained them with the extensions, so ours silently replaced the paste cleaning of the apps' extensions.
// The priority makes it run before theirs.
const PastedImageFilter = Extension.create({
  name: 'prPastedImageFilter',
  priority: 1000,
  transformPastedHTML(pasted) {
    const { html: kept, dropped } = dropUnreachableImages(pasted)
    pastedImagesDropped = dropped

    return kept
  },
})

/**
 * Says that images of a pasted text were left out, or clears the message of the previous paste.
 * Returns how many were.
 */
function reportDroppedImages(): number {
  const dropped = pastedImagesDropped
  pastedImagesDropped = 0
  uploadError.value = dropped > 0 ? messages.richTextEditor.pastedImagesDropped : null

  return dropped
}

/** Uploads the first of `count` pasted or dropped images: one at a time, as with the button, and says when others are left out. */
function insertFirstImage(file: File, count: number) {
  const isBusy = isUploadingImage.value
  if (!isBusy) void insertImageFromFile(file)

  // After the call, which clears the message. An upload refused at once keeps its own message.
  if (isBusy || (count > 1 && isUploadingImage.value)) uploadError.value = messages.richTextEditor.pastedImagesDropped
}

// What the hidden input submits. Without a v-model (a plain Blade form passing the initial
// HTML once), `modelValue` never follows the edits, so the form would post the original text.
const html = ref(props.modelValue)

const editor = useEditor({
  content: props.modelValue,
  editable: !props.disabled,
  extensions: [
    StarterKit.configure({ link: false, codeBlock: false }),
    // No target="_blank" rel="nofollow" added to every link (tiptap's default): a link of the site opens
    // in place and search engines follow it. A link that came with its own target keeps it.
    Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { target: null, rel: null } }),
    AccessibleImage.configure({ minWidth: 80, maxWidth: PR_IMAGE_WIDTHS.full }),
    AccessibleYoutube.configure({ nocookie: true, width: 640, height: 360, defaultTitle: messages.richTextEditor.youtubeDefaultTitle }),
    TableKit.configure({ table: false, tableHeader: false }),
    AccessibleTable.configure({ resizable: true }),
    ScopedTableHeader,
    Placeholder.configure({ placeholder: props.placeholder ?? (isBlocks ? messages.richTextEditor.blocksPlaceholder : messages.richTextEditor.placeholder) }),
    isExtendedColors ? Highlight.configure({ multicolor: true }) : Highlight,
    TextStyleKit.configure({ fontFamily: false, fontSize: false, lineHeight: false, backgroundColor: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TaskList,
    AccessibleTaskItem.configure({
      nested: true,
      a11y: { checkboxLabel: node => messages.richTextEditor.taskCheckbox(taskText(node)) },
    }),
    CodeBlock,
    CharacterCount,
    Details.configure({
      persist: true,
      renderToggleButton: ({ element, isOpen }) => {
        element.setAttribute('aria-label', isOpen ? messages.richTextEditor.detailsCollapse : messages.richTextEditor.detailsExpand)
      },
    }),
    DetailsSummary,
    DetailsContent,
    Subscript,
    Superscript,
    Typography,
    Emoji.configure({ emojis: defaultEmojis, enableEmoticons: true }),
    Callout.configure({
      prefixes: {
        info: messages.richTextEditor.calloutPrefixInfo,
        success: messages.richTextEditor.calloutPrefixSuccess,
        warning: messages.richTextEditor.calloutPrefixWarning,
        danger: messages.richTextEditor.calloutPrefixDanger,
      },
    }),
    ...(isBlocks
      ? [
          SlashCommand.configure({ items: () => allSlashItems.value, renderer: slashRenderer, floatingUi: slashFloatingUi }),
          BlockKeys.configure({ onMove: announceMove }),
        ]
      : []),
    PastedImageFilter,
    ...props.extensions,
  ],
  editorProps: {
    attributes: () => contentAttributes(),
    handleKeyDown(_view, event) {
      // Alt+F10 goes to the toolbar of the selected text (the usual shortcut of rich text editors).
      if (isBlocks && event.altKey && event.key === 'F10') return focusSelectionToolbar()

      return false
    },
    handlePaste(_view, event, slice) {
      const dropped = reportDroppedImages()
      const files = imageFilesOf(event.clipboardData)

      // Word and Excel put a picture of the copied text next to the text itself: the text wins.
      if (!files[0] || !isBlankSlice(slice)) return false

      // The HTML and the files describe the same images: the longer list is their number.
      insertFirstImage(files[0], Math.max(files.length, dropped))

      return true
    },
    handleDrop(_view, event) {
      reportDroppedImages()
      const file = event.dataTransfer?.files?.[0]

      if (!file || !file.type.startsWith('image/')) {
        return false
      }

      event.preventDefault()

      insertFirstImage(file, imageFilesOf(event.dataTransfer).length)

      return true
    },
  },
  onCreate: ({ editor: instance }) => checkContent(instance),
  onTransaction: ({ editor: instance, transaction, appendedTransactions }) => {
    for (const change of [transaction, ...appendedTransactions]) {
      followPanelImage(change)
      followPanelTable(change)
    }
    if (!transaction.docChanged) return
    checkContent(instance)
    // The person went on working: a link or a video refused earlier is no longer the subject.
    addressError.value = null
  },
  onBlur: ({ editor: instance }) => closeSlashMenuOnBlur(instance),
  onUpdate: ({ editor: instance }) => {
    html.value = instance.getHTML()
    emit('update:modelValue', html.value)
  },
})


watch(() => props.modelValue, (value) => {
  // The value this editor has just sent, coming back through the `v-model`: `getHTML()` below reads
  // the whole text again, which is felt at each letter of a long one.
  if (value === html.value) return
  html.value = value
  if (editor.value && value !== editor.value.getHTML()) {
    editor.value.commands.setContent(value, { emitUpdate: false })
  }
})

// ProseMirror reads `attributes` on each update: refresh them when the label or messages change.
watch(() => [props.label, errorText.value, props.hint, props.required, props.disabled], () => {
  editor.value?.view.dispatch(editor.value.state.tr.setMeta('addToHistory', false))
})

watch(() => props.disabled, (disabled) => {
  editor.value?.setEditable(!disabled)
})

onBeforeUnmount(() => {
  editor.value?.destroy()
  document.removeEventListener('click', closeEmojiPickerOnOutsideClick)
  watchedForm?.removeEventListener('submit', onFormSubmit, true)
  watchedForm?.removeEventListener('formdata', onFormData)
  clearTimeout(announceTimer)
})

function focusEditor() {
  editor.value?.chain().focus().run()
}

/*
 * Toolbar keyboard pattern (WAI-ARIA APG "Toolbar"): one tab stop for the whole toolbar, the
 * arrow keys (and Home/End) move between its controls, and Tab comes back to the control used last.
 * Controls are marked `data-toolbar-item`; disabled ones are skipped.
 */
const toolbarActiveIndex = ref(0)

function toolbarItems(): HTMLElement[] {
  return Array.from(toolbarRef.value?.querySelectorAll<HTMLElement>('[data-toolbar-item]') ?? [])
}

function isEnabled(item: HTMLElement) {
  return !(item as HTMLButtonElement).disabled
}

function syncToolbarTabStops() {
  const items = toolbarItems()
  let index = Math.min(toolbarActiveIndex.value, items.length - 1)
  // The remembered control got disabled (undo with nothing left to undo): keep a tab stop anyway.
  if (items[index] && !isEnabled(items[index])) {
    const firstEnabled = items.findIndex(isEnabled)
    if (firstEnabled !== -1) index = firstEnabled
  }
  items.forEach((item, itemIndex) => item.setAttribute('tabindex', itemIndex === index ? '0' : '-1'))
}

onMounted(syncToolbarTabStops)
onUpdated(syncToolbarTabStops)

function onToolbarFocusin(event: FocusEvent) {
  const index = toolbarItems().indexOf(event.target as HTMLElement)
  if (index === -1) return
  toolbarActiveIndex.value = index
  syncToolbarTabStops()
  // On a phone, the browser left the button's last pixels out of the row. Not for a click: the button
  // would move away before the mouse button is released.
  const button = event.target as HTMLElement
  if (button.matches(':focus-visible')) button.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

function onToolbarKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (!target.matches('[data-toolbar-item]')) return

  const items = toolbarItems().filter(isEnabled)
  const current = items.indexOf(target)
  if (current === -1) return

  const next = {
    ArrowRight: (current + 1) % items.length,
    ArrowLeft: (current - 1 + items.length) % items.length,
    Home: 0,
    End: items.length - 1,
  }[event.key]
  if (next === undefined) return

  event.preventDefault()
  items[next].focus()
}

/*
 * Image alternative text: the editor never inserts an image without an `alt`. After the upload, a
 * panel under the toolbar asks for it, or for an explicit "decorative image" choice (`alt=""`); the
 * same panel edits the `alt` and the width of the selected image (the keyboard alternative to the
 * resize handles).
 */
type ImagePanel = { mode: 'insert', src: string } | { mode: 'edit', position: number }

const imagePanel = ref<ImagePanel | null>(null)
const imagePanelRef = ref<HTMLElement | null>(null)
const imageAlt = ref('')
const imageIsDecorative = ref(false)
const imageCaption = ref('')
const imageWidth = ref<PrImageWidth | null>(null)
const imageAltError = ref<string | undefined>(undefined)
let imagePanelReturnFocus: HTMLElement | null = null

/** Height of the bar stuck to the top: the fields of the panels stop under it (rich-text-editor.css). */
const stickyBarHeight = ref(0)

// Followed all along: an upload may end, and open the panel, while another tab hides the bar, and a phone
// may be turned. The last height is kept for a form sent from that tab, which shows the bar again.
watch(toolbarRef, (toolbar, _previous, onCleanup) => {
  const bar = toolbar?.closest<HTMLElement>('.pr-rich-text-editor__toolbar-bar, .pr-rich-text-editor__topbar')
  if (!bar || typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(() => { stickyBarHeight.value = bar.offsetHeight || stickyBarHeight.value })
  observer.observe(bar)
  onCleanup(() => observer.disconnect())
})

function focusImageAltInput() {
  imagePanelRef.value?.querySelector<HTMLInputElement>('input[type="text"]')?.focus()
}

async function openImagePanel(panel: ImagePanel, alt: string | null = null, width: PrImageWidth | null = null, caption = '') {
  const active = document.activeElement
  imagePanelReturnFocus = active instanceof HTMLElement && toolbarRef.value?.contains(active) ? active : null
  imagePanel.value = panel
  imageAlt.value = alt ?? ''
  imageIsDecorative.value = alt === ''
  imageCaption.value = caption
  imageWidth.value = width
  imageAltError.value = undefined
  await nextTick()
  if (imageIsDecorative.value) imagePanelRef.value?.querySelector<HTMLElement>('[role="checkbox"], input[type="checkbox"]')?.focus()
  else focusImageAltInput()
}

function closeImagePanel(returnFocus: boolean) {
  imagePanel.value = null
  if (returnFocus && imagePanelReturnFocus?.isConnected) imagePanelReturnFocus.focus()
  else if (returnFocus) focusEditor()
  imagePanelReturnFocus = null
}

function imagePositions(doc: ProseMirrorNode, src: unknown): number[] {
  const positions: number[] = []
  doc.descendants((node, position) => {
    if (node.type.name === AccessibleImage.name && node.attrs.src === src) positions.push(position)
  })

  return positions
}

/** The text can change while the panel is open: it stays on its image, and closes when that image is removed. */
function followPanelImage(change: Transaction) {
  const panel = imagePanel.value
  if (panel?.mode !== 'edit' || !change.docChanged) return

  const mapped = change.mapping.mapResult(panel.position)
  let position: number | undefined = mapped.pos
  if (mapped.deleted) {
    // Also the case of an image resized, moved, or loaded back with the HTML code: it is still there.
    const src = change.before.nodeAt(panel.position)?.attrs.src
    const before = imagePositions(change.before, src)
    const after = imagePositions(change.doc, src)
    position = before.length === after.length ? after[before.indexOf(panel.position)] : undefined
  }

  if (position === undefined) closeImagePanel(false)
  else imagePanel.value = { mode: 'edit', position }
}

function insertImage(src: string, alt: string, width: PrImageWidth | null = null, caption = '', focusText = true, keepSelection = false) {
  const instance = editor.value
  if (!instance) return

  const image = {
    type: AccessibleImage.name,
    attrs: { src, alt, caption: caption.trim(), ...(width ? imageWidthAttributes(width) : {}) },
  }
  const chain = instance.chain().focus(focusText ? null : false)
  if (keepSelection) chain.insertContentAt(instance.state.selection.to, image).run()
  else chain.insertContent(image).run()
}

/**
 * Returns whether the image is in the text: without its alternative text, the panel asks for it.
 * `keepSelection`: the image goes after the selected text instead of replacing it. When the form is
 * sent, the page leaves before the person could see the loss and undo it.
 */
function confirmImagePanel(focusText = true, keepSelection = false): boolean {
  const panel = imagePanel.value
  if (!panel || !editor.value) return true

  const alt = imageIsDecorative.value ? '' : imageAlt.value.trim()
  if (!imageIsDecorative.value && !alt) {
    imageAltError.value = messages.richTextEditor.imageAltRequired
    // Once displayed: the panel may be coming back from another tab.
    void nextTick(focusImageAltInput)

    return false
  }

  if (panel.mode === 'insert') {
    insertImage(panel.src, alt, imageWidth.value, imageCaption.value, focusText, keepSelection)
  }
  else {
    const width = imageWidth.value
    editor.value.chain().focus(focusText ? null : false).command(({ tr }) => {
      const node = tr.doc.nodeAt(panel.position)
      if (node?.type.name !== AccessibleImage.name) return false
      tr.setNodeMarkup(panel.position, undefined, { ...node.attrs, alt, caption: imageCaption.value.trim(), ...(width ? imageWidthAttributes(width) : {}) })

      return true
    }).run()
  }

  closeImagePanel(false)

  return true
}

function onImagePanelKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeImagePanel(true)
  }
  else if (event.key === 'Enter' && (event.target as HTMLElement).matches('input[type="text"]')) {
    // Enter in the text field confirms, without submitting the form around the editor.
    event.preventDefault()
    confirmImagePanel()
  }
}

function openSelectedImageProperties() {
  const instance = editor.value
  if (!instance?.isActive(AccessibleImage.name)) return

  const position = instance.state.selection.from
  const node = instance.state.doc.nodeAt(position)
  if (node?.type.name !== AccessibleImage.name) return

  const width = (Object.keys(PR_IMAGE_WIDTHS) as PrImageWidth[]).find(key => PR_IMAGE_WIDTHS[key] === Number(node.attrs.width)) ?? null
  openImagePanel({ mode: 'edit', position }, typeof node.attrs.alt === 'string' ? node.attrs.alt : null, width, typeof node.attrs.caption === 'string' ? node.attrs.caption : '')
}

/*
 * Table panel: the caption of the table holding the cursor (RGAA 5.4) and the width of its current
 * column, the keyboard alternative to dragging the column border.
 */
const TABLE_COLUMN_WIDTHS: { width: PrColumnWidth | 'auto', label: string }[] = [
  { width: 'narrow', label: messages.richTextEditor.tableColumnNarrow },
  { width: 'medium', label: messages.richTextEditor.tableColumnMedium },
  { width: 'wide', label: messages.richTextEditor.tableColumnWide },
  { width: 'auto', label: messages.richTextEditor.tableColumnAuto },
]

const isTablePanelOpen = ref(false)
const tablePanelRef = ref<HTMLElement | null>(null)
const tableCaption = ref('')
const tableColumnWidth = ref<PrColumnWidth | 'auto' | null>(null)
let tablePanelReturnFocus: HTMLElement | null = null
// The cell the panel is about: the cursor may be elsewhere when the panel is saved.
let tablePanelPosition = 0
// Only a width chosen in the panel is saved: the one shown may be out of date, or another column's.
let isColumnWidthChosen = false

/** Width of the column holding the cursor, as one of the panel's choices (`null`: another width). */
function currentColumnWidth(): PrColumnWidth | 'auto' | null {
  const cell = editor.value?.getAttributes('tableCell').colwidth ?? editor.value?.getAttributes('tableHeader').colwidth
  const pixels = Array.isArray(cell) ? Number(cell[0]) : 0
  if (!pixels) return 'auto'

  return (Object.keys(PR_COLUMN_WIDTHS) as PrColumnWidth[]).find(key => PR_COLUMN_WIDTHS[key] === pixels) ?? null
}

async function openTablePanel() {
  const instance = editor.value
  if (!instance?.isActive('table')) return

  const active = document.activeElement
  tablePanelReturnFocus = active instanceof HTMLElement && toolbarRef.value?.contains(active) ? active : null
  tableCaption.value = String(instance.getAttributes('table').caption ?? '')
  tableColumnWidth.value = currentColumnWidth()
  tablePanelPosition = instance.state.selection.from
  isColumnWidthChosen = false
  isTablePanelOpen.value = true
  await nextTick()
  tablePanelRef.value?.querySelector<HTMLInputElement>('input[type="text"]')?.focus()
}

/** For the column holding the cursor at that moment, wherever it goes before the panel is saved. */
function chooseColumnWidth(width: PrColumnWidth | 'auto') {
  tableColumnWidth.value = width
  isColumnWidthChosen = true
  const instance = editor.value
  if (!instance) return
  const { doc, selection } = instance.state
  if (tableStartAt(doc, selection.from) === tableStartAt(doc, tablePanelPosition)) tablePanelPosition = selection.from
}

function closeTablePanel(returnFocus: boolean) {
  isTablePanelOpen.value = false
  if (returnFocus && tablePanelReturnFocus?.isConnected) tablePanelReturnFocus.focus()
  else if (returnFocus) focusEditor()
  tablePanelReturnFocus = null
}

function tableStartAt(doc: ProseMirrorNode, position: number): number | null {
  return position <= doc.content.size ? findTable(doc.resolve(position))?.pos ?? null : null
}

function tableStarts(doc: ProseMirrorNode): number[] {
  const starts: number[] = []
  doc.descendants((node, position) => {
    if (node.type.name === 'table') starts.push(position)
  })

  return starts
}

/** Like the image panel: it stays on its table when the text changes, and closes when that table is removed. */
function followPanelTable(change: Transaction) {
  if (!isTablePanelOpen.value || !change.docChanged) return

  const start = tableStartAt(change.before, tablePanelPosition)
  const mapped = change.mapping.map(tablePanelPosition)
  if (tableStartAt(change.doc, mapped) !== null) {
    tablePanelPosition = mapped

    return
  }

  // The whole text loaded back (the HTML code, a value of the app): the table is still there.
  const before = tableStarts(change.before)
  const after = tableStarts(change.doc)
  const newStart = start !== null && before.length === after.length ? after[before.indexOf(start)] : undefined
  const table = newStart === undefined ? null : change.doc.nodeAt(newStart)
  if (start === null || newStart === undefined || !table) {
    closeTablePanel(false)

    return
  }
  const inside = Math.min(newStart + tablePanelPosition - start, newStart + table.nodeSize - 1)
  tablePanelPosition = Selection.near(change.doc.resolve(inside), -1).from
}

function confirmTablePanel(focusText = true) {
  const instance = editor.value
  if (!instance) return

  const width = tableColumnWidth.value
  const { selection } = instance.state
  // The commands work where the cursor is: back in the panel's cell for them, when it has left it.
  const hasLeft = selection.from !== tablePanelPosition
  const chain = instance.chain().focus(focusText ? null : false)
  if (hasLeft) {
    chain.command(({ tr }) => {
      tr.setSelection(Selection.near(tr.doc.resolve(tablePanelPosition)))

      return true
    })
  }
  chain.setTableCaption(tableCaption.value)
  if (isColumnWidthChosen && width !== null) chain.setColumnWidth(width === 'auto' ? null : width)
  if (hasLeft) {
    chain.command(({ tr }) => {
      // Neither command moves the text: the same positions.
      tr.setSelection(Selection.fromJSON(tr.doc, selection.toJSON()))

      return true
    })
  }
  chain.run()
  closeTablePanel(false)
}

function onTablePanelKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeTablePanel(true)
  }
  else if (event.key === 'Enter' && (event.target as HTMLElement).matches('input[type="text"]')) {
    event.preventDefault()
    confirmTablePanel()
  }
}

/**
 * Uploads `file` through the `uploadImage` prop and, on success, asks for its
 * alternative text before inserting it at the current cursor position. With
 * `alt` (`''` for a decorative image), inserts it right away instead. Used by
 * the toolbar's image button, drag-and-drop and paste, also exposed (see
 * `defineExpose` below) so a consumer with its own image-picking UI (e.g. a
 * media library) can drive the same upload-then-insert flow, and so tests can
 * exercise it without simulating a real file input/drag-and-drop. Resolves
 * with the uploaded URL once the upload is done.
 */
async function insertImageFromFile(file: File, alt?: string): Promise<string | null> {
  const url = await handleImageUpload(file)

  if (url) {
    if (alt !== undefined) insertImage(url, alt)
    else void openImagePanel({ mode: 'insert', src: url })
  }

  return url
}

function pickAndUploadImage() {
  // `aria-disabled` rather than `disabled` while uploading: the button keeps the focus.
  if (isUploadingImage.value) return

  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/jpeg,image/png,image/webp'
  input.addEventListener('change', async () => {
    const file = input.files?.[0]

    if (!file) {
      return
    }

    await insertImageFromFile(file)
  })
  input.click()
}

function promptForYoutubeVideo() {
  const url = window.prompt(messages.richTextEditor.youtubePrompt)?.trim()

  if (!url) {
    return
  }

  // Before asking for a title: another site's video (Vimeo...) cannot be shown.
  addressError.value = getEmbedUrlFromYoutubeUrl({ url }) ? null : messages.richTextEditor.youtubeRefused
  if (addressError.value) return

  const title = window.prompt(messages.richTextEditor.youtubeTitlePrompt, messages.richTextEditor.youtubeDefaultTitle)

  if (title === null) {
    return
  }

  // `title` is an attribute of `AccessibleYoutube`, not of tiptap's command options type.
  const options = { src: url, title: title.trim() || messages.richTextEditor.youtubeDefaultTitle }
  editor.value?.chain().focus().setYoutubeVideo(options).run()
}

function promptForLink() {
  const instance = editor.value
  if (!instance) return

  // Before asking for the address: an image, inline code or a code block cannot carry a link, whatever it is.
  const canCarryLink = instance.isActive('link') || instance.can().setMark('link')
  addressError.value = canCarryLink ? null : messages.richTextEditor.linkNotHere
  if (!canCarryLink) return

  const previousUrl = instance.getAttributes('link').href ?? ''
  const url = window.prompt(messages.richTextEditor.linkPrompt, previousUrl)?.trim()

  if (url === undefined) {
    return
  }

  if (url === '') {
    instance.chain().focus().extendMarkRange('link').unsetLink().run()

    return
  }

  const href = completeHref(url)
  if (!isAllowedUri(href)) {
    addressError.value = messages.richTextEditor.linkRefused

    return
  }

  if (instance.state.selection.empty && !instance.isActive('link')) {
    insertLinkedAddress(instance, url, href)

    return
  }

  instance.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

/** Nothing selected to carry the link: the address itself becomes its text. */
function insertLinkedAddress(instance: Editor, text: string, href: string) {
  const { from } = instance.state.selection
  const end = from + text.length

  instance.chain().focus()
    .command(({ tr }) => {
      tr.insertText(text)

      return true
    })
    .setTextSelection({ from, to: end })
    .setLink({ href })
    .setTextSelection(end)
    // What is typed next is not part of the link.
    .command(({ tr, state }) => {
      tr.removeStoredMark(state.schema.marks.link)

      return true
    })
    .run()
}

function insertTable() {
  editor.value?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
}

function unsetTextColor() {
  editor.value?.chain().focus().unsetColor().run()
}

function toggleDetails() {
  if (editor.value?.isActive('details')) {
    editor.value.chain().focus().unsetDetails().run()
  }
  else {
    editor.value?.chain().focus().setDetails().run()
  }
}

/*
 * Emoji picker and text color menu: menu buttons (WAI-ARIA APG "Menu Button"). Opening one focuses
 * its first item (the last one with ArrowUp), the arrow keys and Home/End move between items, Escape
 * closes it and gives the focus back to its button, Tab closes it and moves on.
 */
function useToolbarMenu(isOpen: Ref<boolean>, menuRef: Ref<HTMLElement | null>, triggerRef: Ref<HTMLButtonElement | null>, shift: Ref<number>) {
  const items = (): HTMLElement[] => Array.from(menuRef.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])

  function focusItem(index: number) {
    const all = items()
    all.forEach((item, itemIndex) => item.setAttribute('tabindex', itemIndex === index ? '0' : '-1'))
    all[index]?.focus()
  }

  /**
   * Puts the open popover under its button, moved left until it fits the viewport, with an 8 px margin
   * on both sides. On a phone it starts from the edge of the bar, not from its button.
   */
  function keepOnScreen() {
    const rect = menuRef.value?.getBoundingClientRect()
    const trigger = triggerRef.value?.getBoundingClientRect()
    if (!rect || !trigger) return
    const margin = 8
    const left = Math.max(margin, Math.min(trigger.left, document.documentElement.clientWidth - margin - rect.width))
    shift.value = rect.left - left
  }

  async function open(focus: 'first' | 'last' | number = 'first') {
    shift.value = 0
    isOpen.value = true
    await nextTick()
    keepOnScreen()
    focusItem(focus === 'first' ? 0 : focus === 'last' ? items().length - 1 : focus)
  }

  function close(returnFocus: boolean) {
    isOpen.value = false
    if (returnFocus) triggerRef.value?.focus()
  }

  function toggle() {
    if (isOpen.value) close(false)
    else void open()
  }

  function onTriggerKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    void open(event.key === 'ArrowDown' ? 'first' : 'last')
  }

  function onMenuKeydown(event: KeyboardEvent) {
    const all = items()
    const current = all.indexOf(event.target as HTMLElement)

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)

      return
    }

    if (event.key === 'Tab') {
      close(false)

      return
    }

    // Picked on keydown, the key's default action cancelled: the item gives the focus back to the
    // text, where the browser's own handling of the same Enter would add a line break.
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      ;(event.target as HTMLElement).click()

      return
    }

    const next = {
      ArrowRight: (current + 1) % all.length,
      ArrowDown: (current + 1) % all.length,
      ArrowLeft: (current - 1 + all.length) % all.length,
      ArrowUp: (current - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key]
    if (next === undefined) return

    // Not up to the toolbar, whose own arrow keys would move away from the menu.
    event.preventDefault()
    event.stopPropagation()
    focusItem(next)
  }

  return { open, close, toggle, onTriggerKeydown, onMenuKeydown }
}

const emojiMenu = useToolbarMenu(isEmojiPickerOpen, emojiMenuRef, emojiTriggerRef, emojiPopoverShift)
const colorMenu = useToolbarMenu(isColorMenuOpen, colorMenuRef, colorTriggerRef, colorPopoverShift)

// A function, like `editor.isActive()` in the template: the editor's state is not reactive, the
// component renders again on each transaction.
function currentTextColor(): PrTextColorName | null {
  return textColorNamed(editor.value?.getAttributes('textStyle').color as string | undefined)
}

function setTextColor(color: PrTextColorName) {
  const entry = PR_TEXT_COLORS.find(item => item.name === color)
  if (entry) editor.value?.chain().focus().setColor(entry.light).run()
  isColorMenuOpen.value = false
}

/*
 * `colors="extended"`: the text and highlight colors in a `PrColorPicker`, in a popover. A pick
 * applies to the selection the editor kept while the popover had the focus, and the popover gives
 * the focus back to its button, as any menu button does.
 */
const isTextColorPickerOpen = ref(false)
const isHighlightPickerOpen = ref(false)
// An uncolored highlight: the yellow of `editor-content.css` (`--pr-yellow-200`).
const PLAIN_HIGHLIGHT = '#ffe38a'
// The light theme's text (`--pr-neutral-900`), the one on the white « paper ».
const PAPER_TEXT = '#0f172a'

function currentTextColorValue(): string | null {
  return toHexColor(editor.value?.getAttributes('textStyle').color as string | undefined)
}

function currentHighlightColor(): string | null {
  if (!editor.value?.isActive('highlight')) return null

  return toHexColor(editor.value.getAttributes('highlight').color as string | undefined) ?? PLAIN_HIGHLIGHT
}

function pickTextColor(value: string | null) {
  if (value) editor.value?.chain().setColor(value).run()
  else editor.value?.chain().unsetColor().run()
  isTextColorPickerOpen.value = false
}

function pickHighlightColor(value: string | null) {
  if (value) editor.value?.chain().setHighlight({ color: value }).run()
  else editor.value?.chain().unsetHighlight().run()
  isHighlightPickerOpen.value = false
}

function insertEmoji(name: string) {
  editor.value?.chain().focus().setEmoji(name).run()
  isEmojiPickerOpen.value = false
}

// Exposed for advanced consumer use (e.g. programmatic focus/insert/upload)
// and for tests: driving the tiptap `Editor` instance directly through its
// command API is the standard way to exercise a tiptap-based editor, since
// jsdom cannot simulate real contenteditable typing/selection behavior.
defineExpose({ editor, insertImageFromFile })

// `border`/`border-transparent` are marked important (`!`): Bootstrap ships
// its own `.border{border:1px solid #dee2e6!important}` utility class under
// the EXACT same name. In a host page that loads Bootstrap (like
// Formation), a plain `<button class="... border border-transparent ...">`
// collides with it and loses, showing Bootstrap's gray border instead of
// ours. `!` makes sure our own border color always wins regardless of what
// utility CSS the host page loads. This is safe here because nothing else
// on this button (hover, active) ever sets border-color, so there's no
// internal fight to break.
//
// `bg-[transparent]` (arbitrary value) instead of the named `bg-transparent`
// utility: Bootstrap also ships `.bg-transparent{background-color:
// transparent!important}` under that exact name. It looked harmless at
// first (same value at idle), but its `!important` also permanently beats
// our OWN non-important hover/active backgrounds below, not just at idle,
// which silently killed hover on Formation while looking fine in Storybook
// (no Bootstrap there). Using the bracket form changes the compiled class
// name so Bootstrap's `.bg-transparent` selector no longer matches this
// element at all, sidestepping the collision instead of fighting it with
// `!important` (which would have meant marking hover/active important too,
// risking active losing to hover when both apply at once).
const toolbarButtonClass = 'pr-rich-text-editor__btn pr:inline-flex pr:h-9 pr:w-9 pr:items-center pr:justify-center pr:rounded-[var(--pr-radius-md)] pr:border! pr:border-transparent! pr:bg-[transparent] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:hover:not-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:disabled:cursor-not-allowed pr:disabled:opacity-40 pr:aria-disabled:cursor-progress'
// `!` needed: see comment above `calloutVariantClass`, same base-class collision.
const issueClass = 'pr:m-0 pr:border-t pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-warning)]'

const toolbarButtonActiveClass = 'pr:bg-[var(--pr-color-primary)]! pr:text-[color:var(--pr-color-primary-contrast)]!'
</script>

<template>
  <!-- minmax(0, 1fr): an implicit grid column grows with its widest content, so a large image or table would
       widen the editor past its container. -->
  <div ref="rootRef" class="pr-rich-text-editor pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]" :class="{ 'pr-rich-text-editor--blocks': isBlocks }">
    <PrLabel
      v-if="label"
      :id="labelId"
      :for="fieldId"
      :required="required"
      :disabled="disabled"
      @click="onLabelClick"
    >
      {{ label }}
    </PrLabel>
    <div
      v-bind="$attrs"
      class="pr-rich-text-editor__root pr:rounded-[var(--pr-radius-lg)] pr:border! pr:bg-[var(--pr-color-surface)]"
      :class="[errorText ? 'pr:border-[var(--pr-color-danger)]!' : 'pr:border-[var(--pr-color-border-strong)]!', disabled ? 'pr:opacity-60' : '']"
      :aria-disabled="disabled || undefined"
    >
      <!--
        `rounded-t-[...]` here (rather than `overflow-hidden` on the root
        above) is deliberate: `position: sticky` on this toolbar stops
        working the moment ANY ancestor has `overflow` other than `visible`:
        it changes what "nearest scrolling ancestor" sticky sticks to, and
        the root here never scrolls on its own, so sticky would silently
        become a no-op. Rounding the toolbar's own top corners keeps the
        card look without needing the root to clip it.

        `top-[var(--pr-rich-text-editor-sticky-offset,0px)]`: a host page
        can have its own fixed header (Formation's `.top-navbar` is 60px and
        `position:fixed`, sitting at the same `top:0` this toolbar would
        stick to). Sticking at a bare `top-0` then means an equally-fixed
        host header with a higher z-index paints over this toolbar the
        moment it sticks, so it just looks like sticky "does nothing". A
        page with such a header can set
        `--pr-rich-text-editor-sticky-offset: 60px` (its own header's
        height) on any ancestor of this component to stick the toolbar
        right below it instead; it defaults to `0px` for pages without one.

        Keyboard: one tab stop, arrow keys between controls (see `onToolbarKeydown`). Toggle
        buttons carry `aria-pressed`.
      -->
      <!--
        Blocks variant: the tabs, then the formatting toolbar (formattingToolbar, below), or only a
        small toolbar (the block menu for the keyboard, undo, redo) when it is turned off: the
        formatting is then in the "/" menu and in the toolbar over selected text.
      -->
      <div
        v-if="isBlocks"
        class="pr-rich-text-editor__topbar pr:z-10 pr:flex pr:flex-wrap pr:items-center pr:justify-between pr:gap-[var(--pr-space-2)] pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-2)]"
        :class="formattingToolbar ? 'pr:rounded-t-[var(--pr-radius-lg)]' : 'pr:sticky pr:top-[var(--pr-rich-text-editor-sticky-offset,0px)] pr:rounded-t-[var(--pr-radius-lg)]'"
      >
        <div ref="tablistRef" class="pr-rich-text-editor__tabs pr:flex pr:flex-wrap pr:gap-[var(--pr-space-1)]" role="tablist" :aria-label="label ? `${messages.richTextEditor.views} : ${label}` : messages.richTextEditor.views">
          <button
            v-for="(view, index) in VIEWS"
            :id="tabId(view)"
            :key="view"
            type="button"
            role="tab"
            class="pr-rich-text-editor__tab pr:min-h-9 pr:rounded-[var(--pr-radius-md)] pr:border! pr:border-transparent! pr:bg-[transparent] pr:px-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:motion-reduce:transition-none"
            :class="currentView === view ? 'pr:bg-[var(--pr-color-surface-subtle)]! pr:text-[color:var(--pr-color-text)]! pr:border-[var(--pr-color-border-strong)]!' : ''"
            :aria-selected="currentView === view"
            :aria-controls="panelId(view)"
            :tabindex="currentView === view ? 0 : -1"
            @click="showView(view, view === 'write' ? 'editor' : 'none')"
            @keydown="onTabKeydown($event, index)"
          >
            {{ viewLabels[view] }}
          </button>
        </div>
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- a toolbar (roving focus): arrow keys move between its controls (WAI-ARIA toolbar pattern) -->
        <div
          v-if="!formattingToolbar"
          ref="toolbarRef"
          class="pr-rich-text-editor__toolbar pr:flex pr:items-center pr:gap-[var(--pr-space-1)]"
          role="toolbar"
          :aria-label="messages.richTextEditor.toolbar"
          @keydown="onToolbarKeydown"
          @focusin="onToolbarFocusin"
        >
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled || currentView !== 'write'"
                  :title="messages.richTextEditor.blockMenu" :aria-label="messages.richTextEditor.blockMenu"
                  aria-haspopup="menu" @click="openBlockMenu">
            <GripVertical :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor?.can().undo() || currentView !== 'write'"
                  :title="messages.richTextEditor.undo" :aria-label="messages.richTextEditor.undo" @click="editor?.chain().focus().undo().run()">
            <Undo2 :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor?.can().redo() || currentView !== 'write'"
                  :title="messages.richTextEditor.redo" :aria-label="messages.richTextEditor.redo" @click="editor?.chain().focus().redo().run()">
            <Redo2 :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- On a phone the toolbar is one row that scrolls sideways (rich-text-editor.css): this bar, which
           does not scroll, sticks to the top and holds its two menus, which the row would cut. -->
      <div
        v-if="!isBlocks || formattingToolbar"
        v-show="!isBlocks || currentView === 'write'"
        class="pr-rich-text-editor__toolbar-bar pr:sticky pr:top-[var(--pr-rich-text-editor-sticky-offset,0px)] pr:z-10 pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)]"
        :class="isBlocks ? '' : 'pr:rounded-t-[var(--pr-radius-lg)]'"
      >
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- a toolbar (roving focus): arrow keys move between its controls (WAI-ARIA toolbar pattern) -->
        <div
          ref="toolbarRef"
          class="pr-rich-text-editor__toolbar pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-1)] pr:p-[var(--pr-space-2)]"
          role="toolbar"
          :aria-label="messages.richTextEditor.toolbar"
          @keydown="onToolbarKeydown"
          @focusin="onToolbarFocusin"
        >
          <template v-if="isBlocks">
            <button type="button" data-toolbar-item :class="[toolbarButtonClass, 'pr:w-auto! pr:gap-[var(--pr-space-1)] pr:px-[var(--pr-space-2)]! pr:font-semibold']" :disabled="!editor || disabled"
                    :aria-haspopup="'listbox'" @click="insertBlockFromToolbar">
              <Plus :size="16" aria-hidden="true" />
              {{ messages.richTextEditor.insertBlock }}
            </button>
            <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                    :title="messages.richTextEditor.blockMenu" :aria-label="messages.richTextEditor.blockMenu"
                    aria-haspopup="menu" @click="openBlockMenu">
              <GripVertical :size="16" aria-hidden="true" />
            </button>
            <span class="pr:mx-[var(--pr-space-1)] pr:h-6 pr:w-px pr:bg-[var(--pr-color-border)]" aria-hidden="true" />
          </template>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('heading', { level: 2 }) ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('heading', { level: 2 }))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.heading" :aria-label="messages.richTextEditor.heading" @click="editor?.chain().focus().toggleHeading({ level: 2 }).run()">
            <Heading2 :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('heading', { level: 3 }) ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('heading', { level: 3 }))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.subheading" :aria-label="messages.richTextEditor.subheading" @click="editor?.chain().focus().toggleHeading({ level: 3 }).run()">
            <Heading3 :size="16" aria-hidden="true" />
          </button>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('bold') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('bold'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.bold" :aria-label="messages.richTextEditor.bold" @click="editor?.chain().focus().toggleBold().run()">
            <Bold :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('italic') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('italic'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.italic" :aria-label="messages.richTextEditor.italic" @click="editor?.chain().focus().toggleItalic().run()">
            <Italic :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('subscript') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('subscript'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.subscript" :aria-label="messages.richTextEditor.subscript" @click="editor?.chain().focus().toggleSubscript().run()">
            <SubscriptIcon :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('superscript') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('superscript'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.superscript" :aria-label="messages.richTextEditor.superscript" @click="editor?.chain().focus().toggleSuperscript().run()">
            <SuperscriptIcon :size="16" aria-hidden="true" />
          </button>
          <!-- An action (it asks for the URL), not a toggle: no aria-pressed. -->
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('link') ? toolbarButtonActiveClass : '']"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.link" :aria-label="messages.richTextEditor.link" @click="promptForLink">
            <LinkIcon :size="16" aria-hidden="true" />
          </button>
          <!-- colors="extended": the highlight and the text color in a PrColorPicker, each in a popover. -->
          <template v-if="isExtendedColors">
            <PrPopover v-model:open="isHighlightPickerOpen" :title="messages.richTextEditor.highlightColor" :heading-level="3">
              <template #trigger>
                <button type="button" data-toolbar-item :class="[toolbarButtonClass, 'pr:relative', editor?.isActive('highlight') ? toolbarButtonActiveClass : '']"
                        :disabled="!editor || disabled" :title="messages.richTextEditor.highlightColor" :aria-label="messages.richTextEditor.highlightColor">
                  <Highlighter :size="16" aria-hidden="true" />
                  <span class="pr-rich-text-editor__color-bar pr:absolute pr:bottom-[0.3rem] pr:h-[0.1875rem] pr:w-4 pr:rounded-full" :style="{ backgroundColor: currentHighlightColor() ?? 'transparent' }" aria-hidden="true" />
                </button>
              </template>
              <PrColorPicker
                :model-value="currentHighlightColor()"
                :label="messages.richTextEditor.highlightColor"
                mode="background"
                :against="currentTextColorValue() ?? PAPER_TEXT"
                :none-label="messages.richTextEditor.removeHighlight"
                @pick="pickHighlightColor"
              />
            </PrPopover>
            <PrPopover v-model:open="isTextColorPickerOpen" :title="messages.richTextEditor.textColor" :heading-level="3">
              <template #trigger>
                <button type="button" data-toolbar-item :class="[toolbarButtonClass, 'pr:relative']" :disabled="!editor || disabled"
                        :title="messages.richTextEditor.textColor" :aria-label="messages.richTextEditor.textColor">
                  <Palette :size="16" aria-hidden="true" />
                  <span class="pr-rich-text-editor__color-bar pr:absolute pr:bottom-[0.3rem] pr:h-[0.1875rem] pr:w-4 pr:rounded-full" :style="{ backgroundColor: currentTextColorValue() ?? 'transparent' }" aria-hidden="true" />
                </button>
              </template>
              <PrColorPicker
                :model-value="currentTextColorValue()"
                :label="messages.richTextEditor.textColor"
                mode="text"
                :against="currentHighlightColor() ?? '#ffffff'"
                :none-label="messages.richTextEditor.removeTextColor"
                @pick="pickTextColor"
              />
            </PrPopover>
          </template>
          <template v-else>
            <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('highlight') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('highlight'))"
                    :disabled="!editor || disabled" :title="messages.richTextEditor.highlight" :aria-label="messages.richTextEditor.highlight" @click="editor?.chain().focus().toggleHighlight().run()">
              <Highlighter :size="16" aria-hidden="true" />
            </button>
            <!-- Text color: a closed palette (menuitemradio), each color readable in the light and dark themes. -->
            <div ref="colorPickerRef" class="pr-rich-text-editor__color-picker pr:relative pr:inline-flex">
              <button :id="colorTriggerId" ref="colorTriggerRef" type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                      :title="messages.richTextEditor.textColor" :aria-label="messages.richTextEditor.textColor"
                      aria-haspopup="menu" :aria-expanded="isColorMenuOpen" :aria-controls="isColorMenuOpen ? colorMenuId : undefined"
                      @click="colorMenu.toggle()" @keydown="colorMenu.onTriggerKeydown">
                <Palette :size="16" aria-hidden="true" />
              </button>
              <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -- roving focus: the colors take focus, not the menu (WAI-ARIA menu pattern) -->
              <div v-if="isColorMenuOpen" :id="colorMenuId" ref="colorMenuRef" :style="colorPopoverShift ? { left: `${-colorPopoverShift}px` } : undefined" class="pr-rich-text-editor__color-popover pr:absolute pr:left-0 pr:top-[calc(100%+0.25rem)] pr:z-20 pr:grid pr:min-w-[11rem] pr:gap-[0.125rem] pr:rounded-[var(--pr-radius-lg)] pr:border! pr:border-[var(--pr-color-border)]! pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-1)] pr:shadow-[var(--pr-shadow-md)]"
                   role="menu" :aria-labelledby="colorTriggerId" @keydown="colorMenu.onMenuKeydown">
                <button v-for="color in PR_TEXT_COLORS" :key="color.name" type="button" tabindex="-1" role="menuitemradio" :aria-checked="currentTextColor() === color.name"
                        class="pr-rich-text-editor__color-item pr:flex pr:min-h-8 pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border-none pr:bg-[transparent] pr:px-[var(--pr-space-2)] pr:text-start pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-0 pr:focus-visible:outline-[var(--pr-color-focus)] pr:focus-visible:bg-[var(--pr-color-surface-subtle)]"
                        @click="setTextColor(color.name)">
                  <span class="pr:inline-block pr:h-4 pr:w-4 pr:shrink-0 pr:rounded-full pr:border pr:border-[var(--pr-color-border-strong)]" :style="{ backgroundColor: color.light }" aria-hidden="true" />
                  <span class="pr:flex-1">{{ messages.richTextEditor.textColorName(color.name) }}</span>
                  <Check v-if="currentTextColor() === color.name" :size="14" aria-hidden="true" />
                </button>
              </div>
            </div>
          </template>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                  :title="messages.richTextEditor.removeTextColorShort" :aria-label="messages.richTextEditor.removeTextColor" @click="unsetTextColor">
            <Eraser :size="16" aria-hidden="true" />
          </button>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button v-for="alignment in TEXT_ALIGNMENTS" :key="alignment.align" type="button" data-toolbar-item
                  :class="[toolbarButtonClass, editor?.isActive({ textAlign: alignment.align }) ? toolbarButtonActiveClass : '']"
                  :aria-pressed="Boolean(editor?.isActive({ textAlign: alignment.align }))"
                  :disabled="!editor || disabled" :title="alignment.label" :aria-label="alignment.label"
                  @click="editor?.chain().focus().setTextAlign(alignment.align).run()">
            <component :is="alignment.icon" :size="16" aria-hidden="true" />
          </button>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('bulletList') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('bulletList'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.bulletList" :aria-label="messages.richTextEditor.bulletList" @click="editor?.chain().focus().toggleBulletList().run()">
            <List :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('orderedList') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('orderedList'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.orderedList" :aria-label="messages.richTextEditor.orderedList" @click="editor?.chain().focus().toggleOrderedList().run()">
            <ListOrdered :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('taskList') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('taskList'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.taskList" :aria-label="messages.richTextEditor.taskList" @click="editor?.chain().focus().toggleTaskList().run()">
            <ListChecks :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('blockquote') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('blockquote'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.blockquote" :aria-label="messages.richTextEditor.blockquote" @click="editor?.chain().focus().toggleBlockquote().run()">
            <Quote :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('codeBlock') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('codeBlock'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.codeBlock" :aria-label="messages.richTextEditor.codeBlock" @click="editor?.chain().focus().toggleCodeBlock().run()">
            <Code :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="[toolbarButtonClass, editor?.isActive('details') ? toolbarButtonActiveClass : '']" :aria-pressed="Boolean(editor?.isActive('details'))"
                  :disabled="!editor || disabled" :title="messages.richTextEditor.details" :aria-label="messages.richTextEditor.details" @click="toggleDetails">
            <ChevronsDownUp :size="16" aria-hidden="true" />
          </button>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button v-for="callout in CALLOUT_VARIANTS" :key="callout.variant" type="button" data-toolbar-item
                  :class="[toolbarButtonClass, editor?.isActive('callout', { variant: callout.variant }) ? calloutVariantClass[callout.variant] : '']"
                  :aria-pressed="Boolean(editor?.isActive('callout', { variant: callout.variant }))"
                  :disabled="!editor || disabled" :title="callout.label" :aria-label="callout.label"
                  @click="editor?.chain().focus().toggleCallout(callout.variant).run()">
            <component :is="callout.icon" :size="16" aria-hidden="true" />
          </button>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled" :aria-disabled="isUploadingImage || undefined"
                  :title="messages.richTextEditor.image" :aria-label="messages.richTextEditor.image" @click="pickAndUploadImage">
            <Hourglass v-if="isUploadingImage" :size="16" aria-hidden="true" />
            <Image v-else :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled || !editor.isActive('imageResize')"
                  :title="messages.richTextEditor.imageProperties" :aria-label="messages.richTextEditor.imageProperties" @click="openSelectedImageProperties">
            <ScanText :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                  :title="messages.richTextEditor.youtube" :aria-label="messages.richTextEditor.youtube" @click="promptForYoutubeVideo">
            <Clapperboard :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                  :title="messages.richTextEditor.table" :aria-label="messages.richTextEditor.table" @click="insertTable">
            <Table2 :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled || !editor.isActive('table')"
                  :title="messages.richTextEditor.tableProperties" :aria-label="messages.richTextEditor.tableProperties" @click="openTablePanel">
            <TableProperties :size="16" aria-hidden="true" />
          </button>
          <div ref="emojiPickerRef" class="pr-rich-text-editor__emoji-picker pr:relative pr:inline-flex">
            <button :id="emojiTriggerId" ref="emojiTriggerRef" type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor || disabled"
                    :title="messages.richTextEditor.emoji" :aria-label="messages.richTextEditor.emoji"
                    aria-haspopup="menu" :aria-expanded="isEmojiPickerOpen" :aria-controls="isEmojiPickerOpen ? emojiMenuId : undefined"
                    @click="emojiMenu.toggle()" @keydown="emojiMenu.onTriggerKeydown">
              <Smile :size="16" aria-hidden="true" />
            </button>
            <!--
              `grid-cols-[repeat(6,2rem)]` (fixed 2rem tracks matching the
              items' own `h-8 w-8`) instead of `grid-cols-6` (`1fr` tracks):
              this popover is `position: absolute` inside a `relative` parent
              that's only as wide as the smiley button (~36px). With no
              `width` of its own, its `fr` columns divide up that tiny
              inherited width instead of the grid's actual content size,
              collapsing every column to ~1px and stacking all the emoji on
              top of each other. Fixed-length tracks aren't relative to the
              container's width, so they size correctly regardless of it.
            -->
            <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -- roving focus: the emoji items take focus, not the menu (WAI-ARIA menu pattern) -->
            <div v-if="isEmojiPickerOpen" :id="emojiMenuId" ref="emojiMenuRef" :style="emojiPopoverShift ? { left: `${-emojiPopoverShift}px` } : undefined" class="pr-rich-text-editor__emoji-popover pr:absolute pr:left-0 pr:top-[calc(100%+0.25rem)] pr:z-20 pr:grid pr:grid-cols-[repeat(6,2rem)] pr:gap-[0.125rem] pr:rounded-[var(--pr-radius-lg)] pr:border! pr:border-[var(--pr-color-border)]! pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-2)] pr:shadow-[var(--pr-shadow-md)]"
                 role="menu" :aria-labelledby="emojiTriggerId" @keydown="emojiMenu.onMenuKeydown">
              <button v-for="item in emojiPickerEmojis" :key="item.name" type="button" tabindex="-1"
                      class="pr-rich-text-editor__emoji-item pr:inline-flex pr:h-8 pr:w-8 pr:items-center pr:justify-center pr:rounded-[var(--pr-radius-md)] pr:border-none pr:bg-[transparent] pr:text-[length:1.125rem] pr:hover:not-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-0 pr:focus-visible:outline-[var(--pr-color-focus)] pr:focus-visible:bg-[var(--pr-color-surface-subtle)]" role="menuitem"
                      :aria-label="messages.richTextEditor.emojiName(item.name)" :title="messages.richTextEditor.emojiName(item.name)" @click="insertEmoji(item.name)">
                {{ item.emoji }}
              </button>
            </div>
          </div>

          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />

          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor?.can().undo()"
                  :title="messages.richTextEditor.undo" :aria-label="messages.richTextEditor.undo" @click="editor?.chain().focus().undo().run()">
            <Undo2 :size="16" aria-hidden="true" />
          </button>
          <button type="button" data-toolbar-item :class="toolbarButtonClass" :disabled="!editor?.can().redo()"
                  :title="messages.richTextEditor.redo" :aria-label="messages.richTextEditor.redo" @click="editor?.chain().focus().redo().run()">
            <Redo2 :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- The "Écrire" panel (the whole editing area without tabs, in the toolbar variant). -->
      <div
        v-show="currentView === 'write'"
        :id="isBlocks ? panelId('write') : undefined"
        :role="isBlocks ? 'tabpanel' : undefined"
        :aria-labelledby="isBlocks ? tabId('write') : undefined"
        class="pr-rich-text-editor__write"
        :style="{ '--pr-rich-text-editor-bar-height': `${stickyBarHeight}px` }"
      >
        <!-- Alternative text (and width) of the image being inserted or of the selected image. -->
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape cancels and Enter confirms from the fields inside -->
        <div
          v-if="imagePanel"
          ref="imagePanelRef"
          class="pr-rich-text-editor__image-panel pr:grid pr:gap-[var(--pr-space-3)] pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-4)]"
          role="group"
          :aria-labelledby="imagePanelTitleId"
          @keydown="onImagePanelKeydown"
        >
          <p :id="imagePanelTitleId" class="pr:m-0 pr:font-semibold">
            {{ messages.richTextEditor.imagePanelTitle }}
          </p>
          <!-- Not required while hidden by another tab: the browser would block the form without a word, before `onFormSubmit`. -->
          <PrInput
            v-model="imageAlt"
            :label="messages.richTextEditor.imageAlt"
            :hint="messages.richTextEditor.imageAltHint"
            :error="imageAltError"
            :disabled="imageIsDecorative"
            :required="!imageIsDecorative && currentView === 'write'"
            type="text"
          />
          <PrCheckbox v-model="imageIsDecorative" :label="messages.richTextEditor.imageDecorative" />
          <PrInput v-model="imageCaption" :label="messages.richTextEditor.imageCaption" :hint="messages.richTextEditor.imageCaptionHint" type="text" />
          <div class="pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]" role="group" :aria-label="messages.richTextEditor.imageWidth">
            <span class="pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold" aria-hidden="true">{{ messages.richTextEditor.imageWidth }}</span>
            <PrButton
              v-for="option in IMAGE_WIDTHS"
              :key="option.width"
              size="sm"
              :variant="imageWidth === option.width ? 'primary' : 'secondary'"
              :aria-pressed="imageWidth === option.width"
              @click="imageWidth = imageWidth === option.width ? null : option.width"
            >
              {{ option.label }}
            </PrButton>
          </div>
          <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
            <PrButton size="sm" @click="confirmImagePanel()">
              {{ imagePanel.mode === 'insert' ? messages.richTextEditor.imageInsert : messages.richTextEditor.imageSave }}
            </PrButton>
            <PrButton size="sm" variant="ghost" @click="closeImagePanel(true)">
              {{ messages.richTextEditor.cancel }}
            </PrButton>
          </div>
        </div>

        <!-- Caption of the table holding the cursor, and the width of its current column. -->
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape cancels and Enter confirms from the fields inside -->
        <div
          v-if="isTablePanelOpen"
          ref="tablePanelRef"
          class="pr-rich-text-editor__table-panel pr:grid pr:gap-[var(--pr-space-3)] pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-4)]"
          role="group"
          :aria-labelledby="tablePanelTitleId"
          @keydown="onTablePanelKeydown"
        >
          <p :id="tablePanelTitleId" class="pr:m-0 pr:font-semibold">
            {{ messages.richTextEditor.tablePanelTitle }}
          </p>
          <PrInput v-model="tableCaption" :label="messages.richTextEditor.tableCaption" :hint="messages.richTextEditor.tableCaptionHint" type="text" />
          <div class="pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]" role="group" :aria-label="messages.richTextEditor.tableColumnWidth">
            <span class="pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold" aria-hidden="true">{{ messages.richTextEditor.tableColumnWidth }}</span>
            <PrButton
              v-for="option in TABLE_COLUMN_WIDTHS"
              :key="option.width"
              size="sm"
              :variant="tableColumnWidth === option.width ? 'primary' : 'secondary'"
              :aria-pressed="tableColumnWidth === option.width"
              @click="chooseColumnWidth(option.width)"
            >
              {{ option.label }}
            </PrButton>
          </div>
          <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
            <PrButton size="sm" @click="confirmTablePanel()">
              {{ messages.richTextEditor.imageSave }}
            </PrButton>
            <PrButton size="sm" variant="ghost" @click="closeTablePanel(true)">
              {{ messages.richTextEditor.cancel }}
            </PrButton>
          </div>
        </div>

        <div ref="surfaceRef" class="pr-rich-text-editor__surface pr:relative">
          <EditorContent
            :id="fieldId"
            :editor="editor"
            class="pr-rich-text-editor__content pr-editor-content"
            :class="{ 'pr-editor-content--paper': isExtendedColors }"
            :data-pr-theme="isExtendedColors ? 'light' : undefined"
          />
          <PrRichTextEditorBlockHandle
            v-if="isBlocks && editor"
            ref="blockHandleRef"
            :editor="editor"
            :surface="surfaceRef"
            :menu-id="blockMenuId"
            :disabled="disabled"
            @announce="announce"
            @image-properties="editImageAt"
          />
        </div>

        <!-- Toolbar over selected text (blocks variant): Tab or Alt+F10 from the text, Escape goes back.
             `w-max` is the width tiptap gives it once placed: narrower until then, it was placed for that
             width and stuck out of a phone. 2rem: its margins and the scrollbar, which 100vw includes. -->
        <BubbleMenu
          v-if="isBlocks && editor"
          ref="selectionToolbarRef"
          :editor="editor"
          :should-show="shouldShowSelectionToolbar"
          :options="bubbleOptions"
          class="pr-rich-text-editor__selection-toolbar pr:z-20 pr:flex pr:w-max pr:max-w-[calc(100vw-2rem)] pr:flex-wrap pr:items-center pr:gap-[0.125rem] pr:rounded-[var(--pr-radius-lg)] pr:border! pr:border-[var(--pr-color-border)]! pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-1)] pr:shadow-[var(--pr-shadow-md)]"
          role="toolbar"
          :aria-label="messages.richTextEditor.selectionToolbar"
          @keydown="onSelectionToolbarKeydown"
        >
          <button v-for="(item, index) in SELECTION_MARKS" :key="item.mark" type="button" :tabindex="index === 0 ? 0 : -1"
                  :class="[toolbarButtonClass, editor.isActive(item.mark) ? toolbarButtonActiveClass : '']" :aria-pressed="editor.isActive(item.mark)"
                  :title="item.label" :aria-label="item.label" @mousedown.prevent @click="item.toggle(editor)">
            <component :is="item.icon" :size="16" aria-hidden="true" />
          </button>
          <button type="button" tabindex="-1" :class="[toolbarButtonClass, editor.isActive('link') ? toolbarButtonActiveClass : '']"
                  :title="messages.richTextEditor.link" :aria-label="messages.richTextEditor.link" @mousedown.prevent @click="promptForLink">
            <LinkIcon :size="16" aria-hidden="true" />
          </button>
          <button type="button" tabindex="-1" :class="[toolbarButtonClass, editor.isActive('highlight') ? toolbarButtonActiveClass : '']" :aria-pressed="editor.isActive('highlight')"
                  :title="messages.richTextEditor.highlight" :aria-label="messages.richTextEditor.highlight" @mousedown.prevent @click="editor.chain().focus().toggleHighlight().run()">
            <Highlighter :size="16" aria-hidden="true" />
          </button>
          <span class="pr-rich-text-editor__separator pr:mx-[0.125rem] pr:my-[var(--pr-space-1)] pr:w-px pr:self-stretch pr:bg-[var(--pr-color-border)]" aria-hidden="true" />
          <button type="button" tabindex="-1" :class="[toolbarButtonClass, editor.isActive('heading', { level: 2 }) ? toolbarButtonActiveClass : '']" :aria-pressed="editor.isActive('heading', { level: 2 })"
                  :title="messages.richTextEditor.heading" :aria-label="messages.richTextEditor.heading" @mousedown.prevent @click="editor.chain().focus().toggleHeading({ level: 2 }).run()">
            <Heading2 :size="16" aria-hidden="true" />
          </button>
          <button type="button" tabindex="-1" :class="[toolbarButtonClass, editor.isActive('heading', { level: 3 }) ? toolbarButtonActiveClass : '']" :aria-pressed="editor.isActive('heading', { level: 3 })"
                  :title="messages.richTextEditor.subheading" :aria-label="messages.richTextEditor.subheading" @mousedown.prevent @click="editor.chain().focus().toggleHeading({ level: 3 }).run()">
            <Heading3 :size="16" aria-hidden="true" />
          </button>
        </BubbleMenu>

        <PrRichTextEditorSlashMenu
          v-if="isBlocks && slash.open"
          :id="slashMenuId"
          ref="slashMenuRef"
          :items="slash.items"
          :active-index="slash.index"
          :label="messages.richTextEditor.slashMenu"
          :empty-text="messages.richTextEditor.slashEmpty"
          @select="selectSlashItem"
          @activate="slash.index = $event; syncSlashAria()"
        />
      </div>

      <template v-if="isBlocks">
        <div
          v-show="currentView === 'preview'"
          :id="panelId('preview')"
          class="pr-rich-text-editor__preview pr:min-h-[20rem] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-4)]"
          role="tabpanel"
          :aria-labelledby="tabId('preview')"
          tabindex="0"
        >
          <!-- eslint-disable-next-line vue/no-v-html -- the editor's own HTML, already cleaned by its schema -->
          <div class="pr-editor-content" :class="{ 'pr-editor-content--paper': isExtendedColors }" :data-pr-theme="isExtendedColors ? 'light' : undefined" v-html="previewHtml" />
        </div>
        <div
          v-show="currentView === 'source'"
          :id="panelId('source')"
          class="pr-rich-text-editor__source pr:grid pr:gap-[var(--pr-space-2)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-4)]"
          role="tabpanel"
          :aria-labelledby="tabId('source')"
        >
          <label :for="sourceFieldId" class="pr:font-semibold">{{ label ? `${messages.richTextEditor.viewSource} : ${label}` : messages.richTextEditor.viewSource }}</label>
          <p :id="`${sourceFieldId}-hint`" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
            {{ messages.richTextEditor.sourceHint }}
          </p>
          <textarea
            :id="sourceFieldId"
            v-model="sourceCode"
            class="pr-rich-text-editor__source-field pr:min-h-[20rem] pr:w-full pr:resize-y pr:rounded-[var(--pr-radius-md)] pr:border! pr:border-[var(--pr-color-border-strong)]! pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)] pr:font-mono pr:text-[length:var(--pr-font-size-sm)] pr:pointer-coarse:text-[length:var(--pr-font-size-field)] pr:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
            :aria-describedby="`${sourceFieldId}-hint`"
            :disabled="disabled"
            spellcheck="false"
            autocapitalize="off"
            autocomplete="off"
            translate="no"
            wrap="soft"
          />
        </div>
        <p :id="blocksHelpId" class="pr-rich-text-editor__help pr:m-0 pr:border-t pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]" :hidden="currentView !== 'write'">
          {{ messages.richTextEditor.blocksHelp }}
        </p>
        <p class="pr:sr-only" role="status">
          {{ blockStatus }}
        </p>
      </template>

      <p class="pr:sr-only" role="status">
        {{ uploadStatus }}
      </p>

      <p v-if="isFormWaiting" ref="formWaitingRef" class="pr-rich-text-editor__form-waiting pr:m-0 pr:rounded-b-[var(--pr-radius-lg)] pr:border-t pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-danger)]" role="alert">
        {{ messages.richTextEditor.imageStillUploading }}
      </p>
      <p v-if="uploadError" class="pr-rich-text-editor__upload-error pr:m-0 pr:rounded-b-[var(--pr-radius-lg)] pr:border-t pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-danger)]" role="alert">
        {{ uploadError }}
      </p>
      <p v-if="addressError" class="pr-rich-text-editor__address-error pr:m-0 pr:rounded-b-[var(--pr-radius-lg)] pr:border-t pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-danger)]" role="alert">
        {{ addressError }}
      </p>

      <p v-if="issues.imagesMissingAlt > 0" class="pr-rich-text-editor__missing-alt pr-rich-text-editor__issue" :class="issueClass">
        {{ messages.richTextEditor.imagesMissingAlt(issues.imagesMissingAlt) }}
      </p>
      <p v-if="issues.skippedHeadings > 0" class="pr-rich-text-editor__skipped-headings pr-rich-text-editor__issue" :class="issueClass">
        {{ messages.richTextEditor.skippedHeadings(issues.skippedHeadings) }}
      </p>
      <p v-if="issues.tablesWithoutHeaders > 0" class="pr-rich-text-editor__tables-without-headers pr-rich-text-editor__issue" :class="issueClass">
        {{ messages.richTextEditor.tablesWithoutHeaders(issues.tablesWithoutHeaders) }}
      </p>
      <p v-if="issues.lowContrastText > 0" class="pr-rich-text-editor__low-contrast pr-rich-text-editor__issue" :class="issueClass">
        {{ messages.richTextEditor.lowContrastText(issues.lowContrastText) }}
      </p>

      <p v-if="editor" class="pr-rich-text-editor__count pr:m-0 pr:rounded-b-[var(--pr-radius-lg)] pr:border-t pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:px-[var(--pr-space-5)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">
        {{ messages.richTextEditor.counts(editor.storage.characterCount.characters(), editor.storage.characterCount.words()) }}
      </p>
    </div>
    <input v-if="name" ref="hiddenInputRef" type="hidden" :name="name" :value="html">
    <p v-if="hint" :id="hintId" class="pr-rich-text-editor__message pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">
      {{ hint }}
    </p>
    <p v-if="errorText" :id="errorId" class="pr-rich-text-editor__message pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">
      {{ errorText }}
    </p>
  </div>
</template>
