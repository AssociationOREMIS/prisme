import type { PrButtonAction } from '../components/atoms/Button/actions'

/**
 * Every text Prisme writes itself: button and field labels, screen reader names, empty
 * states, error messages. French by default ([[prMessagesFr]]), replaced as a whole or in
 * part through `app.use(Prisme, { messages })`. A prop on the component (`closeLabel`,
 * `placeholder`...) still wins for that one instance.
 */
/** The editor's own blocks of the "/" menu of `PrRichTextEditor` (`variant="blocks"`). */
export type PrRichTextEditorBlock =
  | 'paragraph' | 'heading' | 'subheading' | 'bulletList' | 'orderedList' | 'taskList' | 'blockquote'
  | 'calloutInfo' | 'calloutSuccess' | 'calloutWarning' | 'calloutDanger'
  | 'image' | 'table' | 'youtube' | 'details' | 'separator'

export interface PrMessages {
  /** BCP 47 tag for dates and numbers (month names, day names, file sizes). */
  locale: string
  common: {
    close: string
    loading: string
    select: string
    noResults: string
    back: string
    /** Said after the name of a link with `target="_blank"` (RGAA 13.2), beside a small icon. */
    newTab: string
  }
  /** Labels of `PrButton`'s `action` presets. */
  actions: Record<PrButtonAction, string>
  alertDialog: {
    title: string
    confirm: string
    cancel: string
  }
  annotatedText: {
    /** Name of the text, without a `label`. */
    text: string
    /** How to annotate, under the text (`aria-describedby`). */
    hint: string
    /** The same, with `select-by="sentence"`. */
    sentenceHint: string
    /** The same, `readonly`. */
    readonlyHint: string
    /** Title of the key of the tags, above the text. */
    legend: string
    /** Name of the menu on a passage just selected. */
    createMenu: string
    /** Without tags: highlights the passage. */
    highlight: string
    comment: string
    commentLabel: string
    save: string
    cancel: string
    close: string
    /** « Passage 2, Fait »: the name of a highlight, in its menu and in the list. */
    annotation: (number: number, tag?: string) => string
    noTag: string
    noComment: string
    addComment: string
    editComment: string
    changeTag: string
    remove: string
    /** Read on a highlight (`aria-description`): its tag and its comment. */
    description: (tag?: string, comment?: string) => string
    /** Name of the list of highlights under the text. */
    list: string
    empty: string
    /** Highlights whose text is no longer in the document. */
    orphans: string
    orphansHint: string
    /** The other highlights over the same words. */
    overlapping: string
    /** A passage quoted in a menu or the list. */
    quote: (excerpt: string) => string
    /** Polite announcements. */
    sentence: (current: number, total: number, text: string) => string
    created: (tag?: string) => string
    updated: string
    removed: string
  }
  appShell: {
    /** The skip link, first stop of the keyboard on every page (RGAA 12.7). */
    skipLink: string
  }
  calendar: {
    previousMonth: string
    nextMonth: string
  }
  carousel: {
    label: string
    previous: string
    next: string
    position: (current: number, total: number) => string
    /** Button of the testimonials going by on their own: stops them, then starts them again. */
    pause: string
    resume: string
    /** What screen readers call the carousel and each of its slides (`aria-roledescription`). */
    roleDescription: string
    slideRoleDescription: string
  }
  checkboxGroup: {
    /** Read to screen readers after the question of a required group, in brackets. */
    required: string
  }
  chat: {
    /** Name of the list of messages (`PrChatThread`), a polite live region. */
    thread: string
    /** Sender label of the visitor's own messages, for screen readers. */
    you: string
    /** Sender label of automatic messages, for screen readers. */
    system: string
    /** `PrTypingIndicator`: "{name} writes". */
    typing: (name: string) => string
    composerLabel: string
    placeholder: string
    send: string
  }
  colorPicker: {
    /** Heading of the brand colors, black and white. */
    brand: string
    palette: string
    recent: string
    custom: string
    customCode: string
    customHint: string
    customInvalid: string
    apply: string
    /** The button that removes the color (`none-label` overrides it). */
    none: string
    brandName: (name: 'marine' | 'bleu' | 'ciel' | 'creme' | 'mais' | 'saumon' | 'abricot' | 'black' | 'white') => string
    hueName: (hue: 'gray' | 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'cyan' | 'blue' | 'indigo' | 'purple' | 'pink') => string
    /** A shade of the grid, e.g. « Rouge foncé ». */
    shadeName: (hue: string, shade: 'lightest' | 'light' | 'medium' | 'dark' | 'darkest') => string
    /** Added to the name of a swatch too pale or too dark to read against the other color. */
    lowContrast: string
    /** Under the picker, read politely to screen readers. `ratio` is already formatted ("4,5"). */
    contrast: (ratio: string, readable: boolean, minimum: string) => string
    /** The same, short, beside the sample. */
    contrastShort: (ratio: string, readable: boolean, minimum: string) => string
  }
  combobox: {
    typeToSearch: string
    typeAtLeast: (count: number) => string
    searching: string
    searchFailed: string
    remove: (label: string) => string
    clear: string
    /** Read to screen readers once a value is picked or removed in a multiple combobox. */
    selected: (label: string) => string
    removed: (label: string) => string
    /** Under a very long list, of which only the first options are shown. */
    more: (shown: number) => string
    /** Read to screen readers as the list of options changes. */
    results: (count: number) => string
  }
  command: {
    placeholder: string
  }
  /** `PrCountdown`. */
  countdown: {
    /** Visible name of the timer. */
    label: string
    /** A duration said in words: "1 heure 5 minutes", "30 secondes". */
    duration: (hours: number, minutes: number, seconds: number) => string
    /** Reminder read to screen readers: "Il reste 10 minutes." */
    reminder: (duration: string) => string
    /** Visible state below the warning or danger threshold: "Moins de 10 minutes". */
    lessThan: (duration: string) => string
    paused: string
    expired: string
    /** Read when the time is over and the form is sent. */
    expiredSubmitting: string
  }
  dataTable: {
    empty: string
    /** Placeholder of the search field, for one column (its label) or for every column. */
    filter: (column: string | undefined) => string
    selectPage: string
    selectRow: (label: string) => string
    actions: string
    /** Name of a row's actions button, from the row's first visible column: « Actions pour Camille MARTIN ». */
    rowActions: (label: string) => string
    /** Read to screen readers once the rows have been filtered or loaded. */
    results: (count: number) => string
    columns: string
    selectedRows: (selected: number, total: number) => string
    rowsPerPage: string
    pageOf: (page: number, pageCount: number) => string
    view: string
    sortAscending: string
    sortDescending: string
    hideColumn: string
    /** Read to screen readers once a column has been hidden from its own menu. */
    columnHidden: (label: string) => string
    firstPage: string
    previousPage: string
    nextPage: string
    lastPage: string
  }
  descriptionList: {
    empty: string
  }
  editableTable: {
    /** Header of the row number column, and start of each card in the narrow layout. */
    rowHeader: string
    row: (row: number) => string
    /** Name of each field, e.g. "Date, ligne 2". */
    cell: (column: string, row: number) => string
    /** Header of the column of the remove buttons, for screen readers. */
    actions: string
    add: string
    remove: (row: number) => string
    /** Visible text of the remove button in the narrow layout. */
    removeShort: string
    added: (row: number) => string
    removed: (row: number) => string
    undo: string
    restored: (row: number) => string
    maxRows: (max: number) => string
    empty: string
    /** An empty cell of a `readonly` table. */
    emptyValue: string
  }
  emergencyContacts: {
    title: string
    /** Read after an SMS number: the link opens a text message, not a call. */
    sms: string
    contacts: ReadonlyArray<{ number: string; label: string; channel: 'tel' | 'sms' }>
  }
  errorSummary: {
    title: (count: number) => string
    item: (label: string, message: string) => string
  }
  fileUpload: {
    /** Read to screen readers in the description of a required field. */
    required: string
    drop: string
    choose: string
    uploadFailed: string
    tooLarge: (maxSize: string) => string
    typeNotAccepted: string
    tooMany: (maxFiles: number) => string
    uploading: (fileName: string) => string
    retry: (fileName: string) => string
    remove: (fileName: string) => string
    /** Shown under the drop zone, before the maximum size. */
    maxSize: (size: string) => string
    /** The accepted types under the drop zone, for an `accept` of a whole family (`image/*`). */
    anyImage: string
    anyVideo: string
    anyAudio: string
    /** Shown next to a file once it has been sent. */
    uploaded: string
    /** Read to screen readers once a file has been sent, removed or refused. */
    uploadedFile: (fileName: string) => string
    removed: (fileName: string) => string
    rejected: (fileName: string, reason: string) => string
    /** Name of the list of files that can be put in another order (`sortable`), from the field's label. */
    fileList: (label?: string) => string
    bytes: string
    kilobytes: string
    megabytes: string
  }
  embed: {
    /** Title of the consent box: the service, then what it shows. */
    consentTitle: (provider: string) => string
    consentText: (provider: string) => string
    load: (provider: string) => string
    /** Link to the content on the service's own site, the way around the frame. */
    openExternal: (provider: string) => string
  }
  footer: {
    /** Name of the navigation holding the legal links. */
    legalNav: string
    /** Name of the group of social network links. */
    socials: string
    copyright: (year: number) => string
    /** The compliance statement every public site must show (RGAA, French law of 11 February 2005). */
    accessibility: (status: 'none' | 'partial' | 'full') => string
  }
  imageAnnotator: {
    /** Name of the group of zones over the image, without a `label`. */
    zones: string
    /** The toggle button of the drawing mode (`aria-pressed`). */
    draw: string
    /** Adds a zone in the middle of the image, the way in from the keyboard. */
    add: string
    /** Opens the image and its zones full screen. */
    expand: string
    /** « Zone 2 », with its tag: the name of a zone and the title of its panel. */
    zone: (number: number, tag?: string) => string
    noTag: string
    noComment: string
    /** Name of the list of zones under the image. */
    list: string
    empty: string
    edit: (number: number) => string
    remove: (number: number) => string
    tag: string
    comment: string
    save: string
    cancel: string
    /** « 2 zones », or « 2 zones sur 5 » with a maximum. */
    count: (count: number, max?: number) => string
    maxReached: (max: number) => string
    /** Polite announcements, at the end of each change. Positions and sizes in percent of the image. */
    added: (number: number) => string
    moved: (number: number, x: number, y: number) => string
    resized: (number: number, width: number, height: number) => string
    updated: (number: number) => string
    removed: (number: number) => string
    /** How to use the zones from the keyboard, shown on screens with a fine pointer and read on each zone. */
    keyboardHint: string
    /** How to draw with a finger, shown on touch screens. */
    touchHint: string
    /** Read-only: how to read a zone. */
    readonlyHint: string
  }
  pdfViewer: {
    /** Name of the scrolling area without a `label`. */
    document: string
    loading: string
    page: string
    /** After the page field: « sur 5 ». */
    of: (total: number) => string
    /** Name of each page. */
    pageOf: (page: number, total: number) => string
    previous: string
    next: string
    thumbnails: string
    zoom: string
    zoomIn: string
    zoomOut: string
    /** Name of the button showing the zoom, which goes back to the width of the area. */
    fit: (percent: number) => string
    password: string
    invalid: string
    /** The address did not answer with a file: a network or server failure, with a `retry` button. */
    unreachable: string
    retry: string
    /** Read on a page made of an image only (a scan). */
    noText: string
  }
  pdfFieldEditor: {
    types: Record<'signature' | 'initials' | 'date' | 'name' | 'email' | 'text' | 'checkbox', string>
    fieldsFor: string
    add: string
    /** Name of the button of a type: « Ajouter : Signature ». */
    addType: (type: string) => string
    hint: string
    touchHint: string
    count: (count: number) => string
    empty: string
    nobody: string
    optional: string
    onPage: (page: number) => string
    edit: (field: string) => string
    remove: (field: string) => string
    removeThis: string
    duplicate: string
    /** Title of the settings of a field, from its type. */
    settings: (type: string) => string
    recipient: string
    fieldLabel: string
    fieldLabelHint: string
    required: string
    automatic: string
    page: string
    position: string
    left: string
    top: string
    width: string
    height: string
    withoutSignature: (names: string[]) => string
    /** Polite announcements. Positions and sizes in percent of the page. */
    added: (type: string, page: number) => string
    removed: (type: string) => string
    placed: (page: number, x: number, y: number, width: number, height: number) => string
  }
  pdfFieldFiller: {
    /** Name of a field: what it is, whether it is filled in, what is written in it. */
    field: (label: string, filled: boolean, required: boolean, value?: string) => string
    checkbox: (label: string, required: boolean) => string
    /** On the field of someone else. */
    other: (label: string, owner?: string) => string
    progress: (done: number, total: number) => string
    progressLabel: string
    allDone: string
    next: string
    yourSignature: string
    yourInitials: string
    reused: string
    apply: string
    clear: string
    cancel: string
  }
  signaturePad: {
    label: string
    /** Name of the list of ways to sign. */
    ways: string
    modes: Record<'draw' | 'type' | 'upload', string>
    /** Name of the drawing area, empty then drawn on. */
    area: string
    drawn: string
    drawHint: string
    drawOnlyHint: string
    undo: string
    clear: string
    undone: string
    cleared: string
    yourName: string
    picture: string
    pictureHint: string
    unreadable: string
    preview: string
    previewAlt: string
  }
  timeline: {
    /** A term before its value: « Adresse IP : ». */
    term: (label: string) => string
  }
  imageViewer: {
    /** Name of the list of thumbnails. */
    gallery: string
    /** Name of a thumbnail's button: the image's text alternative after « Agrandir ». */
    enlarge: (alt: string) => string
    /** « Image 2 sur 5 », shown in the viewer and announced when the image changes. */
    position: (current: number, total: number) => string
    previous: string
    next: string
    zoomIn: string
    zoomOut: string
    /** Back to the whole image in its frame. */
    fit: string
    /** Name of the zoom level shown between the buttons. */
    zoomLabel: string
    /** The zoom level, `100` being the image fitted in its frame. */
    zoomLevel: (percent: number) => string
    /** The text alternative, shown under the image. */
    description: (alt: string) => string
    /** How to use the viewer from the keyboard, read when it opens. */
    keyboardHint: string
  }
  /** `PrMediaPlayer`. Times come in words (« 1 minute 24 secondes ») from `spokenTime`. */
  mediaPlayer: {
    /** A time in words, for screen readers: « 1 minute 24 secondes ». */
    spokenTime: (hours: number, minutes: number, seconds: number) => string
    play: string
    pause: string
    /** « Reculer de 10 secondes ». */
    back: (seconds: number) => string
    forward: (seconds: number) => string
    mute: string
    unmute: string
    volume: string
    /** Value of the volume slider, in percent. */
    volumeValue: (percent: number) => string
    /** Name of the position slider. */
    seek: string
    /** « 1 minute 24 secondes sur 3 minutes », both in words. */
    position: (current: string, total: string) => string
    speed: string
    /** An option of the speed list: « 1,25× ». */
    speedValue: (rate: string) => string
    /** The captions toggle button (`aria-pressed`). */
    captions: string
    /** Name of the list of caption tracks, with more than one. */
    captionsTrack: string
    captionsOff: string
    fullscreen: string
    exitFullscreen: string
    download: string
    /** Shown inside the media element by a browser that cannot play it. */
    unsupported: string
    /** Shown with `show-error` when the media does not load: the title, then what to do. */
    failed: string
    failedHint: string
    /** The summary of the list of keyboard shortcuts, then the shortcuts. */
    shortcuts: string
    shortcutsList: string[]
    markers: string
    /** Name of the group of markers drawn over the position bar. */
    markersOnBar: string
    addMarker: string
    noMarkers: string
    /** « Aller à 1 minute 24 secondes », the time in words. */
    goTo: (time: string) => string
    /** Name of a marker on the position bar: the time in words, then its label. */
    markerAt: (time: string, label?: string) => string
    /** Title of the form of a marker being written. */
    newMarker: (time: string) => string
    editMarker: (time: string) => string
    removeMarker: (time: string) => string
    markerLabel: string
    markerLabelHint: string
    markerComment: string
    saveMarker: string
    cancel: string
    /** Polite announcements. */
    markerAdded: (time: string) => string
    markerSaved: (time: string) => string
    markerRemoved: (time: string) => string
    transcript: string
    showTranscript: string
    hideTranscript: string
    searchTranscript: string
    /** Number of passages found by the search. */
    searchResults: (count: number) => string
    /** The current passage, for screen readers, before its text. */
    currentPassage: string
  }
  linkList: {
    empty: string
  }
  /** What did not load: the page's script (`getPrLoadFailedScript`), or one component. */
  loadFailed: {
    page: string
    reload: string
    /** Beside the button that reloads, once trying again failed. */
    reloadWarning: string
    /** In place of the component, with its `label` when it has one. */
    element: (label?: string) => string
    retry: string
  }
  /** Navigation without reload (`registerPrisme`): shown over the page, which stays as it was. */
  navigation: {
    /** Offline, before a form is sent. */
    offline: string
    /** Offline, a link or Back. */
    offlinePage: string
    /** The connection was lost while a form was being sent: nobody knows whether it arrived. */
    interrupted: string
    /** The server failed: it may have saved before failing. */
    serverError: string
    /** The form was taken, but the page it leads to answers with an error. */
    nextPageFailed: string
    /** Link to that page. */
    nextPage: string
    /** Refusals (403, 409...) to which the server gives no reason of its own. */
    refused: string
    tooLarge: string
    tooManyRequests: string
    /** Stopped by Cloudflare before the server (a file it takes for an attack). `code`: its Ray ID, empty when unknown. */
    blocked: (code: string) => string
    /** After the message of the server. */
    textKept: string
    /** Expired page (419): it works again. */
    sessionRenewed: string
    /** Expired page (419): the person must sign in again. */
    signedOut: string
    signIn: string
    /** Expired page (419) again after it was renewed. */
    sessionStuck: string
    /** Link to the error page as the server sent it. */
    errorPage: string
    /** Question of `usePrUnsavedGuard`. */
    unsaved: string
  }
  navbar: {
    unknownRole: string
    /** Added for screen readers to the brand link of `homeHref`. */
    home: string
    /** The button of the mobile menu, and the title of its panel. */
    menu: string
    closeMenu: string
  }
  navigationMenu: {
    label: string
  }
  numberInput: {
    decrement: string
    increment: string
  }
  pagination: {
    label: string
    previous: string
    next: string
    /** Name of a page's link or button (« Page 2 »), its visible text being the number alone. */
    page: (page: number) => string
  }
  quickExit: {
    label: string
    /** Read after the label: what the button does. */
    description: string
    /** Read after the description when the Escape shortcut is on. */
    shortcut: string
  }
  richTextEditor: {
    placeholder: string
    toolbar: string
    heading: string
    subheading: string
    bold: string
    italic: string
    subscript: string
    superscript: string
    link: string
    linkPrompt: string
    /** The link's address cannot be used (`javascript:`...). */
    linkRefused: string
    /** The selection cannot carry a link, whatever its address (an image, code). */
    linkNotHere: string
    highlight: string
    textColor: string
    /** Name of a color of the text color palette. */
    textColorName: (color: 'red' | 'orange' | 'green' | 'blue' | 'purple' | 'gray') => string
    removeTextColor: string
    removeTextColorShort: string
    /** `colors="extended"`: the button that opens the highlight colors. */
    highlightColor: string
    removeHighlight: string
    /** Author-facing warning: passages whose color reads below 4.5:1 on white (`colors="extended"`). */
    lowContrastText: (count: number) => string
    alignLeft: string
    alignCenter: string
    alignRight: string
    bulletList: string
    orderedList: string
    taskList: string
    blockquote: string
    codeBlock: string
    details: string
    calloutInfo: string
    calloutSuccess: string
    calloutWarning: string
    calloutDanger: string
    image: string
    youtube: string
    youtubePrompt: string
    /** The address typed is not one of a YouTube video (Vimeo...). */
    youtubeRefused: string
    table: string
    emoji: string
    undo: string
    redo: string
    counts: (characters: number, words: number) => string
    noUploadHandler: string
    /** Pasted or dropped images left out: only their author could open them, or several came at once. */
    pastedImagesDropped: string
    uploadFailed: string
    /** Live status while an image uploads, and once it is uploaded. */
    imageUploading: string
    imageUploaded: string
    /** The form was sent while an image was still uploading: it waits, instead of going without it. */
    imageStillUploading: string
    /** Toolbar button that opens the alternative text and width of the selected image. */
    imageProperties: string
    /** Title of the panel asking for the image's alternative text. */
    imagePanelTitle: string
    imageAlt: string
    imageAltHint: string
    /** Checkbox for an image that brings no information: it is inserted with `alt=""`. */
    imageDecorative: string
    /** Optional caption of the image, shown under it (`<figcaption>`). */
    imageCaption: string
    imageCaptionHint: string
    imageAltRequired: string
    imageWidth: string
    imageWidthSmall: string
    imageWidthMedium: string
    imageWidthFull: string
    imageInsert: string
    imageSave: string
    cancel: string
    /** Author-facing warning under the editor, e.g. "1 image sans texte alternatif". */
    imagesMissingAlt: (count: number) => string
    /** Author-facing warning: headings that skip a level (a « Sous-titre » with no « Titre » above). */
    skippedHeadings: (count: number) => string
    /** Author-facing warning: tables with no header row. */
    tablesWithoutHeaders: (count: number) => string
    /** Toolbar button, active in a table: its caption and the width of the current column. */
    tableProperties: string
    tablePanelTitle: string
    tableCaption: string
    tableCaptionHint: string
    /** Group of buttons setting the width of the column holding the cursor. */
    tableColumnWidth: string
    tableColumnNarrow: string
    tableColumnMedium: string
    tableColumnWide: string
    tableColumnAuto: string
    youtubeTitlePrompt: string
    /** `title` of a YouTube iframe whose author gave none. */
    youtubeDefaultTitle: string
    /** Accessible name of a task list checkbox, from the task's text. */
    taskCheckbox: (text: string) => string
    detailsExpand: string
    detailsCollapse: string
    /** Text prefix of each callout box, hidden visually, read by screen readers and without CSS. */
    calloutPrefixInfo: string
    calloutPrefixSuccess: string
    calloutPrefixWarning: string
    calloutPrefixDanger: string
    /** Name of an emoji of the emoji picker, from its tiptap shortcode (`white_check_mark`). */
    emojiName: (name: string) => string
    /** Placeholder of the blocks variant (`variant="blocks"`). */
    blocksPlaceholder: string
    /** Help line under the blocks variant: "/" menu, moving blocks, formatting the selection. */
    blocksHelp: string
    /** Name of the "/" menu (a listbox), and its text when nothing matches. */
    slashMenu: string
    slashEmpty: string
    /** Title, hint and search keywords of a block of the "/" menu. */
    slashBlock: (block: PrRichTextEditorBlock) => { title: string, hint: string, keywords: string }
    /** The drag handle of a block (also opens its menu), its tooltip, and the menu itself. */
    blockHandle: string
    blockHandleTitle: string
    blockMenu: string
    /** Button of the toolbar opening the "/" menu (`variant="blocks"`). */
    insertBlock: string
    blockMoveUp: string
    blockMoveDown: string
    blockDuplicate: string
    blockDelete: string
    /** Live announcements after a block was moved, duplicated or deleted. */
    blockMovedUp: string
    blockMovedDown: string
    blockAlreadyFirst: string
    blockAlreadyLast: string
    blockDuplicated: string
    blockDeleted: string
    /** The formatting toolbar that appears over selected text, and its two extra marks. */
    selectionToolbar: string
    underline: string
    strike: string
    /** The "Écrire" / "Aperçu" / "Code HTML" tabs of the blocks variant. */
    views: string
    viewWrite: string
    viewPreview: string
    viewSource: string
    sourceHint: string
    sourceLoaded: string
  }
  /** `PrSaveStatus`, the state of `usePrAutosave`. */
  saveStatus: {
    saving: string
    savedJustNow: string
    savedSecondsAgo: (seconds: number) => string
    savedMinutesAgo: (minutes: number) => string
    /** Beyond an hour: "Enregistré à 14:05". */
    savedAt: (time: string) => string
    offline: string
    error: string
    retry: string
    /** Read when saving works again after being offline or failing. */
    recovered: string
  }
  /** `PrRubric`, the grading grid of an examiner. */
  rubric: {
    /** Header of the criteria column. */
    criterion: string
    /** Names of the three default levels (none, half, all of the points). */
    notAcquired: string
    partial: string
    acquired: string
    /** Points of a level or a total, e.g. « 2,5 points ». `value` is formatted, `amount` gives the plural. */
    points: (value: string, amount: number) => string
    /** Points of a criterion: « 4 points », or « 3 / 4 points » once graded. */
    criterionPoints: (max: string, maxAmount: number, earned?: string) => string
    /** Label of the points typed by hand, for a criterion graded in points (« Points (sur 4) »). */
    manualPoints: (max: string) => string
    /** Its accessible name, with the criterion. */
    manualPointsFor: (criterion: string, max: string) => string
    /** Label of the field adjusting a level's points, its name with the criterion, its hint, and the mark of an adjusted criterion. */
    adjustPoints: (max: string) => string
    adjustPointsFor: (criterion: string, max: string) => string
    adjustHint: string
    adjusted: string
    /** Tag of an eliminatory criterion. */
    eliminatory: string
    /** Under an eliminatory criterion graded at an eliminating level. */
    eliminatedCriterion: string
    /** Mark of the level the app suggests (an automatic pre-grading), not chosen yet. */
    suggested: string
    /** Visible label of a criterion's comment; its accessible name adds the criterion (`commentFor`). */
    comment: string
    commentFor: (criterion: string) => string
    /** `readonly`: a criterion without a chosen level. */
    notGraded: string
    /** `readonly`: before the chosen level, for screen readers. */
    chosenLevel: string
    /** `readonly`: header of the column of the levels obtained, in the wide layout. */
    levelHeader: string
    total: string
    /** « 12,5 / 20 points ». */
    totalPoints: (points: string, max: string, maxAmount: number) => string
    /** `passThreshold`: « Seuil de réussite : 60 % ». */
    threshold: (value: string) => string
    passed: string
    failed: string
    eliminated: string
    incomplete: string
    /** Complete, without a threshold to compare with. */
    graded: string
    /** Criteria left to grade. */
    remaining: (count: number) => string
    /** The eliminatory criteria not acquired, by name. */
    eliminatedBy: (criteria: string[]) => string
    /** Read politely after a change: the new total, then the verdict when it changed. */
    announce: (total: string, percent: string, status?: string) => string
  }
  sidebar: {
    label: string
    collapse: string
    expand: string
    notifications: (count: number | undefined) => string
  }
  slider: {
    value: string
  }
  sortableList: {
    /** Name of the grip that moves an item, e.g. "Déplacer Les formes du harcèlement". */
    handle: (label: string) => string
    /** How to move an item with the keyboard, read by screen readers on the grip. */
    instructions: string
    grabbed: (label: string, position: number, total: number) => string
    /** `list`: the list's `aria-label`, given when the item has just changed lists. */
    moved: (position: number, total: number, list?: string) => string
    dropped: (label: string, position: number, total: number) => string
    cancelled: (label: string) => string
    empty: string
    /** The move buttons, for a single click or tap instead of a drag (`moveButtons`). */
    moveUp: (label: string) => string
    moveDown: (label: string) => string
    /** A full list (`max`) refuses an item. `list`: its `aria-label`, in the announcement; without it, the visible text. */
    full: (list?: string) => string
  }
  stepper: {
    /** Name of the group of steps. */
    label: string
    /** Read to screen readers when the current step changes. */
    status: (current: number, total: number) => string
    /** Read before the step number on its button, e.g. "Étape 1 Identité". */
    step: string
  }
  tagInput: {
    placeholder: string
    remove: (tag: string) => string
    /** Read to screen readers once a tag is added or removed. */
    added: (tag: string) => string
    removed: (tag: string) => string
    /** Shown once `maxTags` is reached. */
    limit: (max: number) => string
  }
  themeToggle: {
    toDark: string
    toLight: string
  }
  toast: {
    label: string
    /** Name of the region holding the toasts; `{hotkey}` is the key that reaches it (F8). */
    region: string
  }
  /** Default messages of `usePrForm`'s rules (`required()`, `minLength(2)`...). */
  validation: {
    required: string
    email: string
    minLength: (min: number) => string
    maxLength: (max: number) => string
    pattern: string
    min: (min: number) => string
    max: (max: number) => string
  }
  /** `PrWorkspace`: a reference pane (a case file) beside the work pane. */
  workspace: {
    /** Name of the reference pane and title of its sheet on a small screen. */
    reference: string
    /** Name of the work pane. */
    main: string
    /** The button that opens the reference pane in a sheet on a small screen. */
    open: string
    /** Said after the button's label when it shows a count, e.g. « 3 documents ». */
    count: (count: number) => string
    /** Name of the separator that resizes the panes, e.g. « Largeur du volet Dossier ». */
    resize: (label: string) => string
  }
}

