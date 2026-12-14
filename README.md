# Prisme

Prisme est la bibliotheque UI Vue 3 officielle des applications web OREMIS.

Elle fournit des composants, des styles et des tokens de design pour construire des interfaces coherentes dans l'ecosysteme OREMIS.

## Requirements

1. Node 24 ou plus recent.
2. Vue 3.5 ou plus recent.
3. Un navigateur moderne compatible avec Tailwind CSS v4.

## Typographie

Prisme utilise deux polices, reprises du design system Atmosphere :
- **Nunito Sans** pour le texte (`--pr-font-sans`, applique a tous les composants via `reset.css`), en police variable : un seul fichier couvre toutes les graisses ;
- **Poppins** pour les grands titres (`--pr-font-heading`) : `PrTypography` de `h1` a `h4`, en-tete de page, titres de carte, de fenetre, de volet et de navbar. Les petits titres (alertes, toasts, listes) restent en Nunito Sans, plus lisible a petite taille.

Importez `@oremis/prisme/fonts.css` pour les charger : sans cela, les navigateurs retombent silencieusement sur la police systeme (`ui-sans-serif`/`system-ui`).

Les polices sont auto-hebergees plutot que chargees depuis Google Fonts : avec un `<link>` vers `fonts.googleapis.com`, le navigateur de chaque visiteur transmet son adresse IP a Google, ce qui a deja ete sanctionne en Europe au titre du RGPD (sans consentement prealable). Pour une association dont le public peut etre vulnerable, ce n'est pas acceptable. `@oremis/prisme/fonts.css` s'appuie sur [`@fontsource-variable/nunito-sans`](https://fontsource.org/fonts/nunito-sans) et [`@fontsource/poppins`](https://fontsource.org/fonts/poppins) (installes avec Prisme) : les fichiers de police sont servis par votre application.

```ts
// Avant styles.css. Prisme fournit les polices (@fontsource) : le bundler de l'app sert les fichiers.
import '@oremis/prisme/fonts.css'
import '@oremis/prisme/styles.css'
```

Avec `mountPrismeIsolated()`, chargez la police dans le document hote (import ci-dessus dans l'entree JS de la page), pas dans l'option `styles` : les navigateurs Chromium ignorent les `@font-face` declares a l'interieur d'un shadow root. Une fois declaree dans la page, la police est utilisable dans le shadow DOM.

## Usage

1. Installez le package.

```bash
npm install @oremis/prisme
```

2. Importez les styles.

```ts
import '@oremis/prisme/styles.css'
```

3. Utilisez les composants. L'entree principale ne depend pas de tiptap : seul `PrRichTextEditor` en a besoin, et il est expose par une entree dediee (voir plus bas).

```vue
<script setup lang="ts">
import { PrButton } from '@oremis/prisme'
</script>

<template>
  <PrButton>Continuer</PrButton>
</template>
```

4. Consultez la documentation Storybook.

```text
https://associationoremis.github.io/prisme/
```

### Composants controles (v-model)

La valeur d'un champ passe toujours par un `v-model` nu (`modelValue`). Un etat qui n'est pas une valeur de formulaire (ouvert, page, replie) garde son nom, comme dans la primitive [reka-ui](https://reka-ui.com) enveloppee :

| Composant(s) | Prop | v-model |
| --- | --- | --- |
| Champs (`PrInput`, `PrSelect`, `PrCheckbox`, `PrSwitch`, `PrToggle`...), `PrAccordion`, `PrTabs`, `PrSortableList` (les elements, dans l'ordre) | `modelValue` | `v-model="valeur"` |
| `PrCollapsible`, `PrDialog`, `PrSheet`, `PrPopover`, `PrToast`, `PrAlertDialog`, `PrDropdownMenu` | `open` | `v-model:open="valeur"` |
| `PrPagination`, `PrDataTable` | `page` | `v-model:page="valeur"` |
| `PrSidebar`, `PrAppShell` | `collapsed` | `v-model:collapsed="valeur"` |

Pour un usage non controle (un formulaire Blade, sans etat cote consommateur), donnez la valeur de depart avec `default-value`, `default-checked`, `default-pressed` ou `default-open` selon le composant. Un `model-value` sans ecouteur fait la meme chose sur les champs texte (`PrInput`, `PrTextarea`) : le champ garde ce qui est tape, meme quand une erreur s'affiche. Dans une vue Blade : `<pr-input name="nom" default-value="{{ old('nom', $benevole->nom) }}">` ou `<pr-checkbox name="active" default-checked>`.

Avant la 0.20, `PrCheckbox` et `PrSwitch` utilisaient `v-model:checked`, `PrToggle` `v-model:pressed` : ces noms n'existent plus depuis la 1.0 (voir « Passer de 0.x a 1.0 »).

### Textes et langue

Les textes que Prisme ecrit lui-meme (boutons Fermer/Annuler, noms lus par les lecteurs d'ecran, messages vides, erreurs, messages de `usePrForm`) sont en francais par defaut. L'option `messages` les remplace, en entier ou en partie :

```ts
import { Prisme, prMessagesEn } from '@oremis/prisme'

app.use(Prisme, { messages: prMessagesEn }) // tout en anglais
app.use(Prisme, { messages: { dataTable: { empty: 'Aucun benevole' } } }) // un seul texte
```

La meme option existe sur `registerPrisme(app, { messages })` (Blade) et `mountPrismeIsolated(..., { messages })`. `locale` (dans les messages) regle les noms de mois et de jours et le format des nombres. Un prop sur le composant (`close-label`, `placeholder`, `empty-text`...) reste prioritaire pour cette instance. `usePrMessages()` donne ces textes a un composant de l'app, et le type `PrMessages` liste toutes les cles.

### Formulaires (`usePrForm`)

`usePrForm` garde les valeurs et les erreurs d'un formulaire, valide avec des regles (`required()`, `email()`, `minLength(2)`...) et reprend les erreurs d'une reponse Laravel 422.

```vue
<script setup lang="ts">
import { email, PrErrorSummary, PrInput, required, usePrForm } from '@oremis/prisme'

const { fields, errors, errorList, handleSubmit } = usePrForm({
  name: { initialValue: '', rules: [required()], label: 'Nom' },
  email: { initialValue: '', rules: [required(), email()], label: 'Email' },
})

const save = () => handleSubmit(() => axios.post('/benevoles', { name: fields.name.value, email: fields.email.value }))
</script>

<template>
  <form @submit.prevent="save">
    <PrErrorSummary :errors="errorList" />
    <PrInput v-model="fields.name.value" :error="errors.name.value ?? undefined" label="Nom" />
    <PrInput v-model="fields.email.value" :error="errors.email.value ?? undefined" label="Email" type="email" />
  </form>
</template>
```

Quand `handleSubmit` refuse l'envoi (regles ou 422), le focus va au premier champ en erreur : au clavier ou avec un lecteur d'ecran, on arrive directement sur ce qu'il faut corriger. Le champ est cherche dans le formulaire qui a le focus ; avec plusieurs formulaires ou un envoi declenche ailleurs, passez-le : `usePrForm(schema, { form: formRef })`. `focusOnError: false` desactive ce comportement.

`PrErrorSummary` liste les erreurs au-dessus du formulaire, annoncees des leur apparition (`role="alert"`) : « Email : Adresse email invalide » grace au `label` de chaque champ. En Blade, il prend des messages simples (`<pr-error-summary :errors='@json($errors->all())'></pr-error-summary>`) ou, mieux, le sac d'erreurs de Laravel : `:errors='@json($errors->toArray())'`. Chaque message qui connait son champ devient alors un lien qui place le focus dans le champ (trouve par son `id`, puis par son `name`, `documents.0` comme `documents[]`), sur le modele de GOV.UK. `focus-on-show` place le focus sur le resume a son apparition, pour qu'un lecteur d'ecran le lise et que le clavier enchaine sur ses liens ; sans lui, `usePrForm` place le focus dans le premier champ en erreur.

### Toasts depuis le code (`usePrToast`)

Placez un `PrToastProvider` dans le layout de l'app, puis affichez un toast depuis n'importe quel code, composant ou non (un store, un intercepteur HTTP) :

```ts
import { usePrToast } from '@oremis/prisme'

const { toast, dismiss } = usePrToast()
const id = toast({ title: 'Benevole ajoute', description: 'Camille MARTIN a rejoint l\'equipe.', variant: 'success' })
toast({ title: 'Connexion perdue', variant: 'danger', actionLabel: 'Reessayer', onAction: reconnect })
```

Un toast `danger` reste affiche jusqu'a ce qu'on le ferme, les autres disparaissent apres 5 s (`duration`). Au-dela de quatre toasts, les plus anciens se ferment. Avec plusieurs `PrToastProvider` sur la page, seul le premier affiche ces toasts.

### `PrRichTextEditor`

Editeur de texte riche (Vue 3 + [tiptap](https://tiptap.dev)), avec titres, listes, tableaux, images, video YouTube, blocs de code colores, sections repliables et encadres `Callout` (info/succes/avertissement/danger).

Il est expose par l'entree dediee `@oremis/prisme/editor`, pas par l'entree principale ni par `app.use(Prisme)` : il importe tiptap et lowlight, et les garder hors de l'entree principale permet aux apps qui n'utilisent pas l'editeur d'importer `@oremis/prisme` sans installer ces paquets. Ses styles, eux, restent dans `@oremis/prisme/styles.css`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { PrRichTextEditor } from '@oremis/prisme/editor'

const content = ref('<p>Contenu initial</p>')

async function uploadImage(file: File, onProgress?: (percent: number) => void) {
  const body = new FormData()
  body.append('file', file)

  const response = await fetch('/upload', { method: 'POST', body })
  // Adaptez selon votre backend : pas de progression reelle possible avec
  // `fetch`, un client HTTP capable de suivre l'upload (axios, XHR) permet
  // d'appeler `onProgress(percent)` pendant l'envoi.
  onProgress?.(100)

  const { url } = await response.json()
  return url
}
</script>

<template>
  <PrRichTextEditor v-model="content" label="Contenu" :upload-image="uploadImage" />
</template>
```

Ses dependances tiptap (`@tiptap/*`, `lowlight`, `tiptap-extension-resize-image`) sont des `peerDependencies` optionnelles : installez-les explicitement dans l'application consommatrice (memes versions que celles listees dans `package.json#peerDependencies` de Prisme) :

```bash
npm install @tiptap/vue-3@3.35.2 @tiptap/starter-kit@3.35.2 @tiptap/extension-link@3.35.2 # ... voir peerDependencies
```

Le node tiptap `Callout` utilise par l'editeur est aussi exporte separement, pour une app qui monterait son propre editeur tiptap sans passer par `PrRichTextEditor` :

```ts
import { Callout } from '@oremis/prisme/editor' // ou '@oremis/prisme/tiptap/callout'
```

Le rendu du contenu (tableaux, `Callout`, blocs de code, sections repliables) est stylise par `@oremis/prisme/styles/editor-content.css`, importable seul par une vue de lecture seule qui n'a pas besoin du reste de Prisme :

```ts
import '@oremis/prisme/styles/editor-content.css'
```

```html
<div class="pr-editor-content" v-html="content" />
```

Comme `PrCombobox`/`PrTagInput`, le contenu de l'editeur n'est pas un `<textarea>` natif : pour une soumission de formulaire native (`<form method="POST">` sans JS de soumission), passez un `name` — un `<input type="hidden">` synchronise avec `modelValue` est rendu automatiquement.

```vue
<PrRichTextEditor v-model="content" name="body" />
```

#### Variante blocs (`variant="blocks"`)

`variant="blocks"` donne un editeur facon Notion, pour les articles et les pages : des blocs, inseres par le menu « / », deplaces par leur poignee. `variant="toolbar"` (par defaut) ne change pas. La variante, comme `extensions`, est lue une seule fois, a la creation de l'editeur.

La barre de mise en forme reste sous les onglets, menee par le bouton « Inserer un bloc » qui ouvre le meme menu que « / » (blocs de l'app compris) : qui n'a jamais utilise Notion s'y retrouve. Ferme sans choix, le menu retire le « / » qu'il avait ajoute. `:formatting-toolbar="false"` ne garde qu'une petite barre (options du bloc, annuler, retablir) : la mise en forme passe alors par « / » et par la barre qui apparait sur le texte selectionne.

```vue
<PrRichTextEditor v-model="content" variant="blocks" label="Article" name="body" :upload-image="uploadImage" />
```

- **Menu « / »** : taper `/` au debut d'un bloc vide ou apres une espace ouvre la liste des blocs (Texte, Titre, Sous-titre, Liste a puces, Liste numerotee, Liste de taches, Citation, les quatre encadres, Image si `uploadImage` est fourni, Tableau, Video YouTube, Section repliable, Separateur), filtree par ce qui suit la barre, espaces compris (« /encadre att »), sans tenir compte des accents ni des majuscules. Fleches haut et bas, Entree ou Tab pour choisir, Echap pour fermer : le focus reste dans le texte (`aria-activedescendant`, motif « listbox » de l'APG). Le menu se ferme seul quand ce qui suit la barre n'est plus une recherche (« et/ou », une adresse web, deux mots sans resultat). Il garde 8 px des bords de l'ecran.
- **Deplacer un bloc** : une poignee a gauche du bloc survole (ou du bloc du curseur) se glisse pour le deplacer, et ouvre au clic un menu Monter, Descendre, Dupliquer, Supprimer (et « Texte alternatif et taille de l'image » sur une image). Le glisser n'est jamais le seul moyen (WCAG 2.5.7) : Alt + fleche haut ou bas deplace le bloc du curseur, et le bouton « Options du bloc » de la barre du haut ouvre le meme menu au clavier. Chaque deplacement est annonce (« Bloc monte », « Ce bloc est deja le premier »).
- **Barre de la selection** : sur du texte selectionne, Gras, Italique, Souligne, Barre, Lien, Surligner, Titre, Sous-titre. Alt + F10 (ou Tab) y va depuis le texte, fleches gauche et droite entre les boutons, Echap revient au texte.
- **Onglets « Ecrire », « Apercu », « Code HTML »** (motif « tabs » de l'APG) : l'apercu montre le HTML en lecture seule dans `.pr-editor-content` ; le code montre un bloc par ligne, et ses modifications sont chargees dans l'editeur (nettoyees par son schema : ce qu'il ne connait pas disparait) en revenant sur « Ecrire ». Un formulaire envoye depuis l'onglet du code envoie bien le code modifie dans le champ cache `name`.
- Texte indicatif par defaut : « Ecrivez, ou tapez / pour inserer un bloc » ; une ligne d'aide sous l'editeur rappelle les raccourcis (elle decrit aussi le champ, `aria-describedby`).

**Blocs d'une application** : `extensions` ajoute des extensions tiptap apres celles de l'editeur, `slashItems` ajoute des entrees au menu « / », apres celles de l'editeur, regroupees sous un intitule avec `group`.

```ts
import { Node } from '@tiptap/core'
import { PanelTop } from '@lucide/vue'
import type { PrRichTextEditorSlashItem } from '@oremis/prisme/editor'

const Banner = Node.create({
  name: 'banner',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'section[data-banner]' }],
  renderHTML: () => ['section', { 'data-banner': '' }, 0],
})

const slashItems: PrRichTextEditorSlashItem[] = [{
  title: 'Banniere', // ce que montre le menu, et ce que la recherche trouve d'abord
  hint: 'Un grand bandeau d\'accueil', // facultatif
  icon: PanelTop, // facultatif : un composant (icone Lucide) ou un texte court
  keywords: 'bandeau accueil', // facultatif : d'autres mots pour la recherche
  group: 'Mise en page', // facultatif : intitule du groupe
  command: editor => editor.chain().focus().setNode('banner').run(), // la barre et la recherche sont deja effacees
}]
```

```vue
<PrRichTextEditor v-model="content" variant="blocks" :extensions="[Banner]" :slash-items="slashItems" />
```

`@oremis/prisme/editor` exporte aussi les outils de la variante : `filterSlashItems`, `keepSlashMenuOpen`, `moveBlock`, `duplicateBlock`, `deleteBlock`, `topBlockPos`, `htmlToSource`, et les extensions `SlashCommand` et `BlockKeys`. Les textes (titres et mots-cles des blocs, menu, onglets) passent par `messages.richTextEditor` (`slashBlock`, `blockMenu`, `viewWrite`...). La variante utilise en plus deux paquets tiptap, eux aussi en `peerDependencies` optionnelles : `@tiptap/pm` et `@tiptap/extension-bubble-menu` (3.35.2).

#### Accessibilite de l'editeur et du contenu produit

- **Barre d'outils** : un seul arret de tabulation (motif "toolbar" de l'APG), fleches gauche/droite, Debut et Fin entre les boutons, Tab revient au dernier bouton utilise. Les boutons bascule (gras, italique, listes, encadres...) portent `aria-pressed`. Les boutons emoji et couleur ouvrent un menu (fleches, Debut/Fin, Entree choisit, Echap rend le focus au bouton), avec des noms d'emoji en francais (`messages.richTextEditor.emojiName`).
- **Images** : apres l'envoi, un panneau sous la barre d'outils demande le texte alternatif, ou la case "Image decorative" (`alt=""`). Aucune image n'est inseree sans `alt`. Le bouton "Texte alternatif et taille de l'image" (actif quand une image est selectionnee) modifie l'`alt`, la legende facultative (`<figure>` et `<figcaption>`, affichee sous l'image) et la largeur (petite 240 px, moyenne 480 px, pleine largeur) : c'est l'alternative au clavier des poignees de redimensionnement, qui restent a la souris. Sous l'editeur, des avertissements signalent a l'auteur ce qu'il doit corriger : une image sans `alt` (contenu plus ancien), un titre qui saute un niveau (un « Sous-titre » sans « Titre » au-dessus, le texte commencant au niveau 2 sous le `h1` de la page) et un tableau sans ligne d'en-tete. `contentIssues(doc)` les compte pour une app qui monte son propre editeur. `insertImageFromFile(file)` ouvre ce panneau ; `insertImageFromFile(file, alt)` insere directement avec cet `alt`.
- **Videos YouTube** : le titre de l'iframe est demande a l'insertion ("Video YouTube" par defaut).
- **Tableaux** : les cellules d'en-tete ont `scope="col"` (ligne d'en-tete) ou `scope="row"` (colonne d'en-tete). Le bouton "Legende et colonnes du tableau" (actif dans un tableau) ouvre un panneau : la legende (`<caption>`, RGAA 5.4), affichee au-dessus du tableau et lue en premier, et la largeur de la colonne courante (etroite 100 px, moyenne 200 px, large 320 px, automatique), l'alternative au clavier du glisser des bordures.
- **Listes a cocher** : chaque case a un `aria-label` (le texte de la tache), dans l'editeur et dans le HTML enregistre, et une cible de 24 px.
- **Encadres** : le HTML contient le sens de l'encadre en texte ("Attention :"), masque visuellement par la classe `pr-editor-sr-only` d'`editor-content.css`. Une page qui affiche ce HTML sans `editor-content.css` montre ce prefixe en clair.
- **Liens** : soulignes dans `.pr-editor-content`.
- **Couleur du texte** : une palette fermee de six couleurs (rouge, orange, vert, bleu, violet, gris) dans un menu (`menuitemradio`, la couleur en cours est cochee), au lieu d'un selecteur libre. Chacune est lisible (4,5:1) sur les fonds clairs, et `editor-content.css` l'affiche dans une teinte plus claire en theme sombre. tiptap l'enregistre en `rgb(...)` (`style="color: rgb(185, 28, 28)"`) : le nettoyeur HTML doit garder la propriete `color`. `PR_TEXT_COLORS` (`@oremis/prisme/editor`) donne la palette. La couleur ne doit pas porter seule une information (RGAA 3.1).

Les noeuds tiptap accessibles (`AccessibleImage`, `AccessibleYoutube`, `AccessibleTaskItem`, `AccessibleTable`, `ScopedTableHeader`) sont exportes par `@oremis/prisme/editor` (et `@oremis/prisme/tiptap/<nom>`), pour une app qui monte son propre editeur. Un nettoyeur HTML cote serveur (HTMLPurifier...) doit garder `alt`, `title` (iframe), `scope`, les elements `caption`, `figure` et `figcaption`, `aria-label` (cases), `class` et `data-callout-prefix`/`data-callout-content`, sinon ces informations sont perdues a l'affichage.

### Boutons d'action (`action`)

Pour les actions courantes, `action` regle l'icone, le libelle et le ton en une prop : un bouton discret (`ghost`), carre avec seulement l'icone, dont le libelle est le nom accessible et l'infobulle.

```blade
<pr-button action="view" size="sm" href="{{ route('users.show', $user) }}"></pr-button>
<pr-button action="edit" size="sm" href="{{ route('users.edit', $user) }}"></pr-button>
<pr-button action="delete" size="sm" @click="confirmDelete"></pr-button>
<pr-button action="add" variant="primary">Ajouter un benevole</pr-button>
```

Actions disponibles (`prButtonActions`) : `view`, `edit`, `delete`, `remove`, `reject`, `approve`, `add`, `duplicate`, `copy`, `download`, `upload`, `search`, `history`, `back`, `more`. `delete`, `remove` et `reject` sont rouges (`tone="danger"`). `label`, `icon`, `tone` et `variant` remplacent ceux de l'action ; un texte dans le bouton s'affiche apres l'icone. Sans `action`, `icon` ajoute une icone Lucide et `label` nomme un bouton qui n'a qu'une icone.

### En-tetes de page et de carte, fiches

```blade
<pr-page-header title="{{ $user->full_name }}" description="Benevole depuis {{ $since }}" back-href="{{ route('users.index') }}" back-label="Retour aux benevoles">
    <template #actions>
        <pr-button action="edit" variant="secondary" href="{{ route('users.edit', $user) }}">Modifier</pr-button>
    </template>
</pr-page-header>

<pr-card title="Sanctions en cours" description="Suspensions et avertissements actifs.">
    <template #actions><pr-button action="add" size="sm" variant="secondary">Ajouter</pr-button></template>
    ...
</pr-card>

<pr-description-list :items="@js([['label' => 'Type', 'value' => $type], ['label' => 'Fin prevue', 'value' => $endsAt]])">
    <pr-description-item label="Statut"><pr-badge variant="warning">En cours</pr-badge></pr-description-item>
</pr-description-list>
```

- `PrPageHeader` : lien retour, `h1`, description, actions a droite (dessous quand la place manque).
- `PrCard` : `title`, `description` (props ou slots) et slot `actions` ; `heading-level` (2 par defaut). Sans `padded`, l'en-tete garde sa marge et un trait le separe du contenu.
- `PrDescriptionList` : paires libelle / valeur d'une fiche, sur deux colonnes, une seule quand la liste est etroite (requete de conteneur). Une valeur vide affiche « Non renseigné » (`empty-text`).

### Un bouton a cote d'un champ (slot `append`)

`PrInput`, `PrSelect` et `PrCombobox` posent le contenu du slot `append` sur la ligne du controle : un bouton qui envoie le champ s'aligne sur la boite de saisie, meme quand une aide ou une erreur s'affiche dessous. Dans une rangee `flex items-end`, le bouton s'alignerait sur le bas du texte d'aide.

```html
<pr-input name="name" label="Nom de l'annexe" hint="Pour un seul document.">
    <template #append><pr-button type="submit">Ajouter</pr-button></template>
</pr-input>
```

Sans le slot, le champ est dispose comme avant. Un `PrCombobox` a valeur unique a la meme hauteur qu'un `PrInput` ou un `PrSelect` voisin.

### Plusieurs reponses a une question (`PrCheckboxGroup`)

`PrCheckboxGroup` pose des cases a cocher dans un `fieldset` dont la `legend` est la question (RGAA 11.5) : un lecteur d'ecran la lit avec chaque case. `v-model` recoit les valeurs cochees dans l'ordre des options. En Blade, `name="missions[]"` envoie les valeurs cochees en tableau a Laravel, et `default-value` donne celles cochees au depart.

```html
<pr-checkbox-group name="missions[]" label="Missions qui vous interessent" :options='@json($missions)' :default-value='@json(old('missions', []))' required></pr-checkbox-group>
```

### Recherche cote serveur (`PrCombobox`)

```blade
<pr-combobox label="Ville" name="city_id" search-url="{{ route('cities.search') }}"
    :options="@js($city ? [['value' => (string) $city->id, 'label' => $city->name]] : [])"
    default-value="{{ old('city_id', $city?->id) }}"></pr-combobox>
```

La route recoit `?q=...` (`search-param`) et renvoie un tableau de `{ label, value }` ou une collection de ressources Laravel (`{ data: [...] }`). La recherche part apres `debounce` ms sans frappe (250) et a partir de `min-chars` caracteres (2) ; la requete precedente est annulee. `options` ne sert plus qu'a donner le libelle des valeurs deja choisies. En Vue, `:search="(query, signal) => ..."` remplace `search-url`.

### Listes a reordonner (`PrSortableList`)

Une liste dont on change l'ordre a la souris, au doigt ou au clavier. Chaque element a une poignee (un bouton nomme « Deplacer ... ») : on la saisit avec Espace ou Entree, on deplace l'element avec les fleches haut et bas, on le depose avec Espace ou Entree, Echap annule. Chaque etape est lue par les lecteurs d'ecran. Les listes qui partagent un `group` s'echangent leurs elements : a la souris en glissant de l'une a l'autre, au clavier en depassant le bout d'une liste.

```vue
<PrSortableList v-for="module in modules" :key="module.id" v-model="module.lessons" group="lessons"
    :list-id="module.id" :aria-label="module.title" @change="save">
  <template #default="{ item }"><PrListItem :title="item.title" /></template>
</PrSortableList>
```

- `item-key` (`id` par defaut) identifie chaque element ; `item-label` le nomme pour les lecteurs d'ecran (`label`, `title` ou `name` par defaut).
- `change` part une fois l'element depose, depuis la liste ou il arrive : `{ item, from, to, oldIndex, newIndex }`, ou `from` et `to` sont les `list-id`. C'est le moment d'enregistrer l'ordre.
- Dans un formulaire Blade, sans `v-model` : `default-value` donne les elements, `name` envoie leurs cles dans l'ordre (`name[]`).
- Une liste vide montre ou deposer (`empty-text` ou slot `empty`). Pres du bord de la fenetre, ou d'un conteneur qui defile, la page defile pendant le glisser.
- Les listes sont verticales ; deux listes d'un meme groupe ne s'imbriquent pas l'une dans l'autre (des modules qui se reordonnent et contiennent des lecons : deux groupes differents).

### Tableaux sans cadre (`PrTable variant="borderless"`)

Pour les listes d'un tableau de bord, posees directement sur une carte ou sur la page : ni cadre ni bandeau d'en-tete, des en-tetes en gris, un trait leger entre les lignes (pas sous la derniere), la ligne survolee mise en avant. `variant="default"` garde le tableau encadre.

```vue
<PrTable variant="borderless">...</PrTable>
```

En Blade : `<table is="vue:pr-table" variant="borderless">`.

### Groupes d'entrees dans la sidebar (`PrSidebarSection`)

Pour ranger les entrees d'une sidebar sous des titres (« Chat », « Administration »...). Quand la sidebar est etroite (repliee sur ordinateur, ou menu ferme sur telephone), le titre laisse la place a un trait entre les groupes, sans trait au-dessus du premier. Les lecteurs d'ecran lisent toujours le titre : chaque section est un groupe nomme (`role="group"`).

```vue
<PrSidebar>
  <PrSidebarSection label="Chat">
    <PrSidebarItem :icon="MessagesSquare" label="Conversations" href="/conversations" />
  </PrSidebarSection>
  <PrSidebarSection label="Administration">
    <PrSidebarItem :icon="ScrollText" label="Journal des acces" href="/journal" />
  </PrSidebarSection>
</PrSidebar>
```

A preferer aux sous-items (`PrSidebarSubItem`) pour regrouper des pages qu'on ouvre souvent : une sidebar etroite cache les sous-items, alors que les entrees d'une section restent a un clic.

### Accessibilite (RGAA 4.1.2, WCAG 2.2 AA)

Prisme rend la plupart des criteres conformes par defaut. Ce qui reste a la charge de l'app, et les briques fournies pour le faire :

**Mise en page (`PrAppShell`, `PrNavbar`)**

- **Lien d'evitement** : `PrAppShell` commence par un lien « Aller au contenu », invisible jusqu'a la premiere tabulation, qui envoie le focus sur le `<main>` (`id="main-content"`). `main-id` change cet id, `skip-link-label` son texte, `hide-skip-link` le retire (page qui a deja le sien). Sans `PrAppShell`, ajoutez un lien `<a class="pr-skip-link" href="#...">` en tete de page : la classe suffit pour le style.
- **Pied de page** : le slot `footer` de `PrAppShell` est rendu en `<footer>` (repere `contentinfo`). C'est la place de la mention obligatoire « Accessibilite : non / partiellement / totalement conforme », lien vers la declaration d'accessibilite, avec les mentions legales et le plan du site.
- **Lien vers l'accueil** : `home-href` sur `PrNavbar` fait du logo et du titre un lien vers la page d'accueil. `logo-alt` donne l'alternative du logo (par defaut `brand-label`), laissee vide quand le titre a cote dit deja la meme chose.
- La navbar collante ne cache plus l'element qui a le focus : la page defile en tenant compte de sa hauteur (`scroll-padding-top`).

```vue
<PrAppShell>
  <template #navbar><PrNavbar title="Formation" home-href="/" /></template>
  <template #sidebar>...</template>
  ...
  <template #footer>
    <a href="/accessibilite">Accessibilite : partiellement conforme</a>
    · <a href="/plan-du-site">Plan du site</a>
    · <a href="/mentions-legales">Mentions legales</a>
  </template>
</PrAppShell>
```

**Ce que l'app doit fournir**

- La langue (`<html lang="fr">`) et un titre de page unique (`<title>`). La navigation sans rechargement de Prisme met a jour les deux.
- Un nom a chaque champ : `label`, ou `aria-label`. Un champ sans nom, un `PrDataTable` ou un `PrTable` sans `caption` (ni `aria-label`) le signalent dans la console.
- Le texte des badges (`PrBadge`) porte le statut, pas seulement sa couleur.
- `aria-busy="true"` sur le conteneur de squelettes de chargement que l'app affiche elle-meme (`PrDataTable` le fait seul).
- Une mention « * champ obligatoire » en tete d'un formulaire qui utilise l'asterisque.
- `PrHoverCard` seulement pour un contenu non essentiel et non interactif : il s'ouvre au survol et au focus, mais son contenu n'est pas atteignable au clavier. Sinon, `PrPopover`.
- Le contenu ecrit dans `PrRichTextEditor` (voir plus haut) : textes alternatifs, sous-titres des videos, titres dans l'ordre.

**Props ajoutees pour l'accessibilite**

- `PrDataTable` : `caption` (et `caption-hidden` pour ne la garder que pour les lecteurs d'ecran), `aria-label`, `row-header-key` (la colonne qui nomme chaque ligne devient un en-tete de ligne), `actions-label` (nom du bouton d'actions de chaque ligne, « Actions pour » et la premiere colonne par defaut). `filter-label` affiche un libelle visible au-dessus du champ de recherche (RGAA 11.2) ; sans lui, le champ n'est nomme que par son placeholder, qui disparait des qu'on tape. Le tableau annonce le chargement, le nombre de resultats d'un filtre et la page atteinte.
- `PrTable` : `caption-hidden`, `aria-label`.
- `PrTabs`, `PrStepper`, `PrScrollArea` : `aria-label`. `PrAccordion`, `PrPopover` : `heading-level`. `PrTypography` : `as` (le style d'un `h2` sur un `h3`, par exemple).
- `PrSortableList` : `move-buttons` (actif par defaut), des boutons « Monter » / « Descendre » pour deplacer un element d'un seul clic, sans glisser (WCAG 2.5.7).
- `PrFileUpload` : `hide-rejected`, pour masquer la liste des fichiers refuses quand l'app les affiche elle-meme.

**Mode contraste eleve (Windows)** : les etats portes par un fond (interrupteur, choix d'un groupe de boutons, onglet actif, page courante, jour choisi, barre de progression, entree active de la sidebar) prennent les couleurs systeme (`src/styles/forced-colors.css`).

**Tests** : chaque story passe axe (WCAG 2.0 a 2.2 A et AA, dont `target-size`, et les bonnes pratiques) en theme clair et en theme sombre (`npm run test`).

### Largeur des fenetres et des volets (`size`)

`PrDialog` et `PrSheet` prennent `size="sm" | "md" | "lg" | "xl"` (`md` par defaut, leur largeur d'avant). Une fenetre : 24, 34, 48 ou 64rem, par exemple `lg` pour un formulaire avec un exemple ou un tableau, `xl` pour agrandir une image. Un volet lateral : 20, 26, 36 ou 48rem, par exemple `lg` pour un formulaire avec un editeur de texte riche ; en haut ou en bas, `size` regle sa hauteur. Les deux restent dans l'ecran sur mobile.

### Empiler plusieurs composants Prisme verticalement

`PrDataTable` et les autres composants larges (formulaires avec beaucoup de champs) utilisent `flex flex-col` en interne, pas `display: grid`. Un wrapper consommateur en `display: grid` sans `grid-template-columns` explicite autour d'un tel composant produit un debordement (CSS Grid blowout) : la piste implicite se dimensionne sur le contenu le plus large, meme si le conteneur a `min-width: 0` (qui ne protege que sa propre boite, pas sa piste interne).

Pour empiler plusieurs composants Prisme verticalement (DataTable, formulaire, etc.), utilisez `flex flex-col` (ou `display: block`) plutot qu'une grille nue :

```html
<!-- A eviter : grille sans colonnes explicites -->
<div class="grid">
  <PrDataTable ... />
</div>

<!-- Recommande -->
<div class="flex flex-col">
  <PrDataTable ... />
</div>
```

## Sites publics

Prisme sert aussi aux sites publics d'OREMIS (pages d'accueil, sites de service comme SOS Harcelement, blog technique), pas seulement aux applications. Ces pages occupent toute la largeur, avec des marges laterales, et se construisent avec les blocs ci-dessous.

### Charte OREMIS (`data-pr-brand="charte"`)

Le theme de marque reprend la charte graphique 2026 de l'association (celle de PIO) : fond creme clair, Bleu `#2658A8` en couleur principale, titres en Marine `#093272`, surfaces douces en Ciel `#E4ECF8`. Les bordures restent gris-bleu : aucun contour beige ou jaune. En sombre : base neutre, Bleu clair `#8FB0E6`, titres creme doux. Il s'ajoute au theme clair ou sombre, choisi comme d'habitude par `data-pr-theme` :

```html
<html lang="fr" data-pr-brand="charte">
```

Avec `mountPrismeIsolated()`, posez l'attribut sur l'element hote. Les contrastes du theme sont verifies par les tests, comme ceux des themes de base.

Nouveaux tokens, dans tous les themes : `--pr-radius-xl` (1rem, grands blocs), `--pr-color-heading` (titres des pages publiques) et `--pr-color-accent` (decoration seulement, jamais du texte ni le seul contour d'un controle).

### En-tete et pied de page

```vue
<PrNavbar variant="floating" title="SOS Harcelement" home-href="/">
  <template #nav>
    <PrNavigationMenu :items="nav" variant="subtle" aria-label="Navigation principale" />
  </template>
  <template #user>
    <PrQuickExit />
    <PrThemeToggle />
  </template>
</PrNavbar>
```

- `PrNavbar variant="floating"` : barre claire et arrondie, avec une ombre, qui flotte au-dessus de la page. Le logo couleur s'affiche en clair, le blanc en sombre (`logo-src`, `logo-src-dark`). Le slot `nav` place la navigation juste apres la marque.
  - `width="wide"` ou `narrow` : la barre se centre sur la largeur d'un `PrContainer` du meme nom, le logo aligne sur le texte des sections.
  - **Mobile** : sous 780 px, la barre reste sur une ligne. Le slot `nav` et les actions (slot par defaut ou `actions`) passent dans un menu (`PrNavbarMenu`, bouton « Menu ») ; le slot `user` (theme, « Quitter vite ») reste dans la barre. Sous 400 px, le titre n'est plus lu que par les lecteurs d'ecran. `:mobile-menu="false"` garde l'ancien comportement (navigation sur sa propre ligne).
  - Fond a 90 % avec un flou, opaque si l'utilisateur demande moins de transparence (`prefers-reduced-transparency`). L'ombre se renforce une fois la page defilee.
- **Placer les zones (`layout`, les deux variantes)** : la liste, dans l'ordre, des zones de la barre. Par defaut `['brand', 'nav', 'spacer', 'actions', 'user']`. `spacer` prend la place libre et pousse ce qui suit au bout ; deux `spacer` centrent ce qui est entre eux. Tout autre nom est un slot de l'app (`<template #signaler>`), place comme les actions (et range dans le menu mobile de la barre flottante, dans l'ordre de `layout`). Une zone absente de la liste n'est pas affichee. L'ordre est aussi celui de la page : clavier et lecteurs d'ecran le suivent.

  ```vue
  <!-- Le bouton juste apres le menu, le theme seul au bout. -->
  <PrNavbar variant="floating" :layout="['brand', 'nav', 'actions', 'spacer', 'user']">
  ```
- `PrNavbarMenu` : le menu d'un telephone, utilisable seul. Un bouton ouvre un panneau lateral (`PrSheet`) ; les `PrNavigationMenu` qu'il contient passent en colonne ; suivre un lien le ferme. `v-model:open` facultatif.
- `PrNavigationMenu variant="subtle"` : liens texte ; le lien actif est en couleur principale et souligne, pas seulement colore. `orientation="vertical"` : un lien par ligne, toute la largeur, cibles de 44 px.
- `PrFooter` : marque, texte, reseaux sociaux, une a quatre colonnes de liens (chacune une `nav` nommee par son titre), puis une ligne avec le copyright de l'association et les liens legaux (`legal-links`). `accessibility` y ajoute en premier la mention obligatoire de l'etat de conformite, « Accessibilite : partiellement conforme » (`status` : `none`, `partial` ou `full`), liee a la declaration d'accessibilite (`href` ou `to`). `width="wide"` ou `narrow` centre le contenu sur les sections (le fond reste pleine largeur) ; `flush` enleve la marge du haut, quand il suit une section pleine largeur. Les icones des reseaux (`PrIconDiscord`, `PrIconInstagram`, `PrIconFacebook`, `PrIconLinkedin`, `PrIconYoutube`, `PrIconX`, `PrIconTiktok`) s'utilisent comme les icones Lucide.

### Mise en page

- `PrContainer` : pleine largeur avec des marges laterales (`width="full"` par defaut, `wide` ou `narrow` pour centrer).
- `PrStack` et `PrGrid` : piles et grilles sans CSS d'application. `PrGrid` cree autant de colonnes que la largeur le permet (`min="18rem"`), une seule sur telephone.
- `PrHero` : titre de page (`h1`), sous-titre et actions, avec un motif decoratif a droite (`:pattern="false"` pour l'enlever). Avec `background` (une image), il occupe toute la largeur sous un voile sombre, en theme sombre, avec `parallax`, `under-navbar` (l'image passe derriere la barre flottante) et `align="center"`. A mettre hors de tout `PrContainer`.
- `PrSection` : une section pleine largeur, son contenu dans un `PrContainer` (`width`, `wide` par defaut). `tone="subtle"` ou `primary` pour un fond doux ; `background` pour une image sous un voile sombre (`overlay`, 70 % par defaut) : le contenu passe en theme sombre, cartes comprises, et garde la marque de la page. `parallax` (image fixe au defilement, coupee sur ecran tactile et avec moins d'animations), `spacing` (`none`, `md`, `lg`), `under-navbar`.
- **Telephone** : tous les composants tiennent dans 320 px sans faire defiler la page de cote (WCAG 1.4.10). Les tableaux defilent dans leur propre cadre ; `PrTabs` vertical passe la liste des onglets au-dessus du panneau sous 780 px ; les fenetres (infobulles, menus, listes) gardent 8 px du bord de l'ecran.
- `PrSplit` : un texte et son illustration cote a cote (slot `media`), `ratio` `7/5`, `1/1` ou `5/7`. `reverse` met l'illustration a gauche sans changer l'ordre de lecture ; une seule colonne sous 900 px, le texte en premier.
- `PrImage` : une image jamais plus large que sa colonne (`max-width` en plus), `alt` obligatoire (`""` si decorative), `width`/`height` pour garder la place pendant le chargement, `loading="lazy"` par defaut.
- `PrReveal` : le contenu apparait quand il arrive a l'ecran (`effect` `fade-up`, `fade-left`, `fade-right` ou `fade`, `duration`, `delay` pour decaler des cartes, `repeat`). Rien ne bouge avec moins d'animations, et sans JavaScript le contenu est simplement la. Les glissements lateraux ne font jamais defiler la page de cote.
- `PrBand` : bandeau mis en avant, arrondi (`tone="primary"`, `subtle` ou `surface`), avec une colonne `aside` facultative.
- `PrPanel` : panneau blanc arrondi, avec une colonne laterale facultative (slot `aside`) sur fond gris.
- `PrFeature` : icone dans un rond, titre et texte (« Anonyme », « Gratuit »...).
- `PrLinkList` : liste d'articles ou de mises a jour, avec etiquettes, titre lien, resume et date.

Variantes ajoutees aux composants existants : `PrTabs variant="pills"` (groupe de boutons, l'onglet actif rempli), `PrBadge shape="tag"` (etiquette compacte sans bordure), `PrButton variant="link"` et `icon-position="end"` (« Lire l'article → »), `PrButton variant="cta"` (l'appel a l'action d'une page : pilule en degrade, en capitales) avec `pulse` (un halo qui pulse, une fois seulement avec moins d'animations ; un seul par page), `PrInput :icon="Search"` (icone dans le champ).

### Liens et Vue Router

`PrLink` est le lien sur lequel reposent les autres composants : un `<a>` avec `href`, ou le `RouterLink` de l'application avec `to` (navigation sans rechargement). Aucun reglage : Prisme utilise le `RouterLink` que `app.use(router)` declare ; sans routeur, un `to` texte devient un `href`. `current-detection` marque la page courante (`aria-current="page"`, `data-current`), par le routeur ou par l'adresse (`/adherer` et `/adherer/` sont la meme page, `/` n'est jamais courant sur une autre). `to` existe aussi sur `PrButton`, les liens de `PrNavigationMenu` et de `PrFooter`, et `home-to` sur `PrNavbar` et `PrFooter`.

### Services tiers

`PrEmbed` affiche un service tiers (formulaire de paiement, video, carte) dans un cadre arrondi, `title` obligatoire, `height` ou `aspect-ratio="16/9"`. Avec `consent`, rien n'est charge depuis le service avant le clic sur « Afficher le contenu de HelloAsso » (`provider`) : ni cookie ni adresse IP ne lui parviennent (RGPD). `external-link` ajoute un lien vers le contenu sur le site du service.

### Modele de site public

Storybook, **Modeles / Site public** : des pages completes construites uniquement avec ces composants (accueil sur image avec appel a l'action, sections texte et illustration qui apparaissent, cartes sur image en parallaxe, page de formulaire tiers), en clair et en sombre, de 320 px a l'ecran large. Le point de depart d'un nouveau site public.

### Securite des personnes aidees

- `PrQuickExit` : bouton « Quitter vite ». Il remplace la page par une page neutre (`href`, une recherche meteo par defaut) sans possibilite de revenir avec Precedent ; deux appuis sur Echap en moins d'une seconde font la meme chose (`:shortcut="false"` pour le desactiver). A mettre sur toute page lue par une victime.
- `PrEmergencyContacts` : numeros d'urgence cliquables (15, 112, 3114, 119, 3018, 114 par SMS). La liste vient des messages (`emergencyContacts.contacts`) : une seule a tenir a jour.

### Chat

Les briques du widget OREMIS Chat : `PrChatThread` (fil des messages, annonce poliment les nouveaux et descend tout seul sauf si on est remonte lire), `PrChatMessage` (`author="self"`, `other` ou `system`), `PrTypingIndicator`, `PrChatComposer` (`@send`, `multiline` : Entree envoie, Maj+Entree va a la ligne), `PrChatWindow` (le cadre : avatar, nom, disponibilite, actions, puis le fil et la saisie) et `PrFab` (bouton rond flottant qui ouvre la fenetre). `PrStatusDot` affiche une disponibilite (« Des benevoles vous repondent ») et `PrVisuallyHidden` un texte reserve aux lecteurs d'ecran.

## Laravel Blade

Dans une application Laravel avec Vite, Prisme peut etre monte dans une vue Blade via une petite application Vue.

1. Installez le package dans l'application Laravel.

```bash
npm install @oremis/prisme
```

2. Importez les styles et montez Vue dans `resources/js/app.ts`.

```ts
import { createApp } from 'vue'
import { PrButton } from '@oremis/prisme'
import '@oremis/prisme/styles.css'

const element = document.getElementById('prisme-app')

if (element) {
  createApp({
    components: { PrButton },
    template: '<PrButton>{{ label }}</PrButton>',
    data: () => ({
      label: element.dataset.label ?? 'Continuer',
    }),
  }).mount(element)
}
```

3. Ajoutez le point de montage dans une vue Blade.

```blade
@vite('resources/js/app.ts')

<div id="prisme-app" data-label="Enregistrer"></div>
```

Pour plusieurs composants ou des ecrans plus complets, creez un composant Vue dedie puis montez-le depuis `app.ts`.

### Enregistrement global avec `app.use(Prisme)`

Vous pouvez aussi ecrire les composants Prisme directement dans le Blade, tant qu'ils sont dans le noeud monte par Vue. Dans ce cas, installez le plugin Prisme avec `app.use(Prisme)` : il enregistre globalement tous les composants publics de la bibliotheque, utilisables ensuite en HTML/Blade sous leur forme kebab-case.

```ts
import { createApp } from 'vue'
import Prisme from '@oremis/prisme'
import '@oremis/prisme/styles.css'

const app = createApp({})

app.use(Prisme)

app.mount('#prisme-app')
```

```blade
@vite('resources/js/app.ts')

<div id="prisme-app">
    <pr-button>Enregistrer</pr-button>
    <pr-badge>Actif</pr-badge>
    <pr-input placeholder="Nom"></pr-input>
    <pr-data-table></pr-data-table>
</div>
```

`app.use(Prisme)` n'enregistre pas `PrRichTextEditor` (voir plus haut). Pour utiliser `<pr-rich-text-editor>` en Blade, ajoutez le plugin `PrismeEditor` de l'entree dediee (tiptap doit alors etre installe) :

```ts
import Prisme from '@oremis/prisme'
import { PrismeEditor } from '@oremis/prisme/editor'

app.use(Prisme).use(PrismeEditor)
```

### Chargement a la demande avec `registerPrisme` (recommande pour Blade)

`app.use(Prisme)` met toute la bibliotheque dans le bundle de chaque page. `registerPrisme` (entree `@oremis/prisme/blade`) enregistre les composants presents sur toutes les pages tels quels, et tous les autres a la demande : chaque composant devient un petit fichier charge seulement quand une page l'utilise. Plus besoin de script qui genere la liste des composants dans l'application.

```ts
import { createApp } from 'vue'
import { PrButton, PrNavbar, PrSidebar } from '@oremis/prisme'
import { prSkeletonFor, registerPrisme } from '@oremis/prisme/blade'
import '@oremis/prisme/styles.css'

const app = createApp({})

registerPrisme(app, {
  // Sur toutes les pages : affiches des le premier rendu, sans apparaitre apres coup.
  eager: { PrButton, PrNavbar, PrSidebar },
  // Optionnel : un squelette pendant le chargement d'un composant (au-dela de `delay`, 150 ms par defaut).
  // prSkeletonFor dessine les champs, interrupteurs et declencheurs de dialogue (voir « Squelettes de chargement »).
  loading: prSkeletonFor,
})

app.mount('#app')
```

Montez Vue sur un noeud qui porte `v-cloak` et cachez-le avec `[v-cloak] { display: none }` pour eviter de voir les balises brutes avant le montage (pour les visiteurs sans JavaScript et les robots, voir « HTML lisible sans JavaScript » plus bas). Tout texte saisi par quelqu'un doit etre place dans un element `v-pre` : Vue compile toute la page, et `{{ ... }}` dans une note serait sinon evalue. En filet de securite pour un texte oublie hors de `v-pre`, `registerPrisme(app, { delimiters: ['[[%', '%]]'] })` change les delimiteurs de Vue : un `{{ ... }}` saisi reste du texte, et les interpolations Vue de vos vues s'ecrivent `[[% x %]]` au lieu de `@{{ x }}`.

#### Squelettes de chargement

Pendant que Vue demarre, la page cachee par `v-cloak` peut etre remplacee par sa silhouette grise : barre de navigation, menu et contenu. Ses styles doivent s'afficher avant tout le reste, donc dans le `<head>`, en ligne. `getPrSkeletonStyles()` les fournit avec les couleurs des tokens Prisme, en clair et en sombre ; comme le script de theme, ecrivez-les dans une vue Blade a l'installation :

```js
// scripts/generate-prisme.mjs, lance par "postinstall"
import { writeFileSync } from 'node:fs'
import { getPrSkeletonStyles } from '@oremis/prisme'

writeFileSync('resources/views/partials/prisme-skeleton-styles.blade.php', `<style>${getPrSkeletonStyles()}</style>\n`)
```

```blade
<head>
    <style>[v-cloak] { display: none; }</style>
    @include('partials.prisme-skeleton-styles')
    ...
</head>
<body>
    <div id="app" v-cloak>...</div>
    <div class="pr-sk-page">
        <p class="pr-sk-sr-only" role="status">Chargement de la page...</p>
        <div class="pr-sk-page__navbar" aria-hidden="true"></div>
        <div class="pr-sk-page__sidebar" aria-hidden="true">...</div>
        <div class="pr-sk-page__content" aria-hidden="true">
            <span class="pr-sk pr-sk--title"></span>
            <div class="pr-sk-page__card"><span class="pr-sk pr-sk--text"></span></div>
        </div>
    </div>
</body>
```

Formes disponibles : `pr-sk--text`, `title`, `label`, `field`, `textarea`, `button`, `switch`, `icon`, `block`, `circle`, alignees par `pr-sk-stack` (en colonne) et `pr-sk-row` (en ligne). `.pr-sk-page` ne s'affiche que juste apres un `#app[v-cloak]`, et disparait au montage de Vue. Sans sidebar, `pr-sk-page__content--centered` centre le contenu. L'animation s'arrete pour les personnes qui reduisent les animations. `prSkeletonFor` reprend les memes classes pour les composants charges a la demande.

#### HTML lisible sans JavaScript (`pr-crawlable`)

Vue compile la page dans le navigateur : ce qu'un composant dessine a partir de ses props n'existe pas dans le HTML envoye par le serveur. Le titre `h1` de `<pr-hero title="...">`, le lien d'un `<pr-button href="...">`, le menu d'un `PrNavigationMenu`, les liens d'un `PrFooter` et les cartes d'un `PrCarousel` (`:items='@json(...)'`) n'y sont pas. Les robots qui n'executent pas JavaScript (ceux des assistants IA : GPTBot, ClaudeBot, PerplexityBot ; les extracteurs de liens) ne trouvent alors ni titre ni lien, et un visiteur sans JavaScript ne les voit pas non plus.

`<pr-crawlable>` porte la copie HTML de ce contenu, ecrite par le serveur a cote du composant. Elle est dans le HTML recu ; une fois Vue monte, `PrCrawlable` ne rend rien : la page du navigateur n'a qu'un `h1`, chaque lien une seule fois. `registerPrisme` l'enregistre toujours tel quel (jamais charge a la demande, jamais de squelette) ; avec `app.use(Prisme)`, il est enregistre comme les autres.

Trois regles :

- **`v-pre` sur tout le contenu** : Vue ne rend jamais la copie, mais la compile avec la page. Un `{{ ... }}` dans un titre saisi serait du code Vue, et s'il n'est pas du JavaScript valide (`{{ a b }}`), la compilation echoue et toute la page reste vide. Le plus simple : un seul element `v-pre` qui contient toute la copie. Jamais `v-pre` sur une balise `pr-*` : elle ne serait plus un composant.
- **Jamais dans un `<template>`** (`<template #actions>`, `#nav`...) : le contenu d'un `<template>` n'est ni affiche sans JavaScript ni lu par la plupart des robots. La copie se place avant ou apres le composant, hors de ses slots.
- **La meme structure que le composant** : le meme niveau de titre (`heading-level`), les memes adresses, les memes textes.

Sans JavaScript, la page doit aussi s'afficher : `v-cloak` la cache jusqu'au montage de Vue, qui n'arrive jamais. Un style dans `<noscript>` la montre ; le squelette de `getPrSkeletonStyles()` s'efface alors de lui-meme (`@media (scripting: none)`). Avec JavaScript, la copie reste cachee par `v-cloak` puis disparait au montage : rien ne s'affiche en double et rien ne bouge.

```blade
<head>
    <style>[v-cloak] { display: none; }</style>
    <noscript><style>[v-cloak] { display: block; }</style></noscript>
    @include('partials.prisme-skeleton-styles')
</head>
```

Sans JavaScript, les balises `pr-*` restent des elements inconnus qui montrent leur texte brut : le libelle d'un `pr-button` apparait aussi a cote du lien de sa copie. C'est le prix d'une page lisible sans JavaScript.

La navigation sans rechargement (`navigation: 'swap'`) compile chaque nouvelle page de la meme facon : sa copie ne s'affiche pas non plus. Sans `<main>` ni `PrShellGrid`, le contenu de la page est le premier element de `#app` qui n'est pas un `<pr-crawlable>`.

Le balisage de chaque composant, `$hero`, `$menu`, `$footer`, `$cards` et `$testimonials` etant les tableaux que la page passe deja a Prisme :

```blade
{{-- PrHero : le titre au niveau de heading-level, le texte, les liens des boutons du slot actions --}}
<pr-crawlable>
    <div v-pre>
        <h1>{{ $hero['title'] }}</h1>
        <p>{{ $hero['description'] }}</p>
        <a href="{{ $hero['href'] }}">{{ $hero['button'] }}</a>
    </div>
</pr-crawlable>
<pr-hero title="{{ $hero['title'] }}" description="{{ $hero['description'] }}" :heading-level="1">
    <template #actions>
        <pr-button href="{{ $hero['href'] }}"><span v-pre>{{ $hero['button'] }}</span></pr-button>
    </template>
</pr-hero>

{{-- PrButton ou PrLink avec href, hors d'un slot : un simple <a> --}}
<pr-button href="{{ $url }}"><span v-pre>{{ $label }}</span></pr-button>
<pr-crawlable><a href="{{ $url }}" v-pre>{{ $label }}</a></pr-crawlable>

{{-- PrNavbar et PrNavigationMenu : une nav, une liste de liens, un groupe (children) en liste imbriquee --}}
<pr-crawlable>
    <header v-pre>
        <a href="{{ url('/') }}">{{ config('app.name') }}</a>
        <nav aria-label="Navigation principale">
            <ul>
                @foreach ($menu as $item)
                    <li>
                        @if (! empty($item['children']))
                            {{ $item['label'] }}
                            <ul>
                                @foreach ($item['children'] as $child)
                                    <li><a href="{{ $child['href'] }}">{{ $child['label'] }}</a></li>
                                @endforeach
                            </ul>
                        @else
                            <a href="{{ $item['href'] }}">{{ $item['label'] }}</a>
                        @endif
                    </li>
                @endforeach
            </ul>
        </nav>
    </header>
</pr-crawlable>
<pr-navbar variant="floating" title="{{ config('app.name') }}" home-href="{{ url('/') }}">
    <template #nav>
        <pr-navigation-menu :items='@json($menu)' variant="subtle" aria-label="Navigation principale"></pr-navigation-menu>
    </template>
</pr-navbar>

{{-- PrFooter : le texte, une nav par colonne, les reseaux, les liens legaux, le copyright --}}
<pr-crawlable>
    <footer v-pre>
        <p>{{ $footer['description'] }}</p>
        @foreach ($footer['columns'] as $column)
            <nav aria-label="{{ $column['title'] }}">
                <p>{{ $column['title'] }}</p>
                <ul>
                    @foreach ($column['links'] as $link)
                        <li><a href="{{ $link['href'] }}">{{ $link['label'] }}</a></li>
                    @endforeach
                </ul>
            </nav>
        @endforeach
        <ul aria-label="Réseaux sociaux">
            @foreach ($footer['socials'] as $social)
                <li><a href="{{ $social['href'] }}" rel="me">{{ $social['label'] }}</a></li>
            @endforeach
        </ul>
        <nav aria-label="Informations légales">
            <ul>
                @foreach ($footer['legalLinks'] as $link)
                    <li><a href="{{ $link['href'] }}">{{ $link['label'] }}</a></li>
                @endforeach
            </ul>
        </nav>
        <p>© {{ date('Y') }} Association OREMIS</p>
    </footer>
</pr-crawlable>
<pr-footer description="{{ $footer['description'] }}" :columns='@json($footer['columns'])' :legal-links='@json($footer['legalLinks'])'></pr-footer>

{{-- PrCarousel variant="cards" : une liste de cartes, le titre lien au niveau de heading-level (3 par defaut) --}}
<pr-crawlable>
    <ul v-pre>
        @foreach ($cards as $card)
            <li>
                <h3><a href="{{ $card['href'] }}">{{ $card['title'] }}</a></h3>
                @if (! empty($card['date']))
                    <time datetime="{{ $card['datetime'] ?? '' }}">{{ $card['date'] }}</time>
                @endif
                @if (! empty($card['description']))
                    <p>{{ $card['description'] }}</p>
                @endif
            </li>
        @endforeach
    </ul>
</pr-crawlable>
<pr-carousel variant="cards" :items='@json($cards)' aria-label="Actualités"></pr-carousel>

{{-- PrCarousel variant="testimonials" : une citation par figure --}}
<pr-crawlable>
    <div v-pre>
        @foreach ($testimonials as $testimonial)
            <figure>
                <blockquote><p>{{ $testimonial['quote'] }}</p></blockquote>
                <figcaption>{{ implode(', ', array_filter([$testimonial['title'], $testimonial['role'] ?? null])) }}</figcaption>
            </figure>
        @endforeach
    </div>
</pr-crawlable>
<pr-carousel variant="testimonials" :items='@json($testimonials)' aria-label="Témoignages"></pr-carousel>
```

Ce que Blade ecrit lui-meme en HTML (un titre de section `<h2 v-pre>`, un paragraphe) est deja lisible : seule la copie de ce que Prisme dessine a partir de ses props a besoin de `pr-crawlable`. Un lien qui ne marche qu'avec JavaScript (« Gerer les cookies », `href="#..."`) n'a rien a faire dans la copie.

#### Navigation plus rapide entre les pages

En Blade, chaque clic recharge toute la page et Vue la recompile avant de l'afficher. Une fois monte, `registerPrisme` prepare donc la page suivante, sans rien a ajouter dans l'application :

- **`prefetch`** (`'prerender'` par defaut) : quand le pointeur reste sur un lien, le navigateur charge deja la page, et avec `'prerender'` monte meme Vue en arriere-plan : au clic, elle s'affiche tout de suite. `'prefetch'` telecharge seulement le HTML, `false` desactive. Chrome et Edge uniquement (Speculation Rules), les autres navigateurs l'ignorent. Avec la navigation sans rechargement (par defaut, voir plus bas), le survol precharge la page dans tous les navigateurs, sans Speculation Rules.
- **`preload`** (`'idle'` par defaut) : quand la page n'a plus rien a faire, les composants charges a la demande sont telecharges un par un, pour que les pages suivantes les trouvent en cache, sans squelette. Desactive avec Save-Data.
- **`transitions`** (`true` par defaut) : la navbar et la sidebar restent immobiles, seul le contenu fait un fondu (View Transitions entre documents). Uniquement quand la nouvelle page est deja montee, et jamais avec « reduire les animations ».
- **`measure`** (`true` par defaut) : la mesure `prisme:mount` (du debut de la navigation au montage de Vue) apparait dans l'onglet Performance des devtools et en `console.debug` (niveau « Verbose »).

Ne sont jamais precharges : les liens vers un autre site, ceux qui ont `download` ou une `target`, ceux dont l'adresse contient `logout`, et ceux qui portent `data-no-prefetch`. Le prechargement envoie une vraie requete GET : un lien qui modifie quelque chose en GET (a eviter) doit porter `data-no-prefetch`.

#### Navigation sans rechargement (`navigation: 'swap'`, par defaut)

Par defaut, un clic sur un lien ou l'envoi d'un formulaire ne recharge plus la page, dans tous les navigateurs. Prisme recupere la page suivante (le serveur renvoie toujours sa page Blade complete) et remplace seulement le contenu de `#app` : la navbar et la sidebar restent en place avec leur etat (sidebar repliee, defilement), leurs props sont mises a jour (element actif, badges), et le contenu (`.pr-shell-grid__content`, sinon tout `#app`) est reconstruit. Le titre, l'adresse, le token CSRF, les boutons Precedent/Suivant et le defilement suivent ; le focus passe au contenu et les lecteurs d'ecran entendent le titre de la nouvelle page. Le survol d'un lien precharge la page (sans Speculation Rules, inutiles ici), et sur un ecran tactile, le simple contact du doigt sur le lien, juste avant le clic.

Sur un site public, le `<head>` suit aussi : la description, l'adresse canonique, la regle `robots`, les cartes de partage (`og:*`, `twitter:*`, `article:*`) et les donnees structurees (`<script type="application/ld+json">`) de la nouvelle page remplacent celles de l'ancienne. Ces blocs de donnees, differents sur chaque page, et le contenu des `<noscript>` n'empechent pas la navigation sans rechargement.

Rien a changer dans les controleurs ni dans les vues. La page se recharge normalement :

- si la page suivante apporte un script ou une feuille de style que la page actuelle n'a pas (`@push('scripts')`, carte, editeur...) ;
- si la reponse n'est pas du HTML (un export), vient d'un autre site (session expiree renvoyee au SSO) ou n'arrive pas ;
- pour les liens `download`, `target`, `logout`, ou marques `data-prisme-reload` (sur le lien ou un parent).

Les formulaires sont envoyes de la meme facon, sans rechargement : Prisme envoie les memes champs que le navigateur (bouton clique, token CSRF, fichiers, `@method('DELETE')` compris) et affiche la page vers laquelle le serveur redirige. Apres un succes, la page suivante avec son message flash ; apres une validation ratee, la meme page avec les erreurs et les anciennes valeurs, sans nouvelle entree dans l'historique, le defilement garde et le focus sur le premier champ en erreur (`aria-invalid`). Un formulaire `GET` (recherche, filtres) se comporte comme un lien vers son adresse. Un double clic n'envoie le formulaire qu'une fois. Pendant l'envoi, le formulaire porte `aria-busy` et le bouton clique `aria-disabled` et `data-prisme-submitting` : au-dela de 150 ms, un `PrButton` affiche le meme indicateur qu'avec `loading` (un autre bouton, seulement le curseur d'attente).

Un formulaire n'est jamais envoye deux fois. Quand sa reponse ne peut pas remplacer le contenu :

- un fichier (un export) est telecharge, la page reste en place ;
- une redirection vers un autre site (SSO) ou vers une page d'une autre mise en page est suivie normalement ;
- une page d'erreur renvoyee par le formulaire lui-meme (session expiree 419, erreur 500) est affichee telle quelle.

Seule exception : si la reponse n'arrive pas (connexion coupee, ou redirection vers un autre site que le navigateur refuse de lire), le navigateur renvoie lui-meme le formulaire. Un formulaire qui redirige vers un autre site (connexion OAuth, paiement) doit donc porter `data-prisme-reload`, sinon son action s'execute deux fois.

Le navigateur garde l'envoi des formulaires deja geres par l'app (`@submit.prevent`, un `onsubmit="return confirm(...)"` refuse), de ceux qui ont une `target`, qui vont vers un autre site ou vers une adresse contenant `logout`, et de ceux marques `data-prisme-reload` (sur le formulaire, un parent ou le bouton).

Un script de l'app qui agit sur la page a son chargement (`DOMContentLoaded`, `querySelector` apres le montage) ne se relance pas quand la page change : chargez-le avec `@push('scripts')` (la page se recharge alors normalement) ou marquez ses liens `data-prisme-reload`.

`navigation: false` coupe la navigation sans rechargement pour une app. Pour comparer ou ecarter une cause dans son propre navigateur, dans la console : `localStorage.setItem('prisme:navigation', 'off')` puis recharger (`localStorage.removeItem('prisme:navigation')` pour revenir).

#### Pagination d'une liste Laravel

Avec `page-param`, `PrPagination` affiche de vrais liens au lieu de boutons : la navigation sans rechargement les suit, la page ne se recharge pas. Chaque lien reprend l'adresse actuelle en changeant seulement ce parametre, donc les filtres et la page d'une autre liste sont gardes. `fragment` ajoute une ancre aux liens : la page suivante s'ouvre sur la liste, pas en haut de la page.

Pour l'utiliser partout a la place de la pagination de Laravel (en anglais, et avec un theme sombre qui suit le systeme plutot que Prisme), une vue suffit :

```blade
{{-- resources/views/pagination/prisme.blade.php --}}
@if ($paginator->hasPages())
    <pr-pagination
        :page="{{ $paginator->currentPage() }}"
        :page-count="{{ $paginator->lastPage() }}"
        page-param="{{ $paginator->getPageName() }}"
        aria-label="{{ $label ?? 'Pagination' }}"
        @if ($paginator->fragment()) fragment="{{ $paginator->fragment() }}" @endif
    ></pr-pagination>
@endif
```

```php
// AppServiceProvider::boot()
Paginator::defaultView('pagination.prisme');
```

`{{ $users->fragment('users')->links() }}` ramene alors sur l'element `id="users"`. Plusieurs paginations sur une meme page ont chacune besoin de leur nom : `$users->links(data: ['label' => 'Pages des bénévoles'])`.

### `app.use(Prisme)` ou imports nommes ?

- `app.use(Prisme)` enregistre en une seule fois tous les composants Prisme comme composants globaux de l'application. C'est le plus adapte quand les composants sont utilises directement dans du HTML/Blade (pas de `<script setup>` pour les declarer), au prix d'inclure l'integralite de la bibliotheque dans le bundle.
- `import { PrButton } from '@oremis/prisme'` importe uniquement les composants reellement utilises et beneficie du tree-shaking. C'est le choix recommande dans des composants Vue (SFC) ou seule une partie de Prisme est necessaire.

Les deux approches sont interchangeables et peuvent cohabiter dans la meme application.

### Eviter le flash de theme (FOUC) en Blade

Dans une SPA, `usePrTheme()` applique le theme des le montage de Vue. En Blade, le HTML est deja affiche par le navigateur avant que le bundle Vue ne s'execute : sans intervention, la page s'affiche brievement dans le theme par defaut avant de basculer vers le theme reellement choisi (sombre par ex.).

Pour l'eviter, il faut qu'un `<script>` **synchrone, non-module**, s'execute dans le `<head>` du layout Blade avant le premier paint — donc avant meme `@vite(...)`, dont les scripts sont charges en `type="module"` (differe par le navigateur). `getPrThemeInitScript()` fournit justement ce script : une chaine de JS vanilla, sans dependance, qui lit la preference stockee et pose `data-pr-theme`/`color-scheme` sur `<html>` immediatement.

Le plus simple est de l'ecrire une fois dans un fichier statique servi tel quel (pas de build Vite dessus), a partir d'un petit script Node execute a la racine du projet :

```js
// scripts/write-theme-init-script.mjs
import { writeFileSync } from 'node:fs'
import { getPrThemeInitScript } from '@oremis/prisme'

writeFileSync('public/prisme-theme-init.js', getPrThemeInitScript())
```

```blade
<head>
    <script src="{{ asset('prisme-theme-init.js') }}"></script>
    @vite(['resources/css/app.css', 'resources/js/app.ts'])
</head>
```

Sans cette etape, `getPrThemeInitScript()` — bien que fournie a cet effet — n'a aucun effet : le flash de theme qu'elle est censee eviter se produira quand meme, puisque `usePrTheme()`/`setPrTheme()` ne s'executent qu'apres l'hydratation du bundle Vue, donc apres le premier paint.

### Isoler Prisme dans une page qui utilise un autre framework CSS (Bootstrap, etc.)

`@oremis/prisme/styles.css` inclut un reset Tailwind non prefixe (`.flex`, `.p-4`, `.hidden`, `.grid`, etc. sans espace de nom). Importe normalement (import global ou `@vite(...)`) dans une page Blade qui charge deja un autre framework CSS non-Tailwind (Bootstrap par exemple), ce reset s'applique a toute la page, pas seulement au composant monte : il peut silencieusement casser l'apparence ou le comportement d'elements totalement sans rapport ailleurs sur la meme page. Incident reel : la sidebar d'une app consommatrice s'est retrouvee bloquee en position repliee des qu'un composant Prisme etait monte sur la meme page.

Deux solutions, selon le besoin.

**1. `@oremis/prisme/styles-scoped.css` (le plus simple).** La meme feuille, mais qui ne touche jamais la page hote : aucune regle sur `html`, `body` ou les elements nus, et chaque classe utilitaire ne s'applique qu'aux elements Prisme et a leur contenu (`.collapse`, `.container`, `.table`... de Bootstrap restent intacts). Les composants s'ecrivent ensuite normalement dans la page, sans shadow DOM.

```ts
import '@oremis/prisme/styles-scoped.css' // au lieu de styles.css
```

Limite : les styles de la page hote (par exemple le `label` ou le `button` de Bootstrap) peuvent encore atteindre l'interieur des composants. Pour un composant complexe (editeur de texte riche), preferez la solution 2.

**2. Shadow DOM.** Montez le composant dans un shadow DOM plutot que dans le document courant, avec `mountPrismeIsolated()` : le style de Prisme reste alors entierement confine a l'interieur, sans jamais pouvoir affecter le reste de la page (et inversement, le CSS de l'hote ne peut pas polluer l'interieur du composant).

```ts
import { mountPrismeIsolated } from '@oremis/prisme'
import prismeStyles from '@oremis/prisme/styles.css?inline' // Vite: recupere le CSS en chaine, sans l'injecter dans <head>
import MyPrismeComponent from './MyPrismeComponent.vue'

const host = document.getElementById('prisme-app')

if (host) {
  mountPrismeIsolated(MyPrismeComponent, host, { styles: prismeStyles })
}
```

`mountPrismeIsolated()` renvoie `{ app, shadowRoot, portalTarget, unmount }` si vous avez besoin d'aller plus loin (demonter le composant, inspecter le shadow root, etc.). Les parties flottantes des composants (menus de `PrSelect` et `PrDropdownMenu`, `PrDialog`, `PrPopover`, `PrTooltip`...) sont teleportees dans `portalTarget`, a l'interieur du shadow root, et gardent donc les styles de Prisme. Elles le sont par le `teleportTo` du `ConfigProvider` de reka-ui, qui enveloppe le composant.

#### Theme

Dans le shadow root, les tokens (`--pr-color-*`, `--pr-space-*`...) sont declares sur `:host`, c'est-a-dire l'element `host` passe a `mountPrismeIsolated()`. Le `data-pr-theme` que `usePrTheme()` pose sur `<html>` n'y est pas visible : c'est l'attribut `data-pr-theme` de l'element hote qui choisit le theme. L'option `theme` le pose pour vous :

| `theme` | Effet |
| --- | --- |
| `'light'` / `'dark'` | Theme fixe, quel que soit celui de la page hote. |
| `'document'` | Recopie `<html data-pr-theme>` et suit ses changements (theme de la page Prisme hote, `PrThemeToggle`). Sans cet attribut sur `<html>`, suit la preference du systeme. |
| omise | L'attribut de l'element hote n'est pas touche. Sans attribut, le composant suit la preference du systeme (`prefers-color-scheme`). |

```ts
// Page Bootstrap sans mode sombre : forcer le theme clair.
mountPrismeIsolated(MyPrismeComponent, host, { styles: prismeStyles, theme: 'light' })
```

Pour surcharger un token dans le shadow root, ajoutez la regle dans `styles`, apres le CSS de Prisme, sur `:host` pour le theme clair et `:host([data-pr-theme="dark"])` pour le sombre (plus specifique, il l'emporte sur une simple regle `:host`).

#### Styles de vos propres composants

Seul le CSS passe dans `styles` est injecte dans le shadow root. En build librairie/embed (Vite `build.lib`), les blocs `<style>` de vos propres SFC sont extraits dans une feuille separee, injectee (ou non) dans `<head>`, jamais dans le shadow root : ils n'y ont aucun effet. Mettez ce CSS dans un fichier importe en `?inline` et concatenez-le a celui de Prisme, comme le fait OREMIS Chat :

```ts
import prismeStyles from '@oremis/prisme/styles.css?inline'
import launcherStyles from './launcher.css?inline'

mountPrismeIsolated(ChatLauncher, host, {
  styles: `${prismeStyles}\n${launcherStyles}`,
  theme: 'light',
})
```

La police se charge, elle, dans le document hote (voir [Typographie](#typographie)).

Attention avec `PrRichTextEditor` (et tout autre composant qui accepte un prop `name` pour rendre un `<input>` cache destine a une soumission de formulaire native) : un element place dans un shadow DOM n'est pas inclus dans la soumission native du `<form>` ancetre. Ne passez pas `name` dans ce cas : gardez un vrai `<input type="hidden">` dans le DOM normal (hors du shadow root), et synchronisez-le vous-meme via `v-model`/un callback plutot que de compter sur l'auto-rendu du composant.

## Versions et compatibilite

Prisme suit le [versionnage semantique](https://semver.org/lang/fr/) depuis la 1.0 :

- **Correctif** (1.0.x) : un bug corrige, sans rien changer a l'API.
- **Mineure** (1.x.0) : un ajout (composant, prop, option) qui ne casse rien. Un nom qui change y garde l'ancien en **alias deprecie** : il marche toujours, avec un avertissement unique dans la console qui donne le nouveau nom.
- **Majeure** (x.0.0) : le retrait des alias deprecies et les changements cassants, listes dans un guide de migration.

Une montee de version mineure ne demande donc rien aux apps ; il suffit de lire les avertissements de la console pour preparer la majeure suivante. Les versions de test (`1.0.0-rc.1`) sont publiees sous le tag npm `next` : `npm install @oremis/prisme@next`.

L'API publique, couverte par cette promesse :
- ce qu'exportent `@oremis/prisme`, `@oremis/prisme/blade`, `@oremis/prisme/editor` et `@oremis/prisme/registry` ;
- les chemins `@oremis/prisme/components/<categorie>/<Nom>` (`atoms/Button`, `molecules/Toast`...), stables meme si un composant change de categorie ;
- les props, evenements, slots et balises Blade (`<pr-xxx>`) documentes, les variables CSS `--pr-*` et les classes `pr-xxx` des composants.

Ne sont pas publics : les fichiers sous `dist/internal/`, les classes utilitaires `pr:*` et la structure HTML interne d'un composant.

## Passer de 0.x a 1.0

La 1.0 retire les alias deprecies entre la 0.20 et la 0.22. Une app en 0.23 qui n'affiche aucun avertissement `[prisme]` dans la console n'a rien a changer. Sinon :

| Avant | Apres |
| --- | --- |
| `v-model:checked` sur `PrCheckbox` et `PrSwitch` | `v-model` (ou `default-checked` en Blade) |
| `v-model:pressed` sur `PrToggle` | `v-model` (ou `default-pressed`) |
| `variant="default"` sur `PrToast` | `variant="neutral"` |
| `label` sur `PrSpinner`, `PrSidebar`, `PrNavigationMenu`, `PrToastProvider`, `PrThemeToggle` | `aria-label` |
| `:data` sur `PrDataTable` | `:rows` |
| `is-loading` sur `PrDataTable` | `loading` |
| `:display-pagination="false"` | `hide-pagination` |
| `:display-view-options="false"` | `hide-view-options` |
| `:hide-selected-rows-count="false"` | `show-selected-rows-count` |
| `{ label: 'Supprimer', danger: true }` dans `row-actions` | `{ label: 'Supprimer', tone: 'danger' }` |

Changements de comportement a connaitre en venant d'une version plus ancienne que la 0.23 :
- **0.22** : un `model-value` sans ecouteur sur `PrInput`/`PrTextarea` est une valeur de depart (le champ garde ce qui est tape) ; `no-results-message` de `PrDataTable` ne s'affiche plus que lorsque la recherche ne trouve rien.
- **0.23** : un champ lie par `v-model` affiche exactement sa valeur (`undefined` = vide) ; `PrNumberInput` envoie `null` quand il est vide ; un `@confirm` asynchrone de `PrAlertDialog` garde la fenetre ouverte jusqu'a la fin de la requete.

Pour reperer les anciens noms dans une app : `grep -rnE "v-model:(checked|pressed)|is-loading|display-pagination|display-view-options|hide-selected-rows-count|danger: true|variant=\"default\"" resources/ src/`, puis verifier les `label` des cinq composants ci-dessus.

## Development

```bash
npm install
npm run storybook
```

Build de la librairie :

```bash
npm run build
```

Build du Storybook statique :

```bash
npm run build-storybook
```

### Classes Tailwind des composants : prefixe `pr:`

Depuis la 0.18, les classes Tailwind des composants portent le prefixe `pr:` (`pr:flex`, `pr:sm:top-auto`, `pr:data-[state=open]:bg-[...]`), configure par `prefix(pr)` dans `src/styles/prisme.css`. Prisme ne genere donc aucune classe du meme nom que celles d'une app (`.hidden`, `.top-0`...) : aucune ne peut ecraser l'autre. Les classes BEM (`pr-button`, `pr-data-table__filter`) restent sans prefixe. Une classe sans `pr:` dans un composant n'est pas generee : `node scripts/prefix-classes.mjs` liste celles qui auraient ete oubliees (`--write` les corrige).

## Publier une version

On travaille sur `develop`. Pour publier :

1. Sur `develop`, un commit `chore(release): X.Y.Z` qui change `version` dans `package.json` (et `package-lock.json`, via `npm version X.Y.Z --no-git-tag-version`) et renomme la section `## Non publie` de `CHANGELOG.md` en `## X.Y.Z (AAAA-MM-JJ)`. Sans cette section, la publication echoue.
2. PR de `develop` vers `main`, puis merge.
3. Le workflow `npm-publish.yml` teste, construit et publie `X.Y.Z` sur npm, puis cree le tag `vX.Y.Z` et une release GitHub avec la section du changelog.

Un merge qui ne change pas la version ne publie rien. Ne creez pas le tag a la main : le workflow s'en charge. Une version de test (`1.0.0-beta.1`) est publiee sous le tag npm `next`, pas `latest`. Le workflow `ci.yml` lance les memes verifications sur chaque PR et sur `develop`.

## License

Prisme est distribue sous licence MIT. Voir [LICENSE](./LICENSE).
