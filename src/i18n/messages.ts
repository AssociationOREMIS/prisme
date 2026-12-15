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
    /** What screen readers call the carousel and each of its slides (`aria-roledescription`). */
    roleDescription: string
    slideRoleDescription: string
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
    /** Read to screen readers as the list of options changes. */
    results: (count: number) => string
  }
  command: {
    placeholder: string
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
    firstPage: string
    previousPage: string
    nextPage: string
    lastPage: string
  }
  descriptionList: {
    empty: string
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
  linkList: {
    empty: string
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
    table: string
    emoji: string
    undo: string
    redo: string
    counts: (characters: number, words: number) => string
    noUploadHandler: string
    uploadFailed: string
    /** Live status while an image uploads, and once it is uploaded. */
    imageUploading: string
    imageUploaded: string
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
    roleDescription: 'carrousel',
    slideRoleDescription: 'élément',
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
    results: (count) => (count === 0 ? 'Aucun résultat' : `${count} résultat${count > 1 ? 's' : ''}`),
  },
  command: {
    placeholder: 'Rechercher',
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
    selectedRows: (selected, total) => `${selected} sur ${total} ligne(s) sélectionnée(s).`,
    rowsPerPage: 'Lignes par page',
    pageOf: (page, pageCount) => `Page ${page} sur ${pageCount}`,
    view: 'Vue',
    sortAscending: 'Croissant',
    sortDescending: 'Décroissant',
    hideColumn: 'Masquer',
    firstPage: 'Première page',
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    lastPage: 'Dernière page',
  },
  descriptionList: {
    empty: 'Non renseigné',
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
  linkList: {
    empty: 'Aucun élément.',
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
    table: 'Insérer un tableau',
    emoji: 'Insérer un emoji',
    undo: 'Annuler',
    redo: 'Rétablir',
    counts: (characters, words) => `${characters} caractères · ${words} mots`,
    noUploadHandler: 'Aucun gestionnaire d\'envoi d\'image n\'est configuré pour cet éditeur.',
    uploadFailed: 'L\'envoi de l\'image a échoué. Réessayez avec un fichier JPG, PNG ou WebP de moins de 8 Mo.',
    imageUploading: 'Envoi de l\'image en cours…',
    imageUploaded: 'Image envoyée.',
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
}