export const prMessagesFr: PrMessages = {
  locale: 'fr-FR',
  common: {
    close: 'Fermer',
    loading: 'Chargement',
    select: 'Sélectionner',
    noResults: 'Aucun résultat',
    back: 'Retour',
    newTab: '(nouvel onglet)',
  },
  actions: {
    view: 'Voir',
    edit: 'Modifier',
    delete: 'Supprimer',
    remove: 'Retirer',
    reject: 'Rejeter',
    approve: 'Valider',
    add: 'Ajouter',
    duplicate: 'Dupliquer',
    copy: 'Copier',
    download: 'Télécharger',
    upload: 'Importer',
    search: 'Rechercher',
    history: 'Historique',
    back: 'Retour',
    more: 'Plus d’actions',
  },
  alertDialog: {
    title: 'Confirmer cette action',
    confirm: 'Confirmer',
    cancel: 'Annuler',
  },
  annotatedText: {
    text: 'Document',
    hint: 'Sélectionnez un passage à la souris, au doigt ou avec Maj et les flèches, puis choisissez une étiquette (Tab pour aller au menu). Entrée sur un passage surligné : le lire ou le modifier.',
    sentenceHint: 'Flèches : phrase suivante ou précédente, avec Maj pour en prendre plusieurs. Entrée ou Espace : surligner la phrase. Au doigt, touchez une phrase. Entrée sur un passage surligné : le lire ou le modifier.',
    readonlyHint: 'Entrée ou clic sur un passage surligné : lire son étiquette et son commentaire.',
    legend: 'Étiquettes',
    createMenu: 'Surligner le passage',
    highlight: 'Surligner',
    comment: 'Commenter',
    commentLabel: 'Commentaire',
    save: 'Enregistrer',
    cancel: 'Annuler',
    close: 'Fermer',
    annotation: (number, tag) => (tag ? `Passage ${number}, ${tag}` : `Passage ${number}`),
    noTag: 'Sans étiquette',
    noComment: 'Pas de commentaire',
    addComment: 'Ajouter un commentaire',
    editComment: 'Modifier le commentaire',
    changeTag: 'Changer l’étiquette',
    remove: 'Supprimer',
    description: (tag, comment) => [tag ?? 'Surligné', comment ? `Commentaire : ${comment}` : ''].filter(Boolean).join('. '),
    list: 'Passages surlignés',
    empty: 'Aucun passage surligné pour l’instant.',
    orphans: 'Passages introuvables',
    orphansHint: 'Le texte a changé : ces passages ne s’y trouvent plus.',
    overlapping: 'Autres passages surlignés ici',
    quote: excerpt => `« ${excerpt} »`,
    sentence: (current, total, text) => `Phrase ${current} sur ${total} : ${text}`,
    created: tag => (tag ? `Passage surligné : ${tag}` : 'Passage surligné'),
    updated: 'Surlignage modifié',
    removed: 'Surlignage supprimé',
  },
  appShell: {
    skipLink: 'Aller au contenu',
  },
  calendar: {
    previousMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
  },
  carousel: {
    label: 'Carrousel',
    previous: 'Élément précédent',
    next: 'Élément suivant',
    position: (current, total) => `Élément ${current} sur ${total}`,
    pause: 'Mettre en pause',
    resume: 'Reprendre',
    roleDescription: 'carrousel',
    slideRoleDescription: 'élément',
  },
  checkboxGroup: {
    required: 'obligatoire',
  },
  chat: {
    thread: 'Conversation',
    you: 'Vous',
    system: 'Message automatique',
    typing: name => `${name} écrit`,
    composerLabel: 'Votre message',
    placeholder: 'Écrivez votre message...',
    send: 'Envoyer',
  },
  colorPicker: {
    brand: 'Charte OREMIS, noir et blanc',
    palette: 'Palette',
    recent: 'Récentes',
    custom: 'Couleur personnalisée',
    customCode: 'Code couleur',
    customHint: 'Par exemple #e6007e.',
    customInvalid: 'Écrivez # suivi de 6 chiffres ou lettres de a à f, par exemple #e6007e.',
    apply: 'Appliquer',
    none: 'Aucune couleur',
    brandName: name => ({ marine: 'Marine', bleu: 'Bleu OREMIS', ciel: 'Ciel', creme: 'Crème', mais: 'Maïs', saumon: 'Saumon', abricot: 'Abricot', black: 'Noir', white: 'Blanc' })[name],
    hueName: hue => ({ gray: 'Gris', red: 'Rouge', orange: 'Orange', yellow: 'Jaune', green: 'Vert', teal: 'Sarcelle', cyan: 'Cyan', blue: 'Bleu', indigo: 'Indigo', purple: 'Violet', pink: 'Rose' })[hue],
    shadeName: (hue, shade) => `${hue} ${({ lightest: 'très clair', light: 'clair', medium: 'moyen', dark: 'foncé', darkest: 'très foncé' })[shade]}`,
    lowContrast: 'peu lisible',
    contrast: (ratio, readable, minimum) => (readable
      ? `Lisible : contraste de ${ratio} pour 1.`
      : `Peu lisible : contraste de ${ratio} pour 1, il en faut au moins ${minimum} pour 1. Certaines personnes ne pourront pas lire ce texte.`),
    contrastShort: (ratio, readable, minimum) => (readable ? `Lisible (contraste ${ratio}:1)` : `Peu lisible (contraste ${ratio}:1, au moins ${minimum}:1)`),
  },
  combobox: {
    typeToSearch: 'Tapez pour rechercher',
    typeAtLeast: (count) => `Tapez au moins ${count} caractères`,
    searching: 'Recherche...',
    searchFailed: 'La recherche a échoué, réessayez.',
    remove: (label) => `Retirer ${label}`,
    clear: 'Effacer la sélection',
    selected: (label) => `${label} sélectionné`,
    removed: (label) => `${label} retiré`,
    more: (shown) => `Seuls les ${shown} premiers choix sont affichés. Tapez pour trouver les autres.`,
    results: (count) => (count === 0 ? 'Aucun résultat' : `${count} résultat${count > 1 ? 's' : ''}`),
  },
  command: {
    placeholder: 'Rechercher',
  },
  countdown: {
    label: 'Temps restant',
    duration: (hours, minutes, seconds) => {
      const parts = [
        hours > 0 ? `${hours} ${hours > 1 ? 'heures' : 'heure'}` : '',
        minutes > 0 ? `${minutes} ${minutes > 1 ? 'minutes' : 'minute'}` : '',
        seconds > 0 || (hours === 0 && minutes === 0) ? `${seconds} ${seconds > 1 ? 'secondes' : 'seconde'}` : '',
      ]

      return parts.filter(Boolean).join(' ')
    },
    reminder: (duration) => `Il reste ${duration}.`,
    lessThan: (duration) => `Moins de ${duration}`,
    paused: 'En pause',
    expired: 'Temps écoulé',
    expiredSubmitting: 'Le temps est écoulé : vos réponses sont envoyées.',
  },
  dataTable: {
    empty: 'Aucune donnée',
    filter: (column) => (column ? `Filtrer ${column.toLocaleLowerCase('fr-FR')}...` : 'Filtrer les lignes...'),
    selectPage: 'Sélectionner la page',
    selectRow: (label) => `Sélectionner ${label}`,
    actions: 'Actions',
    rowActions: (label) => `Actions pour ${label}`,
    results: (count) => (count === 0 ? 'Aucun résultat' : `${count} résultat${count > 1 ? 's' : ''}`),
    columns: 'Colonnes',
    selectedRows: (selected, total) => `${selected} ${selected > 1 ? 'lignes sélectionnées' : 'ligne sélectionnée'} sur ${total}`,
    rowsPerPage: 'Lignes par page',
    pageOf: (page, pageCount) => `Page ${page} sur ${pageCount}`,
    view: 'Colonnes',
    sortAscending: 'Croissant',
    sortDescending: 'Décroissant',
    hideColumn: 'Masquer',
    columnHidden: (label) => `Colonne ${label} masquée`,
    firstPage: 'Première page',
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    lastPage: 'Dernière page',
  },
  descriptionList: {
    empty: 'Non renseigné',
  },
  editableTable: {
    rowHeader: 'Ligne',
    row: (row) => `Ligne ${row}`,
    cell: (column, row) => `${column}, ligne ${row}`,
    actions: 'Actions',
    add: 'Ajouter une ligne',
    remove: (row) => `Supprimer la ligne ${row}`,
    removeShort: 'Supprimer',
    added: (row) => `Ligne ${row} ajoutée.`,
    removed: (row) => `Ligne ${row} supprimée.`,
    undo: 'Annuler la suppression',
    restored: (row) => `Ligne ${row} rétablie.`,
    maxRows: (max) => (max > 1 ? `${max} lignes au maximum.` : '1 ligne au maximum.'),
    empty: 'Aucune ligne.',
    emptyValue: 'Non renseigné',
  },
  emergencyContacts: {
    title: "En cas d'urgence, n'attendez pas",
    sms: 'par SMS',
    contacts: [
      { number: '15', label: 'SAMU, urgence médicale', channel: 'tel' },
      { number: '112', label: "Numéro d'urgence européen", channel: 'tel' },
      { number: '3114', label: 'Prévention du suicide, 24h/24', channel: 'tel' },
      { number: '119', label: 'Enfance en danger, 24h/24', channel: 'tel' },
      { number: '3018', label: 'Harcèlement et cyberharcèlement, gratuit et anonyme', channel: 'tel' },
      { number: '114', label: 'Urgences par SMS, pour les personnes sourdes ou malentendantes', channel: 'sms' },
    ],
  },
  errorSummary: {
    title: (count) => (count > 1 ? `Le formulaire contient ${count} erreurs` : 'Le formulaire contient une erreur'),
    item: (label, message) => `${label} : ${message}`,
  },
  fileUpload: {
    required: 'Obligatoire',
    drop: 'Glisser-déposer ou',
    choose: 'choisir un fichier',
    uploadFailed: 'Échec de l\'envoi',
    tooLarge: (maxSize) => `Taille maximale dépassée (${maxSize})`,
    typeNotAccepted: 'Type de fichier non accepté',
    tooMany: (maxFiles) => `Nombre maximum de fichiers atteint (${maxFiles})`,
    uploading: (fileName) => `Envoi de ${fileName}`,
    retry: (fileName) => `Réessayer l'envoi de ${fileName}`,
    remove: (fileName) => `Supprimer ${fileName}`,
    maxSize: (size) => `${size} maximum`,
    anyImage: 'Images',
    anyVideo: 'Vidéos',
    anyAudio: 'Sons',
    uploaded: 'Envoyé',
    uploadedFile: (fileName) => `${fileName} envoyé`,
    removed: (fileName) => `${fileName} supprimé`,
    rejected: (fileName, reason) => `${fileName} refusé : ${reason}`,
    fileList: (label) => (label ? `Fichiers choisis : ${label}` : 'Fichiers choisis'),
    bytes: 'o',
    kilobytes: 'Ko',
    megabytes: 'Mo',
  },
  embed: {
    consentTitle: provider => `Contenu proposé par ${provider}`,
    consentText: provider => `Pour l'afficher, la page doit charger ${provider}. Ce service peut recevoir votre adresse IP et déposer des cookies.`,
    load: provider => `Afficher le contenu de ${provider}`,
    openExternal: provider => `Ouvrir sur le site de ${provider} (nouvel onglet)`,
  },
  footer: {
    legalNav: 'Informations légales',
    socials: 'Réseaux sociaux',
    copyright: year => `© ${year} Association OREMIS`,
    accessibility: status => `Accessibilité : ${{ none: 'non conforme', partial: 'partiellement conforme', full: 'totalement conforme' }[status]}`,
  },
  imageAnnotator: {
    zones: 'Zones sur l’image',
    draw: 'Tracer une zone',
    add: 'Ajouter une zone',
    expand: 'Agrandir',
    zone: (number, tag) => (tag ? `Zone ${number}, ${tag}` : `Zone ${number}`),
    noTag: 'Sans étiquette',
    noComment: 'Pas de commentaire',
    list: 'Liste des zones',
    empty: 'Aucune zone pour l’instant.',
    edit: number => `Modifier la zone ${number}`,
    remove: number => `Supprimer la zone ${number}`,
    tag: 'Étiquette',
    comment: 'Commentaire',
    save: 'Enregistrer',
    cancel: 'Annuler',
    count: (count, max) => `${count} ${count > 1 ? 'zones' : 'zone'}${max === undefined ? '' : ` sur ${max}`}`,
    maxReached: max => `Nombre maximal de zones atteint (${max}). Supprimez une zone pour en ajouter une autre.`,
    added: number => `Zone ${number} ajoutée`,
    moved: (number, x, y) => `Zone ${number} déplacée : ${x} % depuis la gauche, ${y} % depuis le haut`,
    resized: (number, width, height) => `Zone ${number} redimensionnée : ${width} % de large, ${height} % de haut`,
    updated: number => `Zone ${number} enregistrée`,
    removed: number => `Zone ${number} supprimée`,
    keyboardHint: 'Sur une zone : flèches pour la déplacer, Maj + flèches pour la redimensionner, Ctrl en plus pour aller dix fois plus vite. Entrée : étiquette et commentaire. Suppr : supprimer.',
    touchHint: 'Touchez « Tracer une zone », puis glissez le doigt sur l’image. Touchez une zone pour la choisir, puis déplacez-la ou tirez ses coins.',
    readonlyHint: 'Choisissez une zone pour lire son étiquette et son commentaire.',
  },
  pdfViewer: {
    document: 'Document PDF',
    loading: 'Chargement du document',
    page: 'Page',
    of: total => `sur ${total}`,
    pageOf: (page, total) => `Page ${page} sur ${total}`,
    previous: 'Page précédente',
    next: 'Page suivante',
    thumbnails: 'Pages du document',
    zoom: 'Zoom',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    fit: percent => `Zoom ${percent} %, ajuster à la largeur`,
    password: 'Ce PDF est protégé par un mot de passe. Enregistrez-en une copie sans mot de passe, puis réessayez.',
    invalid: 'Ce document ne peut pas être affiché. Vérifiez qu’il s’agit bien d’un PDF, puis réessayez.',
    unreachable: 'Le document n’a pas pu être chargé. Réessayez dans un instant.',
    retry: 'Réessayer',
    noText: 'Cette page est une image : son texte ne peut pas être lu à voix haute.',
  },
  pdfFieldEditor: {
    types: { signature: 'Signature', initials: 'Paraphe', date: 'Date', name: 'Nom', email: 'E-mail', text: 'Texte', checkbox: 'Case à cocher' },
    fieldsFor: 'Champs à remplir par',
    add: 'Ajouter un champ',
    addType: type => `Ajouter : ${type}`,
    hint: 'Glissez un champ sur la page, ou cliquez dessus pour le poser au milieu. Sur un champ : flèches pour le déplacer, Maj + flèches pour le redimensionner, Ctrl pour aller plus vite, Page suivante ou précédente pour changer de page, Entrée pour ses réglages, Suppr pour le supprimer.',
    touchHint: 'Touchez un type de champ pour le poser au milieu de la page. Touchez un champ posé pour le choisir, puis déplacez-le ou tirez ses coins.',
    count: count => (count > 1 ? `${count} champs` : `${count} champ`),
    empty: 'Aucun champ pour l’instant.',
    nobody: 'sans signataire',
    optional: 'facultatif',
    onPage: page => `page ${page}`,
    edit: field => `Régler : ${field}`,
    remove: field => `Supprimer : ${field}`,
    removeThis: 'Supprimer le champ',
    duplicate: 'Dupliquer le champ',
    settings: type => `Réglages du champ ${type}`,
    recipient: 'À remplir par',
    fieldLabel: 'Intitulé',
    fieldLabelHint: 'Ce qui est demandé, par exemple « Fonction ».',
    required: 'Obligatoire',
    automatic: 'Rempli automatiquement au moment de la signature.',
    page: 'Page',
    position: 'Position et taille, en % de la page',
    left: 'Depuis la gauche',
    top: 'Depuis le haut',
    width: 'Largeur',
    height: 'Hauteur',
    withoutSignature: names => `Pas encore de champ signature pour : ${names.join(', ')}.`,
    added: (type, page) => `Champ ${type} ajouté, page ${page}`,
    removed: type => `Champ ${type} supprimé`,
    placed: (page, x, y, width, height) => `Page ${page}, ${x} % depuis la gauche, ${y} % depuis le haut, ${width} % de large, ${height} % de haut`,
  },
  pdfFieldFiller: {
    field: (label, filled, required, value) => `${label}, ${filled ? `rempli${value ? ` : ${value}` : ''}, modifier` : `à remplir${required ? ', obligatoire' : ', facultatif'}`}`,
    checkbox: (label, required) => `${label}${required ? ', obligatoire' : ', facultatif'}`,
    other: (label, owner) => (owner ? `${label} : ${owner}` : `${label}, autre signataire`),
    progress: (done, total) => `${done} ${done > 1 ? 'champs remplis' : 'champ rempli'} sur ${total}`,
    progressLabel: 'Champs obligatoires remplis',
    allDone: 'Tous les champs obligatoires sont remplis',
    next: 'Champ suivant',
    yourSignature: 'Votre signature',
    yourInitials: 'Votre paraphe',
    reused: 'Elle sera proposée pour vos autres champs signature : il suffira de les toucher.',
    apply: 'Valider',
    clear: 'Vider le champ',
    cancel: 'Annuler',
  },
  signaturePad: {
    label: 'Signature',
    ways: 'Façon de signer',
    modes: { draw: 'Dessiner', type: 'Écrire', upload: 'Importer' },
    area: 'Zone de dessin de la signature, vide',
    drawn: 'Zone de dessin de la signature, dessinée',
    drawHint: 'Dessinez avec la souris, le doigt ou un stylet. Vous ne pouvez pas dessiner ? Choisissez « Écrire ».',
    drawOnlyHint: 'Dessinez avec la souris, le doigt ou un stylet.',
    undo: 'Annuler le dernier trait',
    clear: 'Effacer',
    undone: 'Dernier trait annulé',
    cleared: 'Signature effacée',
    yourName: 'Votre nom',
    picture: 'Photo ou scan de votre signature',
    pictureHint: 'Signez sur une feuille blanche. JPG, PNG ou WebP, 8 Mo au plus.',
    unreadable: 'Aucune signature n’a été trouvée dans cette image. Essayez une photo plus nette, sur une feuille blanche.',
    preview: 'Aperçu',
    previewAlt: 'Aperçu de votre signature',
  },
  timeline: {
    term: label => `${label} :`,
  },
  imageViewer: {
    gallery: 'Galerie d’images',
    enlarge: alt => `Agrandir : ${alt}`,
    position: (current, total) => `Image ${current} sur ${total}`,
    previous: 'Image précédente',
    next: 'Image suivante',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    fit: 'Ajuster',
    zoomLabel: 'Niveau de zoom',
    zoomLevel: percent => `${percent} %`,
    description: alt => `Description : ${alt}`,
    keyboardHint: 'Flèches gauche et droite : image précédente ou suivante. + et - : zoom, 0 : ajuster. Image agrandie : les flèches la déplacent.',
  },
  mediaPlayer: {
    spokenTime: (hours, minutes, seconds) => {
      const parts = [
        hours > 0 ? `${hours} ${hours > 1 ? 'heures' : 'heure'}` : '',
        minutes > 0 ? `${minutes} ${minutes > 1 ? 'minutes' : 'minute'}` : '',
        seconds > 0 || (hours === 0 && minutes === 0) ? `${seconds} ${seconds > 1 ? 'secondes' : 'seconde'}` : '',
      ]

      return parts.filter(Boolean).join(' ')
    },
    play: 'Lecture',
    pause: 'Pause',
    back: (seconds) => `Reculer de ${seconds} secondes`,
    forward: (seconds) => `Avancer de ${seconds} secondes`,
    mute: 'Couper le son',
    unmute: 'Remettre le son',
    volume: 'Volume',
    volumeValue: (percent) => `${percent} %`,
    seek: 'Position de lecture',
    position: (current, total) => `${current} sur ${total}`,
    speed: 'Vitesse de lecture',
    speedValue: (rate) => `${rate}×`,
    captions: 'Sous-titres',
    captionsTrack: 'Langue des sous-titres',
    captionsOff: 'Désactivés',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    download: 'Télécharger le média',
    unsupported: 'Votre navigateur ne sait pas lire ce média. La transcription en donne le contenu.',
    failed: 'Le média ne se charge pas',
    failedHint: 'Vérifiez votre connexion, puis réessayez.',
    shortcuts: 'Raccourcis clavier',
    shortcutsList: [
      'Espace ou K : lecture ou pause',
      'Flèches gauche et droite : reculer ou avancer de 5 secondes',
      'Flèches haut et bas : volume',
      'M : couper ou remettre le son',
      'C : sous-titres',
      'F : plein écran',
    ],
    markers: 'Repères',
    markersOnBar: 'Repères sur la barre de lecture',
    addMarker: 'Poser un repère ici',
    noMarkers: 'Aucun repère pour l’instant.',
    goTo: (time) => `Aller à ${time}`,
    markerAt: (time, label) => (label ? `Repère à ${time} : ${label}` : `Repère à ${time}`),
    newMarker: (time) => `Nouveau repère à ${time}`,
    editMarker: (time) => `Modifier le repère à ${time}`,
    removeMarker: (time) => `Supprimer le repère à ${time}`,
    markerLabel: 'Titre du repère',
    markerLabelHint: 'Ce que vous remarquez, en quelques mots.',
    markerComment: 'Commentaire',
    saveMarker: 'Enregistrer le repère',
    cancel: 'Annuler',
    markerAdded: (time) => `Repère posé à ${time}.`,
    markerSaved: (time) => `Repère à ${time} enregistré.`,
    markerRemoved: (time) => `Repère à ${time} supprimé.`,
    transcript: 'Transcription',
    showTranscript: 'Afficher la transcription',
    hideTranscript: 'Masquer la transcription',
    searchTranscript: 'Rechercher dans la transcription',
    searchResults: (count) => (count === 0 ? 'Aucun passage trouvé.' : count > 1 ? `${count} passages trouvés.` : '1 passage trouvé.'),
    currentPassage: 'En cours de lecture :',
  },
  linkList: {
    empty: 'Aucun élément.',
  },
  loadFailed: {
    page: 'La page ne s\'est pas chargée correctement. Vérifiez votre connexion, puis rechargez-la.',
    reload: 'Recharger la page',
    reloadWarning: 'Recharger efface ce que vous avez saisi sans l\'enregistrer.',
    element: (label) => (label ? `« ${label} » ne s'est pas chargé.` : 'Cet élément ne s\'est pas chargé.'),
    retry: 'Réessayer',
  },
  navigation: {
    offline: 'Pas de connexion : rien n\'a été envoyé. Ce que vous avez saisi est toujours là, réessayez quand la connexion sera revenue.',
    offlinePage: 'Pas de connexion : la page ne peut pas s\'ouvrir. Réessayez quand la connexion sera revenue.',
    interrupted: 'La connexion a été coupée pendant l\'envoi. Ce que vous avez saisi est toujours là. Vérifiez si l\'envoi a été pris en compte avant de recommencer.',
    serverError: 'Le serveur a répondu par une erreur. Ce que vous avez saisi est toujours là. Vérifiez si l\'envoi a été pris en compte avant de recommencer.',
    nextPageFailed: 'L\'envoi est parti, mais la page suivante ne s\'ouvre pas. Vérifiez s\'il a été pris en compte avant de recommencer.',
    nextPage: 'Ouvrir la page suivante (nouvel onglet)',
    refused: 'Le serveur a refusé cet envoi.',
    tooLarge: 'L\'envoi est trop lourd. Choisissez des fichiers plus légers, ou envoyez-les en plusieurs fois.',
    tooManyRequests: 'Trop d\'envois en peu de temps. Attendez un peu, puis recommencez.',
    blocked: (code) => `La protection du site a bloqué cet envoi. Ce que vous avez saisi est toujours là. ${code ? `Transmettez ce code à l'équipe technique : ${code}` : 'Prévenez l\'équipe technique.'}`,
    textKept: 'Ce que vous avez saisi est toujours là.',
    sessionRenewed: 'Cette page était ouverte depuis trop longtemps. Elle est de nouveau prête et ce que vous avez saisi est toujours là : vous pouvez renvoyer.',
    signedOut: 'Votre session a pris fin. Ce que vous avez saisi est toujours là : reconnectez-vous dans un nouvel onglet, puis revenez ici pour renvoyer.',
    signIn: 'Se reconnecter dans un nouvel onglet',
    sessionStuck: 'Cette page a expiré et n\'a pas pu être remise en état. Copiez ce que vous avez saisi, puis rechargez la page.',
    errorPage: 'Voir la page d\'erreur (nouvel onglet)',
    unsaved: 'Vos modifications ne sont pas enregistrées. Quitter cette page quand même ?',
  },
  navbar: {
    unknownRole: 'Rôle inconnu',
    home: 'accueil',
    menu: 'Menu',
    closeMenu: 'Fermer le menu',
  },
  navigationMenu: {
    label: 'Navigation',
  },
  numberInput: {
    decrement: 'Décrémenter',
    increment: 'Incrémenter',
  },
  pagination: {
    label: 'Pagination',
    previous: 'Page précédente',
    next: 'Page suivante',
    page: (page) => `Page ${page}`,
  },
  quickExit: {
    label: 'Quitter vite',
    description: 'Quitte ce site tout de suite et ouvre une page neutre.',
    shortcut: 'Raccourci : appuyez deux fois sur Échap.',
  },
  richTextEditor: {
    placeholder: 'Rédigez votre contenu…',
    toolbar: 'Mise en forme du contenu',
    heading: 'Titre',
    subheading: 'Sous-titre',
    bold: 'Gras',
    italic: 'Italique',
    subscript: 'Indice',
    superscript: 'Exposant',
    link: 'Lien',
    linkPrompt: 'URL du lien :',
    linkRefused: 'Le lien n\'a pas pu être ajouté. Vérifiez son adresse, par exemple https://www.oremis.fr.',
    linkNotHere: 'Vous ne pouvez pas mettre de lien à cet endroit. Placez-vous dans du texte simple, puis réessayez.',
    highlight: 'Surligner',
    textColor: 'Couleur du texte',
    textColorName: color => ({ red: 'Rouge', orange: 'Orange', green: 'Vert', blue: 'Bleu', purple: 'Violet', gray: 'Gris' })[color],
    removeTextColor: 'Retirer la couleur du texte',
    removeTextColorShort: 'Retirer la couleur',
    highlightColor: 'Couleur de surlignage',
    removeHighlight: 'Retirer le surlignage',
    lowContrastText: (count) => (count > 1
      ? `${count} passages sont peu lisibles : leur couleur est trop pâle sur le fond, ou trop proche de celle de leur surlignage. Choisissez une couleur marquée « Lisible ».`
      : '1 passage est peu lisible : sa couleur est trop pâle sur le fond, ou trop proche de celle de son surlignage. Choisissez une couleur marquée « Lisible ».'),
    alignLeft: 'Aligner à gauche',
    alignCenter: 'Centrer',
    alignRight: 'Aligner à droite',
    bulletList: 'Liste à puces',
    orderedList: 'Liste numérotée',
    taskList: 'Liste à cocher',
    blockquote: 'Citation',
    codeBlock: 'Bloc de code',
    details: 'Section repliable',
    calloutInfo: 'Encadré info',
    calloutSuccess: 'Encadré succès',
    calloutWarning: 'Encadré avertissement',
    calloutDanger: 'Encadré danger',
    image: 'Insérer une image',
    youtube: 'Intégrer une vidéo YouTube',
    youtubePrompt: 'Collez le lien de la vidéo YouTube :',
    youtubeRefused: 'Cette adresse n\'est pas celle d\'une vidéo YouTube. Copiez le lien de la vidéo sur youtube.com.',
    table: 'Insérer un tableau',
    emoji: 'Insérer un emoji',
    undo: 'Annuler',
    redo: 'Rétablir',
    counts: (characters, words) => `${characters} caractères · ${words} mots`,
    noUploadHandler: 'Vous ne pouvez pas ajouter d\'image dans ce texte.',
    pastedImagesDropped: 'Les images n\'ont pas toutes été gardées. Ajoutez-les une par une.',
    uploadFailed: 'L\'envoi de l\'image a échoué. Réessayez avec un fichier JPG, PNG ou WebP de moins de 8 Mo.',
    imageUploading: 'Envoi de l\'image en cours…',
    imageUploaded: 'Image envoyée.',
    imageStillUploading: 'Votre image est encore en cours d\'envoi. Attendez la fin de l\'envoi, puis enregistrez de nouveau.',
    imageProperties: 'Texte alternatif et taille de l\'image',
    imagePanelTitle: 'Description de l\'image',
    imageAlt: 'Texte alternatif',
    imageAltHint: 'Ce que l\'image apporte au contenu, en une phrase courte. Il est lu par les lecteurs d\'écran.',
    imageDecorative: 'Image décorative (elle n\'apporte aucune information)',
    imageCaption: 'Légende (facultative)',
    imageCaptionHint: 'Affichée sous l\'image, pour tout le monde : la source, le lieu, le nom des personnes...',
    imageAltRequired: 'Saisissez un texte alternatif, ou cochez « Image décorative ».',
    imageWidth: 'Largeur',
    imageWidthSmall: 'Petite',
    imageWidthMedium: 'Moyenne',
    imageWidthFull: 'Pleine largeur',
    imageInsert: 'Insérer l\'image',
    imageSave: 'Enregistrer',
    cancel: 'Annuler',
    tableProperties: 'Légende et colonnes du tableau',
    tablePanelTitle: 'Tableau',
    tableCaption: 'Légende du tableau',
    tableCaptionHint: 'Le titre du tableau, en quelques mots. Il est affiché au-dessus et lu en premier par les lecteurs d\'écran.',
    tableColumnWidth: 'Largeur de la colonne',
    tableColumnNarrow: 'Étroite',
    tableColumnMedium: 'Moyenne',
    tableColumnWide: 'Large',
    tableColumnAuto: 'Automatique',
    imagesMissingAlt: (count) => (count > 1
      ? `${count} images sans texte alternatif : sélectionnez-les une à une puis utilisez le bouton « Texte alternatif et taille de l'image ».`
      : '1 image sans texte alternatif : sélectionnez-la puis utilisez le bouton « Texte alternatif et taille de l\'image ».'),
    skippedHeadings: (count) => (count > 1
      ? `${count} titres sautent un niveau : un « Sous-titre » doit suivre un « Titre ». Les lecteurs d'écran s'appuient sur ce plan.`
      : '1 titre saute un niveau : un « Sous-titre » doit suivre un « Titre ». Les lecteurs d\'écran s\'appuient sur ce plan.'),
    tablesWithoutHeaders: (count) => (count > 1
      ? `${count} tableaux n'ont pas de ligne d'en-tête : les lecteurs d'écran ne peuvent pas nommer leurs colonnes.`
      : '1 tableau n\'a pas de ligne d\'en-tête : les lecteurs d\'écran ne peuvent pas nommer ses colonnes.'),
    youtubeTitlePrompt: 'Titre de la vidéo (lu par les lecteurs d\'écran) :',
    youtubeDefaultTitle: 'Vidéo YouTube',
    taskCheckbox: (text) => text || 'Tâche sans texte',
    detailsExpand: 'Déplier la section',
    detailsCollapse: 'Replier la section',
    calloutPrefixInfo: 'Information :',
    calloutPrefixSuccess: 'Succès :',
    calloutPrefixWarning: 'Attention :',
    calloutPrefixDanger: 'Danger :',
    emojiName: (name) => ({
      bulb: 'Ampoule',
      white_check_mark: 'Coche',
      warning: 'Avertissement',
      pushpin: 'Punaise',
      dart: 'Dans le mille',
      thumbsup: 'Pouce levé',
      fire: 'Feu',
      memo: 'Mémo',
      clock3: 'Horloge',
      date: 'Calendrier',
      sparkles: 'Étincelles',
      rocket: 'Fusée',
      mortar_board: 'Toque de diplômé',
      books: 'Livres',
      bell: 'Cloche',
      exclamation: 'Point d\'exclamation',
      question: 'Point d\'interrogation',
      clap: 'Applaudissements',
      raised_hands: 'Mains levées',
      speech_balloon: 'Bulle de dialogue',
      paperclip: 'Trombone',
      framed_picture: 'Cadre photo',
      tada: 'Fête',
      blush: 'Visage souriant',
    } as Record<string, string>)[name] ?? name.replaceAll('_', ' '),
    blocksPlaceholder: 'Écrivez, ou tapez / pour insérer un bloc',
    blocksHelp: 'Astuce : tapez / pour insérer un bloc. Alt + flèche haut ou bas déplace le bloc, Alt + F10 met en forme le texte sélectionné.',
    slashMenu: 'Insérer un bloc',
    slashEmpty: 'Aucun bloc ne correspond',
    slashBlock: block => ({
      paragraph: { title: 'Texte', hint: 'Un paragraphe simple', keywords: 'paragraphe texte normal' },
      heading: { title: 'Titre', hint: 'Grand titre de partie', keywords: 'titre h2 partie' },
      subheading: { title: 'Sous-titre', hint: 'Titre plus petit', keywords: 'sous titre h3' },
      bulletList: { title: 'Liste à puces', hint: 'Une liste simple', keywords: 'liste puces' },
      orderedList: { title: 'Liste numérotée', hint: 'Des étapes dans l\'ordre', keywords: 'liste numero etapes ordre' },
      taskList: { title: 'Liste de tâches', hint: 'Des cases à cocher', keywords: 'liste taches cases cocher todo' },
      blockquote: { title: 'Citation', hint: 'Les mots de quelqu\'un', keywords: 'citation guillemets' },
      calloutInfo: { title: 'Encadré info', hint: 'Une information à retenir', keywords: 'encadre info note information' },
      calloutSuccess: { title: 'Encadré succès', hint: 'Une bonne nouvelle, une réussite', keywords: 'encadre succes reussite bravo' },
      calloutWarning: { title: 'Encadré avertissement', hint: 'Un point de vigilance', keywords: 'encadre avertissement attention vigilance' },
      calloutDanger: { title: 'Encadré danger', hint: 'Un risque, une interdiction', keywords: 'encadre danger risque interdit' },
      image: { title: 'Image', hint: 'Depuis votre ordinateur', keywords: 'image photo illustration' },
      table: { title: 'Tableau', hint: '3 colonnes, 3 lignes', keywords: 'tableau grille colonnes' },
      youtube: { title: 'Vidéo YouTube', hint: 'Une vidéo avec son titre', keywords: 'video youtube film' },
      details: { title: 'Section repliable', hint: 'Un contenu à déplier', keywords: 'section repliable details deplier accordeon' },
      separator: { title: 'Séparateur', hint: 'Une ligne entre deux parties', keywords: 'separateur ligne trait' },
    })[block],
    blockHandle: 'Poignée du bloc',
    blockHandleTitle: 'Glisser pour déplacer, cliquer pour les options',
    blockMenu: 'Options du bloc',
    insertBlock: 'Insérer un bloc',
    blockMoveUp: 'Monter',
    blockMoveDown: 'Descendre',
    blockDuplicate: 'Dupliquer',
    blockDelete: 'Supprimer',
    blockMovedUp: 'Bloc monté',
    blockMovedDown: 'Bloc descendu',
    blockAlreadyFirst: 'Ce bloc est déjà le premier',
    blockAlreadyLast: 'Ce bloc est déjà le dernier',
    blockDuplicated: 'Bloc dupliqué',
    blockDeleted: 'Bloc supprimé',
    selectionToolbar: 'Mise en forme de la sélection',
    underline: 'Souligné',
    strike: 'Barré',
    views: 'Affichage du contenu',
    viewWrite: 'Écrire',
    viewPreview: 'Aperçu',
    viewSource: 'Code HTML',
    sourceHint: 'Un bloc par ligne. Vos modifications sont chargées dans l\'éditeur en revenant sur « Écrire » ; ce que l\'éditeur ne sait pas afficher est retiré.',
    sourceLoaded: 'Le code a été chargé dans l\'éditeur.',
  },
  saveStatus: {
    saving: 'Enregistrement…',
    savedJustNow: 'Enregistré à l\'instant',
    savedSecondsAgo: (seconds) => `Enregistré il y a ${seconds} s`,
    savedMinutesAgo: (minutes) => `Enregistré il y a ${minutes} min`,
    savedAt: (time) => `Enregistré à ${time}`,
    offline: 'Hors ligne : enregistré sur cet appareil',
    error: 'Échec de l\'enregistrement, nouvel essai…',
    retry: 'Réessayer',
    recovered: 'Vos modifications sont de nouveau enregistrées.',
  },
  rubric: {
    criterion: 'Critère',
    notAcquired: 'Non acquis',
    partial: 'Partiel',
    acquired: 'Acquis',
    // French: singular below 2 (« 0,5 point », « 1 point », « 2 points »).
    points: (value, amount) => `${value} point${Math.abs(amount) >= 2 ? 's' : ''}`,
    criterionPoints: (max, maxAmount, earned) => (earned === undefined
      ? `${max} point${maxAmount >= 2 ? 's' : ''}`
      : `${earned} / ${max} point${maxAmount >= 2 ? 's' : ''}`),
    manualPoints: max => `Points (sur ${max})`,
    manualPointsFor: (criterion, max) => `${criterion} : points (sur ${max})`,
    adjustPoints: max => `Ajuster les points (sur ${max})`,
    adjustPointsFor: (criterion, max) => `${criterion} : ajuster les points (sur ${max})`,
    adjustHint: 'Facultatif : laissez vide pour garder les points du niveau.',
    adjusted: 'Points ajustés par l’examinateur.',
    eliminatory: 'Éliminatoire',
    eliminatedCriterion: 'Critère éliminatoire non acquis',
    suggested: 'Suggéré',
    comment: 'Commentaire',
    commentFor: criterion => `Commentaire : ${criterion}`,
    notGraded: 'Non noté',
    chosenLevel: 'Niveau obtenu :',
    levelHeader: 'Niveau obtenu',
    total: 'Total',
    totalPoints: (points, max, maxAmount) => `${points} / ${max} point${maxAmount >= 2 ? 's' : ''}`,
    threshold: value => `Seuil de réussite : ${value}`,
    passed: 'Réussi',
    failed: 'Non réussi',
    eliminated: 'Éliminé',
    incomplete: 'Notation incomplète',
    graded: 'Notation complète',
    remaining: count => `${count} critère${count > 1 ? 's' : ''} à noter`,
    eliminatedBy: criteria => `Critère${criteria.length > 1 ? 's' : ''} éliminatoire${criteria.length > 1 ? 's' : ''} non acquis : ${criteria.join(', ')}`,
    announce: (total, percent, status) => `Total : ${total}, ${percent}.${status ? ` ${status}.` : ''}`,
  },
  sidebar: {
    label: 'Navigation principale',
    collapse: 'Réduire la navigation',
    expand: 'Étendre la navigation',
    notifications: (count) => (count === undefined ? 'Notification' : `${count} notification${count > 1 ? 's' : ''}`),
  },
  slider: {
    value: 'Valeur',
  },
  sortableList: {
    handle: (label) => `Déplacer ${label}`,
    instructions: 'Espace pour saisir, flèches haut et bas pour déplacer, Espace pour déposer, Échap pour annuler.',
    grabbed: (label, position, total) => `Déplacement de ${label}, position ${position} sur ${total}.`,
    moved: (position, total, list) => (list ? `${list}, position ${position} sur ${total}.` : `Position ${position} sur ${total}.`),
    dropped: (label, position, total) => `Déplacement terminé : ${label}, position ${position} sur ${total}.`,
    cancelled: (label) => `Déplacement annulé : ${label} reprend sa place.`,
    empty: 'Aucun élément.',
    moveUp: (label) => `Monter ${label}`,
    moveDown: (label) => `Descendre ${label}`,
    full: (list) => (list ? `${list} : cette case est pleine.` : 'Cette case est pleine'),
  },
  stepper: {
    label: 'Étapes',
    status: (current, total) => `Étape ${current} sur ${total}`,
    step: 'Étape',
  },
  tagInput: {
    placeholder: 'Ajouter...',
    remove: (tag) => `Supprimer ${tag}`,
    added: (tag) => `${tag} ajouté`,
    removed: (tag) => `${tag} supprimé`,
    limit: (max) => `${max} maximum atteint`,
  },
  themeToggle: {
    toDark: 'Passer en thème sombre',
    toLight: 'Passer en thème clair',
  },
  toast: {
    label: 'Notification',
    region: 'Notifications, touche {hotkey}',
  },
  validation: {
    required: 'Ce champ est requis',
    email: 'Adresse email invalide',
    minLength: (min) => `Minimum ${min} caractères`,
    maxLength: (max) => `Maximum ${max} caractères`,
    pattern: 'Format invalide',
    min: (min) => `Valeur minimale : ${min}`,
    max: (max) => `Valeur maximale : ${max}`,
  },
  workspace: {
    reference: 'Dossier',
    main: 'Travail',
    open: 'Voir le dossier',
    count: (count) => (count > 1 ? `${count} documents` : `${count} document`),
    resize: (label) => `Largeur du volet ${label}`,
  },
}
