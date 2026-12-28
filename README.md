# Prisme

Prisme est la bibliotheque UI Vue 3 officielle des applications web OREMIS.

Elle fournit des composants, des styles et des tokens de design pour construire des interfaces coherentes dans l'ecosysteme OREMIS.

## Sommaire

- **Commencer** : [Requirements](#requirements), [Typographie](#typographie), [Changer une couleur de Prisme](#changer-une-couleur-de-prisme), [Usage](#usage), [Composants controles](#composants-controles-v-model), [Textes et langue](#textes-et-langue)
- **Formulaires** : [usePrForm](#formulaires-useprform), [Formulaire en onglets](#formulaire-en-onglets-prtabs-keep-mounted), [Un bouton a cote d'un champ](#un-bouton-a-cote-dun-champ-slot-append), [Plusieurs reponses a une question](#plusieurs-reponses-a-une-question-prcheckboxgroup), [Grille d'evaluation](#grille-devaluation-prrubric), [Recherche cote serveur](#recherche-cote-serveur-prcombobox), [Tableau a remplir](#tableau-a-remplir-preditabletable), [Fichiers](#fichiers--apercus-ordre-et-champs-par-fichier-prfileupload), [Enregistrement automatique](#enregistrement-automatique-useprautosave-prsavestatus), [Epreuves chronometrees](#epreuves-chronometrees-prcountdown), [Modifications non enregistrees](#modifications-non-enregistrees-useprunsavedguard)
- **Texte riche** : [PrRichTextEditor](#prrichtexteditor), [Variante blocs](#variante-blocs-variantblocks), [Accessibilite de l'editeur](#accessibilite-de-lediteur-et-du-contenu-produit), [Lire et annoter un texte](#lire-et-annoter-un-texte-prannotatedtext)
- **Images, videos et PDF** : [Images a agrandir](#images-a-agrandir-primageviewer), [Zones sur une image](#zones-sur-une-image-primageannotator), [Texte pas encore enregistre](#texte-pas-encore-enregistre-draft-keep-draft), [Video et audio](#video-et-audio-avec-reperes-prmediaplayer), [PDF](#lire-preparer-et-signer-un-pdf-oremisprismepdf), [Signer](#signer-prsignaturepad)
- **Affichage** : [Boutons d'action](#boutons-daction-action), [En-tetes de page et de carte, fiches](#en-tetes-de-page-et-de-carte-fiches), [Listes a reordonner](#listes-a-reordonner-prsortablelist), [Tableaux sans cadre](#tableaux-sans-cadre-prtable-variantborderless), [Tableaux en cartes sur telephone](#tableaux-en-cartes-sur-telephone-prtable-stacked), [Tableau pagine par le serveur](#tableau-pagine-par-le-serveur-prdatatable-server-side), [Journal d'evenements](#journal-devenements-prtimeline), [Toasts depuis le code](#toasts-depuis-le-code-useprtoast)
- **Mise en page** : [Sidebar sur telephone](#sidebar-sur-telephone-mobile), [Groupes d'entrees dans la sidebar](#groupes-dentrees-dans-la-sidebar-prsidebarsection), [Largeur des fenetres et des volets](#largeur-des-fenetres-et-des-volets-size), [Fermer une fenetre en cliquant a cote](#fermer-une-fenetre-en-cliquant-a-cote), [Superposition des couches](#superposition-des-couches---pr-z-), [Un dossier a cote du travail](#un-dossier-a-cote-du-travail-prworkspace), [Empiler plusieurs composants Prisme verticalement](#empiler-plusieurs-composants-prisme-verticalement)
- **Accessibilite** : [Ce que Prisme fait, ce que l'app doit fournir](#accessibilite-rgaa-412-wcag-22-aa)
- **Sites publics** : [Vue d'ensemble](#sites-publics), [Charte](#charte-oremis-data-pr-brandcharte), [En-tete et pied de page](#en-tete-et-pied-de-page), [Mise en page](#mise-en-page), [Liens et Vue Router](#liens-et-vue-router), [Services tiers](#services-tiers), [Securite des personnes aidees](#securite-des-personnes-aidees), [Chat](#chat)
- **Laravel Blade** : [Installation](#laravel-blade), [app.use(Prisme)](#enregistrement-global-avec-appuseprisme), [registerPrisme](#chargement-a-la-demande-avec-registerprisme-recommande-pour-blade), [Squelettes de chargement](#squelettes-de-chargement), [Quand un fichier ne se charge pas](#quand-un-fichier-ne-se-charge-pas), [HTML lisible sans JavaScript](#html-lisible-sans-javascript-pr-crawlable), [Navigation sans rechargement](#navigation-sans-rechargement-navigation-swap-par-defaut), [Pagination d'une liste Laravel](#pagination-dune-liste-laravel), [Eviter le flash de theme](#eviter-le-flash-de-theme-fouc-en-blade), [Isoler Prisme dans une autre page](#isoler-prisme-dans-une-page-qui-utilise-un-autre-framework-css-bootstrap-etc)
- **Versions** : [Versions et compatibilite](#versions-et-compatibilite), [Classes stables](#classes-stables), [Passer de 0.x a 1.0](#passer-de-0x-a-10), [Publier une version](#publier-une-version)

La documentation de chaque composant, avec des exemples : [Storybook](https://associationoremis.github.io/prisme/).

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

## Changer une couleur de Prisme

Les couleurs, les espacements et les coins sont des variables CSS (`--pr-*`). Pour en changer une dans une app, visez `html[data-pr-theme]` dans votre CSS :

```css
/* resources/css/app.css */
/* La meme valeur dans les deux themes. */
html[data-pr-theme] {
  --pr-radius-lg: 1rem;
}

/* Une couleur differente dans chaque theme. */
html[data-pr-theme="light"] { --pr-color-navbar: #0b3b6f; }
html[data-pr-theme="dark"] { --pr-color-navbar: #071f3b; }
```

- **Un simple `:root` ne suffit pas** : il ne marche que si le CSS de l'app est charge apres celui de Prisme. Dans nos apps c'est l'inverse, `styles.css` est importe par `app.ts`, apres `app.css`.
- **Avec la charte** (`data-pr-brand="charte"`), les couleurs qu'elle redefinit demandent `html[data-pr-brand="charte"][data-pr-theme]`.
- **Un bloc qui a son propre theme** (`PrSection` avec `background`, toujours sombre) reprend les couleurs de Prisme. Pour le changer aussi, ajoutez `html [data-pr-theme]` (avec l'espace) a la regle.
- L'attribut `data-pr-theme` est pose sur `<html>` par `getPrThemeInitScript()` ou `usePrTheme()`.
- **Les coins** : dans Chrome et Edge, ils sont dessines en squircle (une courbe plus douce qu'un arc de cercle). Un rond ecrit dans le CSS d'une app (`border-radius: 50%` ou `999px`) y devient un carre arrondi : ajoutez `corner-shape: round` a cet element. La classe `rounded-full` et `var(--pr-radius-full)` ecrit dans une classe Tailwind restent ronds sans rien faire.
- Verifiez le contraste de la nouvelle couleur, en clair et en sombre : les tests de Prisme ne portent que sur ses propres couleurs.
- Dans un shadow root, voir [Theme](#theme).

### Les variables seules (`tokens.css`)

Pour une page ou un petit module qui n'utilise aucun composant (une bulle posee sur un autre site), `@oremis/prisme/tokens.css` contient seulement les variables `--pr-*` et les themes clair et sombre, environ 4 ko compresses au lieu de 29 pour `styles.css`. Il fonctionne aussi dans un shadow root (`import tokens from '@oremis/prisme/tokens.css?inline'`). Il ne contient ni la charte (`data-pr-brand`), ni les polices, ni le `font-family` de la page. Dans un shadow root, il laisse aussi entrer les reglages de texte de la page hote (taille, majuscules, espacement, alignement...) : fixez vous-meme `font-size`, `text-transform`, `letter-spacing`, `text-align`... sur `:host`. Inutile avec `styles.css`, qui a deja tout.

## Usage

1. Installez le package. Tant que la 1.0.0 n'est pas sortie, gardez `@next` : sans lui, npm installe la 0.23, une ancienne version ou il manque une grande partie de ce qui suit.

```bash
npm install @oremis/prisme@next
```

2. Importez les polices et les styles.

```ts
import '@oremis/prisme/fonts.css'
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
| Champs (`PrInput`, `PrSelect`, `PrCheckbox`, `PrSwitch`, `PrToggle`...), `PrAccordion`, `PrTabs`, `PrSortableList` (les elements, dans l'ordre), `PrEditableTable` (les lignes), `PrImageAnnotator` (les zones), `PrPdfFieldEditor` (les champs), `PrPdfFieldFiller` (les valeurs), `PrSignaturePad` (l'image), `PrImageViewer` (l'index de l'image ouverte, `null` fermee), `PrMediaPlayer` (les reperes) | `modelValue` | `v-model="valeur"` |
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

Un champ en erreur est verifie de nouveau a chaque changement de sa valeur : son message part des que la valeur est bonne. Un champ sans erreur n'est jamais verifie pendant la saisie. Un second `handleSubmit` pendant un envoi est ignore (il rend `false`). Toutes les regles sauf `required()` acceptent un champ vide, `min` et `max` compris.

`PrErrorSummary` liste les erreurs au-dessus du formulaire, annoncees des leur apparition (`role="alert"`) : « Email : Adresse email invalide » grace au `label` de chaque champ. En Blade, il prend des messages simples (`<pr-error-summary :errors='@json($errors->all())'></pr-error-summary>`) ou, mieux, le sac d'erreurs de Laravel : `:errors='@json($errors->toArray())'`. Chaque message qui connait son champ devient alors un lien qui place le focus dans le champ (trouve par son `id`, puis par son `name`, `documents.0` comme `documents[]`), sur le modele de GOV.UK. `focus-on-show` place le focus sur le resume a son apparition, pour qu'un lecteur d'ecran le lise et que le clavier enchaine sur ses liens ; sans lui, `usePrForm` place le focus dans le premier champ en erreur.

### Formulaire en onglets (`PrTabs keep-mounted`)

Par defaut, `PrTabs` retire de la page les panneaux caches : ce qui y etait saisi est perdu et n'est pas envoye. Pour un formulaire (Blade surtout) reparti dans des onglets, ajoutez `keep-mounted` : les champs de tous les onglets gardent leur valeur et partent avec le formulaire.

```blade
<pr-tabs :tabs='@json($tabs)' default-value="identity" keep-mounted aria-label="Fiche du bénévole">
    <template #identity><pr-input name="first_name" label="Prénom"></pr-input></template>
    <template #contact><pr-input name="phone" label="Téléphone"></pr-input></template>
</pr-tabs>
```

Attention aux champs `required` : vide dans un onglet cache, un tel champ bloque l'envoi sans aucun message, car le navigateur ne peut pas y placer le focus. Mettez `novalidate` sur le formulaire et laissez le serveur verifier.

### Toasts depuis le code (`usePrToast`)

Placez un `PrToastProvider` dans le layout de l'app, puis affichez un toast depuis n'importe quel code, composant ou non (un store, un intercepteur HTTP) :

```ts
import { usePrToast } from '@oremis/prisme'

const { toast, dismiss } = usePrToast()
const id = toast({ title: 'Benevole ajoute', description: 'Camille MARTIN a rejoint l\'equipe.', variant: 'success' })
toast({ title: 'Connexion perdue', variant: 'danger', actionLabel: 'Reessayer', onAction: reconnect })
```

Un toast `danger` reste affiche jusqu'a ce qu'on le ferme, les autres disparaissent apres 5 s (`duration`). Au-dela de quatre toasts, les plus anciens se ferment. Avec plusieurs `PrToastProvider` sur la page, seul le premier affiche ces toasts.

Les messages de la page (`<pr-toast>`) et les toasts de `usePrToast` s'empilent dans le meme coin, et ils evitent tout seuls `PrFab` et `PrQuickExit`. Si le coin en bas a droite est deja pris (le bouton d'envoi d'un chat), `position="top-right"` sur le `PrToastProvider` les place en haut, sous la navbar. Deux variables CSS reglent la distance au bord : `--pr-toast-offset-top` et `--pr-toast-offset-bottom`, par exemple pour une barre fixe de votre app.

Un toast montre pendant qu'une fenetre est ouverte est lu par les lecteurs d'ecran, et la touche F8 y mene. Une fois le toast ferme, on reprend la ou on en etait dans la fenetre. Pour une erreur a corriger dans la fenetre, preferez quand meme un `PrAlert` dans la fenetre.

### Epreuves chronometrees (`PrCountdown`)

Le serveur connait l'heure de debut de la tentative : il donne les secondes restantes, `PrCountdown` garde l'heure de fin et recalcule chaque seconde sur l'horloge. Un onglet en arriere-plan (minuteurs ralentis par le navigateur) ou un ordinateur sorti de veille affiche donc le bon temps, et l'epreuve finit a l'heure. Une nouvelle valeur de `remaining-seconds` (temps ajoute, page resynchronisee) relance le compte a partir d'elle.

```blade
<form id="exam-form" method="POST" action="{{ route('attempts.submit', $attempt) }}">
  @csrf
  <pr-countdown :remaining-seconds="{{ $attempt->secondsLeft() }}" form="exam-form"></pr-countdown>
  ...
</form>
```

| Prop | Par defaut | Role |
| --- | --- | --- |
| `remaining-seconds` | (requis) | Secondes restantes, donnees par le serveur. |
| `warning-at` / `danger-at` | 600 / 60 | Seuils des etats avertissement et danger, dits en toutes lettres (« Moins de 10 minutes ») et par une autre icone. |
| `reminders` | `[600, 300, 60]` | Secondes restantes lues aux lecteurs d'ecran, une fois chacune. Celles deja passees a l'ouverture ne sont pas lues ; apres une veille, seule la derniere passee l'est. |
| `label` | « Temps restant » | Nom visible du minuteur. |
| `paused` | `false` | Arrete le compte, qui reprend la ou il en etait. |
| `form` | | Id du formulaire envoye a zero (`requestSubmit`, donc avec son evenement `submit`), sans la validation du navigateur (`noValidate`) : un champ obligatoire vide ne bloque pas la copie. Une nouvelle valeur positive de `remaining-seconds` apres la fin relance le compte. |

Evenements : `expire` (une seule fois, aussi quand le temps est deja ecoule a l'ouverture) et `tick` (chaque seconde, avec les secondes restantes). Le slot `hint` recoit `{ tone, remaining }` pour un texte de l'app (« Pensez a verifier vos reponses »). Le minuteur porte `role="timer"`, qui n'est jamais lu de lui-meme : seuls les rappels et la fin le sont, dans une region polie. L'icone du danger pulse, sauf avec `prefers-reduced-motion`. Le temps reste celui du serveur : l'app refuse cote serveur une reponse arrivee trop tard.

### Enregistrement automatique (`usePrAutosave`, `PrSaveStatus`)

`usePrAutosave` enregistre une valeur apres une pause de saisie, garde une copie dans le navigateur et reessaie quand l'envoi echoue. `PrSaveStatus` affiche ou on en est.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { PrSaveStatus, PrTextarea, usePrAutosave } from '@oremis/prisme'

const props = defineProps<{ attemptId: number, answer: string, savedAt: string | null }>()
const answer = ref(props.answer)

const { status, lastSavedAt, flush, clear } = usePrAutosave(answer, {
  save: (value) => axios.put(`/attempts/${props.attemptId}/answer`, { answer: value }),
  storageKey: `case-study:${props.attemptId}:answer`,
  serverSavedAt: props.savedAt, // la copie du navigateur ne gagne que si elle est plus recente
})

async function handIn() {
  if (await flush()) { // envoi immediat, sans attendre la pause
    clear() // la copie du navigateur ne sert plus
  }
}
</script>

<template>
  <PrTextarea v-model="answer" label="Votre analyse" />
  <PrSaveStatus :status="status" :saved-at="lastSavedAt" retryable @retry="flush" />
</template>
```

| Option | Par defaut | Role |
| --- | --- | --- |
| `save(value)` | (requis) | Envoie la valeur. Une promesse rejetee est un echec, reessaye plus tard. |
| `storageKey` | | Cle de la copie dans `localStorage`. Sans elle, rien n'est garde dans le navigateur. |
| `debounce` | 1000 | Pause de saisie (ms) avant l'envoi. |
| `serverSavedAt` | | Date du dernier enregistrement cote serveur (ms, `Date` ou ISO). La copie du navigateur, si elle n'a jamais atteint le serveur, la remplace au demarrage quand elle est plus recente ; sans elle, des que la copie n'a jamais atteint le serveur. Une copie deja envoyee n'est jamais restauree. |
| `retryDelay` / `maxRetryDelay` | 2000 / 60000 | Premier delai avant un nouvel essai, double a chaque echec, et son plafond. |
| `flushOnStop` | `false` | Envoie la derniere modification quand le composant est retire avant la fin de la pause (changement d'ecran). |

Sans `flushOnStop`, une frappe faite juste avant de changer d'ecran n'est pas envoyee : elle reste dans la copie du navigateur, ou elle est perdue sans `storageKey`. Avec l'option, un dernier envoi part tout de suite (apres celui en cours s'il y en a un), sans nouvel essai en cas d'echec et jamais hors ligne : gardez `storageKey` pour ces cas et pour un onglet ferme. Si l'envoi en cours echoue, seule une modification faite depuis part encore. Apres un appel volontaire a `stop()`, meme une fois le composant retire (reponse 409 de l'envoi en cours, par exemple), plus rien n'est envoye.

Il renvoie `status` (`idle`, `saving`, `saved`, `offline`, `error`), `lastSavedAt`, `pending` (des changements que le serveur n'a pas encore, pour prevenir avant de quitter la page), `restored` (la copie du navigateur a remplace la valeur du serveur), `error`, `flush()` (resout `true` quand le serveur a la valeur), `clear()` et `stop()` (appele tout seul avec le composant). Sans reseau (`navigator.onLine`), rien n'est tente : la valeur attend dans le navigateur et part des l'evenement `online`. Un `localStorage` indisponible (navigation privee, donnees du site bloquees) n'empeche pas l'envoi. La valeur doit etre du JSON (texte, nombres, tableaux, objets simples) ; une valeur modifiee pendant un envoi repart a la pause suivante.

`PrSaveStatus` prend `status`, `saved-at` et `retryable` (bouton « Reessayer » apres un echec, evenement `retry`). Chaque etat a son icone et son texte. Le temps relatif (« Enregistre il y a 5 s ») avance par pas de 5 s sans etre lu ; les lecteurs d'ecran n'entendent que le passage hors ligne, un echec et le retour a la normale, jamais chaque enregistrement.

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

Sur telephone (moins de 640 px de large, ou un ecran tactile peu haut), la barre d'outils tient sur une seule ligne qui defile de cote : le texte garde l'ecran, clavier ouvert. Sur ordinateur elle passe a la ligne, tous les boutons visibles.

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
- **Images collees** : une capture d'ecran collee (Ctrl+V) suit le meme chemin que le bouton (`uploadImage`, puis le texte alternatif). Du texte copie de Word ou d'Excel reste du texte, meme si le presse-papiers contient aussi une image. Les images d'un HTML colle que personne d'autre ne pourrait ouvrir (`data:`, `file:`, `blob:`, `cid:`...) sont ecartees, avec un message ; une seule image est envoyee a la fois, un message le dit aussi ; celles deja enregistrees s'ouvrent toujours.
- **Videos YouTube** : le titre de l'iframe est demande a l'insertion ("Video YouTube" par defaut). Une adresse d'un autre site est refusee, avec un message.
- **Tableaux** : les cellules d'en-tete ont `scope="col"` (ligne d'en-tete) ou `scope="row"` (colonne d'en-tete). Le bouton "Legende et colonnes du tableau" (actif dans un tableau) ouvre un panneau : la legende (`<caption>`, RGAA 5.4), affichee au-dessus du tableau et lue en premier, et la largeur de la colonne courante (etroite 100 px, moyenne 200 px, large 320 px, automatique), l'alternative au clavier du glisser des bordures.
- **Listes a cocher** : chaque case a un `aria-label` (le texte de la tache), dans l'editeur et dans le HTML enregistre, et une cible de 24 px.
- **Encadres** : le HTML contient le sens de l'encadre en texte ("Attention :"), masque visuellement par la classe `pr-editor-sr-only` d'`editor-content.css`. Une page qui affiche ce HTML sans `editor-content.css` montre ce prefixe en clair.
- **Liens** : soulignes dans `.pr-editor-content`. Le bouton complete l'adresse tapee (`https://` devant `www.oremis.fr`, `mailto:` devant un e-mail) et laisse `/page`, `#ancre` et `tel:` tels quels. Sans texte selectionne, l'adresse devient le texte du lien.
- **Couleur du texte** : une palette fermee de six couleurs (rouge, orange, vert, bleu, violet, gris) dans un menu (`menuitemradio`, la couleur en cours est cochee), au lieu d'un selecteur libre. Chacune est lisible (4,5:1) sur les fonds clairs, et `editor-content.css` l'affiche dans une teinte plus claire en theme sombre. tiptap l'enregistre en `rgb(...)` (`style="color: rgb(185, 28, 28)"`) : le nettoyeur HTML doit garder la propriete `color`. `PR_TEXT_COLORS` (`@oremis/prisme/editor`) donne la palette. La couleur ne doit pas porter seule une information (RGAA 3.1).

Les noeuds tiptap accessibles (`AccessibleImage`, `AccessibleYoutube`, `AccessibleTaskItem`, `AccessibleTable`, `ScopedTableHeader`) sont exportes par `@oremis/prisme/editor` (et `@oremis/prisme/tiptap/<nom>`), pour une app qui monte son propre editeur. Un nettoyeur HTML cote serveur (HTMLPurifier...) doit garder `alt`, `title` (iframe), `scope`, les elements `caption`, `figure` et `figcaption`, `aria-label` (cases), `class` et `data-callout-prefix`/`data-callout-content`, sinon ces informations sont perdues a l'affichage.

### Lire et annoter un texte (`PrAnnotatedText`)

Un texte a lire (le message ou le compte rendu d'une etude de cas, la copie d'un candidat) dont on surligne des passages, avec une etiquette (« Fait », « Ressenti », « Signal d'alerte »...) et un commentaire. Le texte n'est jamais modifie : les annotations sont gardees a part, par l'app, et dessinees par-dessus. Comme `PrRichTextEditor`, il vit dans l'entree `@oremis/prisme/editor` (il affiche le HTML de l'editeur avec tiptap) ; ses styles sont dans `styles.css`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { PrAnnotatedText, type PrAnnotation, type PrAnnotationTag } from '@oremis/prisme/editor'

const tags: PrAnnotationTag[] = [
  { value: 'fact', label: 'Fait' },
  { value: 'feeling', label: 'Ressenti' },
  { value: 'alert', label: "Signal d'alerte", color: 'red' },
]
const annotations = ref<PrAnnotation[]>([]) // enregistrees avec la copie
</script>

<template>
  <PrAnnotatedText v-model="annotations" :content="documentHtml" :tags="tags" label="Message recu" list />
</template>
```

- **Une annotation** : `{ id, from, to, quote: { exact, prefix, suffix }, tag?, color?, comment? }`, sur le modele du W3C Web Annotation. `from` et `to` comptent les caracteres du texte brut (`TextPositionSelector`) : les blocs sont separes par un `\n`, un saut de ligne compte pour un `\n`, une image pour rien. Le serveur peut donc comparer un passage trouve a un passage attendu sans ProseMirror (le texte : `annotationTextIndex(doc).text`, ou la valeur exposee `text`). `quote` (`TextQuoteSelector`, 32 caracteres avant et apres) est l'ancrage robuste : un passage est retrouve par sa citation d'abord, sa position ne servant qu'a choisir entre plusieurs occurrences, puis en ignorant la casse, les espaces et les apostrophes typographiques. Sans citation, la position seule suffit. Les autres proprietes d'une annotation (auteur, date) sont gardees telles quelles.
- **Passages introuvables** : une annotation dont la citation n'est plus dans le texte (il a change) n'est pas dessinee au hasard. Elle est signalee par l'evenement `orphans` (la liste, a chaque changement), la valeur exposee `orphans`, et listee sous « Passages introuvables » avec `list`.
- **Surligner** : a la souris, au doigt (appui long) ou au clavier (Maj + fleches), un menu s'ouvre sous le passage : les etiquettes (`tags` : `value`, `label`, `color`, `underline`), sinon « Surligner », et « Commenter ». Tab y va depuis le texte, Echap revient au texte. Un choix emet `create` et `update:modelValue` ; le menu du nouveau surlignage s'ouvre (« Ajouter un commentaire », « Changer l'etiquette », « Supprimer », qui emettent `update` et `remove`).
- **Un surlignage** : un clic, ou Entree avec le curseur dessus, ouvre son menu et emet `select` (`null` a la fermeture). Plusieurs passages se chevauchent ? Le plus court s'ouvre, les autres sont proposes dans son menu. Avec `list`, la liste sous le texte (numero, etiquette, citation, commentaire) mene a chaque passage ; le slot `list` (`{ items, orphans, open }`) la remplace, `openAnnotation(id)` (expose) fait de meme depuis l'app. Le slot `annotation` ajoute du contenu au menu d'un surlignage.
- **Par phrase** (`select-by="sentence"`), pour le toucher et le clavier : un appui sur une phrase la prend en entier, les fleches passent de phrase en phrase (Maj pour en prendre plusieurs, Debut et Fin), Entree ou Espace ouvrent le menu. Les phrases sont decoupees par `Intl.Segmenter` (dans la langue de `locale`, celle des messages par defaut), par la ponctuation sans lui. Une selection a la souris s'etend aux phrases entieres.
- **Commentaire en cours d'ecriture** : ouvrir un autre passage l'enregistre, « Annuler » l'abandonne. L'evenement `draft` et `keep-draft` : voir [Texte pas encore enregistre](#texte-pas-encore-enregistre-draft-keep-draft).
- **`readonly`** : le resultat montre au candidat, sans ajout ni modification ; chaque surlignage s'ouvre toujours pour lire son etiquette et son commentaire.
- **Le texte** (`content`) : le HTML de `PrRichTextEditor` ou du JSON tiptap. `extensions` ajoute les blocs d'une app. Un nouveau `content` retrouve les annotations dans le nouveau texte.

Accessibilite :
- Le texte est un champ en lecture seule (`role="textbox"`, `aria-readonly`) : on s'y deplace avec un vrai curseur et on y selectionne au clavier, rien ne s'y tape, ne s'y colle ni ne s'y coupe ; `inputmode="none"` garde le clavier d'un telephone ferme. L'aide sous le texte (`hint`, `aria-describedby`) dit comment faire.
- Chaque surlignage est un `<mark>` qui porte son etiquette et son commentaire en `aria-description`. La couleur n'est jamais seule (RGAA 3.1) : chaque etiquette a aussi son soulignement (plein, tirets, pointilles, double, ondule), son nom dans la legende au-dessus du texte (`legend`), dans les menus et la liste, et avec `list` un numero apres le passage. Couleurs verifiees en clair et en sombre (texte a 4,5:1 sur le fond, soulignement a 3:1, `annotated-text.test.ts`) ; en contraste eleve, couleurs systeme (`Mark`).
- Le menu est dans le flux, juste apres le texte : Tab y va, son nom est celui du passage (« Passage 2, Fait »), Echap ou « Fermer » rendent le focus au texte. Il defile avec le texte (dans un volet de `PrWorkspace` aussi) et tient dans 320 px. Les creations, modifications et suppressions sont annoncees poliment.

`@oremis/prisme/editor` exporte aussi les outils de l'ancrage, pour le serveur ou une app qui monte son propre editeur : `annotationTextIndex`, `anchorAnnotation`, `anchorQuote`, `resolveAnnotations`, `describeTextRange`, `sentenceRanges`, les extensions `PrAnnotations` (decorations) et `PrReadingGuard` (texte en lecture seule avec curseur), `PR_ANNOTATION_COLORS`, `PR_ANNOTATION_UNDERLINES`, et les types `PrAnnotation`, `PrAnnotationQuote`, `PrAnnotationColor`, `PrAnnotationUnderline`, `PrAnnotationTag`, `PrAnnotatedTextProps`, `PrAnnotatedTextListItem`. Textes : `messages.annotatedText`.

### Boutons d'action (`action`)

Pour les actions courantes, `action` regle l'icone, le libelle et le ton en une prop : un bouton discret (`ghost`), carre avec seulement l'icone, dont le libelle est le nom accessible et l'infobulle.

```blade
<pr-button action="view" size="sm" href="{{ route('users.show', $user) }}"></pr-button>
<pr-button action="edit" size="sm" href="{{ route('users.edit', $user) }}"></pr-button>
<pr-button action="delete" size="sm" @click="confirmDelete"></pr-button>
<pr-button action="add" variant="primary">Ajouter un benevole</pr-button>
```

Actions disponibles (`prButtonActions`) : `view`, `edit`, `delete`, `remove`, `reject`, `approve`, `add`, `duplicate`, `copy`, `download`, `upload`, `search`, `history`, `back`, `more`. `delete`, `remove` et `reject` sont rouges (`tone="danger"`). `label`, `icon`, `tone` et `variant` remplacent ceux de l'action ; un texte dans le bouton s'affiche apres l'icone. Sans `action`, `icon` ajoute une icone Lucide et `label` nomme un bouton qui n'a qu'une icone.

Pendant `loading`, l'indicateur d'attente recouvre le texte du bouton. `loading-label="Connexion…"` montre a la place ce texte a cote de l'indicateur. Un lien en `loading` perd son adresse : au clic, naviguez vous-meme, sauf si la personne ouvre un nouvel onglet ou une nouvelle fenetre (Ctrl, Cmd ou Maj + clic). Remettez `loading` a `false` sur l'evenement `pageshow` pour le retour arriere.

```js
function onClick(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  loading.value = true
  window.location.assign(href)
}
```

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

`size="lg"` agrandit un champ pour les formulaires d'un site public (50 px de haut, texte de 17 px, libelle de 16 px). Tous les champs l'acceptent : `PrInput`, `PrTextarea`, `PrSelect`, `PrCombobox`, `PrDatePicker`, `PrNumberInput`, `PrTagInput`, `PrFileUpload`, `PrCheckbox`, `PrCheckboxGroup`, `PrRadioGroup` et `PrSwitch`.

### Des options classees par groupe (`PrSelect`, `PrCombobox`)

Une option peut porter un `group` : les options du meme groupe sont listees ensemble, sous son nom, qu'un lecteur d'ecran lit avec elles. Celles qui n'en ont pas restent a leur place, hors de tout groupe. Le formulaire envoie la meme chose.

```js
const formations = [
  { label: 'Aucune', value: '' },
  { label: 'Accueillir la parole', value: '12', group: 'Ecoute' },
  { label: 'Reconnaitre le harcelement', value: '15', group: 'Reperage' },
]
```

`PrSelect` accepte une option vide, `{ label: 'Aucune', value: '' }` : inutile de passer par une valeur comme `none`. `PrCombobox` ne l'accepte pas : son bouton « Effacer » vide le champ.

### Plusieurs reponses a une question (`PrCheckboxGroup`)

`PrCheckboxGroup` pose des cases a cocher dans un `fieldset` dont la `legend` est la question (RGAA 11.5) : un lecteur d'ecran la lit avec chaque case. `v-model` recoit les valeurs cochees dans l'ordre des options. En Blade, `name="missions[]"` envoie les valeurs cochees en tableau a Laravel, et `default-value` donne celles cochees au depart.

```html
<pr-checkbox-group name="missions[]" label="Missions qui vous interessent" :options='@json($missions)' :default-value='@json(old('missions', []))' required></pr-checkbox-group>
```

### Grille d'evaluation (`PrRubric`)

`PrRubric` est la grille d'un examinateur : une ligne par critere, une colonne par niveau. Par defaut, trois niveaux : « Non acquis » (0 point), « Partiel » (la moitie des points du critere) et « Acquis » (tous). `levels` les remplace (`factor` de 0 a 1, ou `points` fixes, plafonnes aux points du critere). Sur grand ecran, c'est un tableau critere x niveau ; dans une colonne etroite (moins de 42rem, la largeur du composant et non de l'ecran), chaque critere devient une carte, sans defilement horizontal a 320 px.

Chaque critere est un groupe de boutons radio natifs (`role="radiogroup"` nomme par le critere, et « Eliminatoire » s'il l'est) : Tab entre dans le critere, les fleches changent de niveau. Chaque bouton est nomme par son niveau, ses points et « Suggere » le cas echeant ; la description du niveau pour ce critere (`descriptors`) le decrit. Le niveau choisi est dit par une bordure plus epaisse, une coche et le texte, pas par la couleur seule. Le total (« 12,5 / 20 points (62,5 %) », arrondi selon `locale`) est annonce poliment apres chaque choix ; le verdict n'est relu que lorsqu'il change.

Le verdict (`result.status`) vaut `incomplete` tant qu'un critere n'est pas note, `eliminated` des qu'un critere `eliminatory` recoit un niveau a 0 (`points: 0` ou `factor: 0`, decide sur le niveau, pas sur les points du critere : sur un critere a 0 point, « Acquis » n'elimine pas), ou un niveau `eliminates: true`, puis `passed` ou `failed` selon `pass-threshold` (en %, ou en points avec `threshold-unit="points"`), ou `graded` sans seuil. Il arrive avec l'evenement `change`, dans le slot `summary` (`{ result, points, maxPoints, percent }`), et `computeRubric(criteria, levels, value, options)` fait le meme calcul hors du composant.

**Points saisis a la main.** `scoring` choisit comment noter, pour toute la grille, ou critere par critere (`scoring` d'un critere, qui l'emporte) :

| `scoring` | Ce que l'examinateur fait |
| --- | --- |
| `levels` (defaut) | Il choisit un niveau, qui vaut sa part des points. |
| `points` | Il tape un nombre de points, de 0 aux points du critere (`points-step`, 0,5 par defaut ; 1 pour des points entiers). Pas de niveau. |
| `both` | Il choisit un niveau, puis peut ajuster ses points dans le champ « Ajuster les points » (vide : les points du niveau). Un nouveau niveau efface l'ajustement. Le niveau decide toujours de l'elimination. |

Les points tapes sont dans `v-model:points` (`{ critere: nombre }`, `default-points` en Blade) et dans `result.criteria[].manual`. En `points`, un critere eliminatoire a 0 elimine, un champ vide n'est pas note. En Blade, `points-name` envoie les points retenus de chaque critere : il est necessaire en `points`, et le serveur doit verifier qu'ils restent entre 0 et les points du critere.

```html
<pr-rubric
    label="Grille d'evaluation"
    name="grading"
    points-name="grading_details"
    comments-name="grading_comments"
    :criteria='@json($criteria)'
    :default-value='@json(old('grading', $levels))'
    :default-comments='@json(old('grading_comments', $comments))'
    :pass-threshold="60"
    :errors='@json($errors->toArray())'
    required
></pr-rubric>
```

`errors` prend le sac d'erreurs de Laravel tel quel (`grading.c1`) ou des erreurs par id de critere ; le message s'affiche sous son critere. `name` envoie `grading[id du critere]=niveau`, `points-name` les points de chaque critere note (champs caches, `1.5`), `comments-name` un commentaire par critere (`with-comments` l'affiche sans l'envoyer, le slot `comment` le remplace). Le serveur doit recalculer les points a partir des niveaux : les champs caches se modifient comme les autres. `suggested` marque un niveau suggere (une pre-notation) sans le choisir. `readonly` montre au candidat le niveau obtenu sur chaque critere, ses commentaires et le total, sans aucun champ.

`PrBadge variant="purple"` est une couleur de categorie, pas un etat : elle distingue un type de contenu (« Etude de cas ») des autres badges.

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
- `max` limite le nombre d'elements d'une liste : une frise chronologique dont chaque case (une date) prend un evenement, a cote d'une reserve sans limite. Une liste pleine refuse un element venu d'une autre liste. Au pointeur, elle s'entoure de rouge et affiche « Cette case est pleine » (`full-text`), l'element lache dessus revient a sa place. Au clavier et avec les boutons « Monter » / « Descendre », la case pleine est sautee pour la suivante qui a de la place ; si aucune n'en a, l'element ne bouge pas. Chaque refus est lu aux lecteurs d'ecran (« Septembre : cette case est pleine. »). Les cases peuvent etre posees en grille : la liste visee est celle sous le pointeur.

```blade
<pr-sortable-list group="frise" list-id="reserve" aria-label="Evenements a placer" name="reserve" :default-value="@js($events)"></pr-sortable-list>
@foreach ($dates as $date)
    <pr-sortable-list group="frise" list-id="{{ $date->id }}" aria-label="{{ $date->label }}" :max="1"
        name="frise[{{ $date->id }}]" :default-value="@js($answers[$date->id] ?? [])"></pr-sortable-list>
@endforeach
```

### Tableau a remplir (`PrEditableTable`)

Un tableau dont le candidat remplit les cellules et ajoute ou retire des lignes : la chronologie d'une etude de cas, les acteurs et leurs roles.

```blade
<pr-editable-table caption="Chronologie des faits" name="timeline" :min-rows="1" :max-rows="10"
    :columns='@json([
        ['key' => 'date', 'label' => 'Date', 'type' => 'date', 'required' => true, 'width' => '11rem'],
        ['key' => 'event', 'label' => 'Evenement', 'type' => 'textarea', 'hint' => 'Une ou deux phrases.'],
        ['key' => 'actor', 'label' => 'Qui agit', 'type' => 'select', 'options' => $actors],
    ])'
    :default-value='@json(old('timeline', $answer->timeline ?? []))'
    :errors='@json($errors->toArray())'></pr-editable-table>
```

- **Colonnes** : `key`, `label`, `type` (`text` par defaut, `textarea`, `number`, `date`, `select` avec `options` `{ label, value }`), `required`, `width` (grand ecran), `hint`, `placeholder`, `min` / `max` / `step`. Un nombre vaut `null` quand la cellule est vide, une date `AAAA-MM-JJ`.
- **Lignes** : `v-model` (un tableau d'objets, une valeur par `key` ; les autres champs, un `id`, sont gardes) ou `default-value` dans un formulaire Blade. `min-rows` ajoute des lignes vides au depart et retire le bouton « Supprimer » a ce nombre ; `max-rows` : au-dela, le bouton d'ajout reste focalisable et dit la limite.
- **Focus** : apres « Ajouter une ligne », dans la premiere cellule de la nouvelle ligne ; apres « Supprimer la ligne N », dans la ligne qui prend sa place (ou celle du dessus, ou le bouton d'ajout). « Annuler la suppression » remet la ligne a sa place, sans limite de temps (WCAG 2.2.1), jusqu'a la prochaine ligne ajoutee ou supprimee. Chaque changement est lu aux lecteurs d'ecran.
- **Formulaire** : `name` envoie chaque cellule en `name[0][key]`, renumerotees apres une suppression. `errors` prend le sac d'erreurs de Laravel tel quel (`timeline.0.date`), ou `0.date` sans `name` ; chaque erreur reste sur sa ligne apres une suppression. `errors[name]` (« Ajoutez au moins trois evenements ») s'affiche sous le tableau.
- **Accessibilite** : chaque champ s'appelle « Colonne, ligne N », l'aide et l'erreur lui sont reliees (`aria-describedby`), les obligatoires portent `required`. `caption` (ou `aria-label`) nomme le tableau, `caption-hidden` la garde pour les lecteurs d'ecran.
- **Petit ecran** : sous 42rem **de largeur du composant** (requete de conteneur, comme `PrRubric`), une carte par ligne, chaque champ avec son libelle visible. Aucun defilement horizontal a 320 px ; en grand, le tableau defile dans son cadre s'il a beaucoup de colonnes.
- `readonly` montre les valeurs en texte (libelle du choix, date en toutes lettres, « Non renseigne ») et n'envoie rien : la copie rendue, ou sa correction.

### Fichiers : apercus, ordre et champs par fichier (`PrFileUpload`)

Trois ajouts, chacun sur demande : sans eux, `PrFileUpload` reste la liste de fichiers d'avant.

- `previews` : une miniature devant chaque image (creee dans le navigateur avec `URL.createObjectURL`, rien n'est envoye, et liberee des que le fichier est retire ou le composant demonte), une icone de son type devant les autres fichiers (PDF, video, son, tableur...). Une image que le navigateur ne sait pas lire (HEIC) prend l'icone. La miniature est decorative (`alt=""`) : le nom du fichier est ecrit juste a cote, et ce que montre l'image n'est pas encore connu, c'est justement ce que le texte alternatif saisi par la personne dira (RGAA 1.2).
- `sortable` : les fichiers changent d'ordre comme dans `PrSortableList` (poignee au clavier, a la souris ou au doigt, boutons « Monter » / « Descendre »), avec les memes annonces aux lecteurs d'ecran. Le `v-model`, et les fichiers envoyes par un formulaire, suivent l'ordre.
- Slot `file` : les champs de l'app sous chaque fichier, dans un groupe nomme par le nom du fichier (`role="group"`), pour qu'un lecteur d'ecran sache a quelle image appartient chaque « Texte alternatif ». Il recoit `{ file, index, fileKey, nameId }` : `index` suit l'ordre (pour nommer les champs d'un formulaire), `fileKey` reste attache au fichier quand il bouge.

Avec l'un d'eux, les boutons font 44 px (WCAG 2.5.5) et, dans une colonne de moins de 28rem (un telephone), la poignee et les boutons passent au-dessus du fichier et de ses champs : rien ne deborde a 320 px.

Exemple : la galerie d'une etude de cas, une legende et un texte alternatif obligatoire par image.

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'

const images = ref<File[]>([])
// Les textes de chaque image, ranges par fichier : ils le suivent quand l'ordre change.
const store = new WeakMap<File, { caption: string; alt: string }>()
const details = (file: File) => {
  if (!store.has(file)) store.set(file, reactive({ caption: '', alt: '' }))
  return store.get(file)!
}
const submitted = ref(false)
const altError = (file: File) =>
  submitted.value && !details(file).alt.trim() ? `Saisissez le texte alternatif de ${file.name}.` : undefined
</script>

<template>
  <form novalidate @submit.prevent="submitted = true">
    <PrFileUpload v-model="images" label="Images de l'etude de cas" name="fichiers[]" multiple accept="image/*"
        previews sortable hint="L'ordre est celui de la galerie.">
      <template #file="{ file, index }">
        <PrInput v-model="details(file).caption" label="Legende" :name="`images[${index}][caption]`" />
        <PrInput v-model="details(file).alt" label="Texte alternatif" :name="`images[${index}][alt]`" required
            hint="Ce que l'image apporte, pour qui ne la voit pas." :error="altError(file)" />
      </template>
    </PrFileUpload>
    <PrButton type="submit">Enregistrer</PrButton>
  </form>
</template>
```

Le formulaire envoie `fichiers[]` (les images, dans l'ordre) et `images[0][caption]`, `images[0][alt]`... au meme index. Gardez deux noms differents : Laravel fusionne les fichiers et les champs d'un meme nom (`images[0]` serait a la fois un fichier et un tableau). Cote serveur, `'images.*.alt' => 'required|string'`. Exemple complet dans la story `Forms/FileUpload/Interaction`.

### Images a agrandir (`PrImageViewer`)

Une galerie de miniatures ; chacune ouvre l'image dans une visionneuse qui prend l'ecran (`PrDialog` `size="full"`), pour les documents d'une etude de cas : captures, plans, pages de PDF converties en images.

```vue
<PrImageViewer aria-label="Documents du dossier" :images="[
  { src: '/dossier/plan.png', alt: 'Plan du college : la cour au centre, le preau en bas a droite', caption: 'Plan du college', width: 1200, height: 800 },
  { src: '/dossier/capture.png', thumbnailSrc: '/dossier/capture-petite.png', alt: 'Capture d\'une conversation de groupe : trois messages moqueurs' },
]" />
```

- `alt` est obligatoire et dit ce que montre l'image (un `alt` vide est signale dans la console). Il nomme la miniature (« Agrandir : ... ») et s'affiche sous l'image agrandie, avec la `caption`. Le titre de la visionneuse est la `caption`, sinon l'`alt`. `thumbnail-src` donne un fichier plus leger pour la galerie, `width` et `height` gardent la place de l'image avant son chargement.
- `v-model` donne l'index de l'image ouverte (`null` : fermee), `default-value` l'image ouverte au depart. Sans la grille (`:thumbnails="false"`), l'app ouvre la visionneuse elle-meme, depuis un lien de son texte par exemple.
- **Clavier** : tant que l'image tient dans son cadre (zoom de 100 % ou moins), les fleches gauche et droite changent d'image, Debut et Fin vont a la premiere et a la derniere ; image agrandie, les quatre fleches la deplacent. `+` et `-` zooment, `0` ajuste l'image (et rend les fleches au changement d'image). Echap ferme et rend le focus a la miniature de la derniere image vue. La regle est rappelee sous l'image (masquee sur un ecran tactile) et lue a l'ouverture.
- **Souris et toucher** : boutons -, + et « Ajuster » ; Ctrl + molette (ou pincement du pave tactile), pincement a deux doigts, double clic ou double tap pour zoomer sur un point (ou revenir a l'image entiere) ; glisser deplace l'image agrandie ; un balayage vers la gauche ou la droite change d'image quand elle n'est pas agrandie.
- Le zoom va de 50 % a 400 % de l'image ajustee a son cadre (`PR_IMAGE_VIEWER_MIN_ZOOM`, `PR_IMAGE_VIEWER_MAX_ZOOM`) ; les boutons et les touches passent par 50, 75, 100, 150, 200, 300 et 400 %. Chaque nouvelle image s'affiche entiere.
- Pas de boucle : arrive a la derniere image, « Image suivante » reste focalisable mais `aria-disabled`. « Image 3 sur 3 » dit ou l'on en est, une boucle ramenerait sans prevenir a la premiere.
- Annonces : « Image 2 sur 5 » et le titre a chaque changement d'image, le niveau de zoom apres un bouton ou une touche ; rien pendant la molette ou le pincement.

### Zones sur une image (`PrImageAnnotator`)

Le benevole trace des rectangles sur une image du dossier (une capture fictive, un plan), comme dans Paint, puis donne a chacun une etiquette et un commentaire. L'examinateur voit les memes zones en lecture seule (`readonly`).

```vue
<PrImageAnnotator
  v-model="zones"
  src="/dossier/capture.png"
  alt="Capture d'une conversation de groupe : trois messages moqueurs"
  label="Reperez les messages qui posent probleme"
  :tags="[
    { value: 'mockery', label: 'Moquerie', color: '#c0392b' },
    { value: 'exclusion', label: 'Exclusion', color: '#1f6f8b' },
  ]"
  :max-zones="5"
/>
```

```blade
<pr-image-annotator name="zones" src="{{ $image->url }}" alt="{{ $image->alt }}"
    :tags='@json($tags)' :default-value='@json($zones)'></pr-image-annotator>
{{-- $zones : les zones enregistrees, ou json_decode(old('zones'), true) apres une erreur de validation. --}}
```

- **Valeur** : un tableau de zones `{ id, x, y, width, height, tag?, comment? }`, en **pourcentage de l'image** (0 a 100) : les zones restent au bon endroit a toutes les tailles d'ecran, et se comparent telles quelles aux zones attendues du formateur. Deux decimales. Les zones recues sont verifiees et ramenees dans l'image. `v-model` ou `default-value` ; `name` envoie le tableau en JSON dans un champ cache (`json_decode($request->input('zones'), true)` cote Laravel). Une nouvelle zone a un `id` `zone-...` que l'app peut remplacer par le sien.
- **Tracer** : le bouton « Tracer une zone » (`aria-pressed`) active le mode trace ; glisser sur l'image dessine un rectangle. Le mode reste actif pour en tracer plusieurs, comme l'outil de Paint. `touch-action: none` n'est pose sur l'image que dans ce mode : hors mode, le doigt fait defiler la page. Un trace plus petit que `min-size` (2 % par defaut) ne cree rien.
- **Modifier** : appuyer sur une zone la choisit ; la zone choisie se deplace en la glissant et se redimensionne par ses quatre coins (24 px a la souris, 44 px sur ecran tactile ; autour d'une petite zone, pour que son milieu serve toujours a la deplacer, sauf en mode trace ou elles restent sur les coins pour laisser tracer juste a cote). Au doigt, le premier appui ne fait que choisir la zone, pour ne pas bloquer le defilement. Echap pendant un glisser remet la zone en place. Double clic, Entree ou le bouton « Modifier » de la liste ouvrent l'etiquette (boutons radio, `tags`) et le commentaire dans un popover (toucher a cote ou Echap enregistre ce qui a change, « Annuler » l'abandonne) ; Suppr ou le bouton « Supprimer » la retirent.
- **Clavier** : « Ajouter une zone » cree un carre de 20 % au centre (decale pour les suivants) et lui donne le focus. Chaque zone est un bouton et un arret de Tab, dans l'ordre des numeros : un « roving tabindex » aurait pris les fleches, qui servent ici a deplacer. Sur une zone : fleches = deplacer de 1 %, Maj + fleches = redimensionner (bords droit et bas), Ctrl (ou Cmd) en plus = pas de 10 %, Entree ou Espace = etiquette et commentaire, Suppr ou Retour arriere = supprimer (le focus va a la zone suivante, sinon a la precedente, sinon a « Ajouter une zone »). L'aide est ecrite sous l'image (une autre aide sur ecran tactile) et liee a chaque zone (`aria-describedby`). Les zones ne sortent jamais de l'image.
- **Lisible sans voir l'image** : chaque zone porte un numero (badge) et une bordure, et s'appelle « Zone 2, Moquerie » ; la couleur de l'etiquette n'est jamais seule. La liste sous l'image reprend numero, etiquette et commentaire, avec les boutons Modifier et Supprimer. Annonces polies : zone ajoutee, deplacee ou redimensionnee (une fois les touches relachees, avec la position en %), enregistree, supprimee.
- **Lecture seule** : ni outils ni boutons de liste ; une zone ouvre un popover qui lit son etiquette et son commentaire.
- **En grand** : « Agrandir » (`expandable`, actif par defaut) ouvre l'image et ses zones dans un `PrDialog` `size="full"`, ou tout se modifie de la meme facon. `image-max-height` limite la hauteur de l'image (`32rem`), sa largeur suit ; `width` et `height` gardent sa place avant le chargement.
- `max-zones` : au-dela, « Ajouter » et « Tracer » sont `aria-disabled` et un message dit pourquoi ; le compteur affiche « 3 zones sur 5 ».
- Choix technique : des boutons HTML positionnes en pourcentage sur l'image, plutot qu'un calque SVG. Ils suivent l'image a toutes les tailles sans recalcul ni `viewBox`, prennent le focus, un nom et un contour de focus comme tout bouton, et le numero est du texte de la page (pas de bordure deformee par un `preserveAspectRatio="none"`).
- `draft` et `keep-draft` : voir ci-dessous.
- Pas encore dans le zoom de `PrImageViewer` : l'agrandissement passe par la fenetre plein ecran du composant. Tracer sur une image zoomee et deplacee (calque dans la transformation de la visionneuse) reste a faire.

### Texte pas encore enregistre (`draft`, `keep-draft`)

`PrImageAnnotator`, `PrMediaPlayer` et `PrAnnotatedText` ont un petit formulaire (commentaire, repere) avec « Enregistrer » et « Annuler ». Deux ajouts facultatifs evitent de perdre un texte commence quand l'etape change ou que le temps finit :

- **`@draft`** : au fil de la frappe, la valeur complete telle qu'elle serait une fois le texte enregistre, ou `null` quand il n'y a plus rien en attente (enregistre, annule, composant retire). L'app peut prevenir, ou la mettre dans son champ cache. L'ecouter a l'envoi du formulaire serait trop tard : le champ ne suit qu'au rendu suivant.
- **`keep-draft`** : quand le composant disparait (`v-if`, changement d'etape), le texte commence est ajoute au `v-model` au lieu d'etre perdu. Avec `name` (`PrImageAnnotator`, `PrMediaPlayer`), il est aussi dans le champ cache. A activer en le disant a la personne : son texte est garde sans qu'elle ait appuye sur « Enregistrer ».

```vue
<PrMediaPlayer v-model="markers" title="Mise en situation" src="/scene.webm" allow-markers keep-draft @draft="pending = $event" />
<input type="hidden" name="markers" :value="JSON.stringify(pending ?? markers)">
```

### Video et audio avec reperes (`PrMediaPlayer`)

Un lecteur video ou audio pour les documents d'une etude de cas (mise en situation filmee, message vocal fictif) : sous-titres, transcription a cote et reperes minutes (« a 1:24, signal d'alerte ») que le candidat pose et commente, et que l'examinateur relit.

```blade
<pr-media-player
    title="Mise en situation : dans la cour"
    src="{{ $document->url }}"
    :tracks='@json([['src' => $document->vttUrl, 'srclang' => 'fr', 'label' => 'Francais']])'
    :transcript='@json($document->transcript)'
    allow-markers
    name="markers"
    :default-value='@json(old('markers') ? json_decode(old('markers')) : $answer->markers)'
></pr-media-player>
```

- **Media** : `src` ou `sources` (`[{ src, type }]`, le navigateur prend le premier format qu'il sait lire), `kind` `video` (par defaut) ou `audio`, `poster`, `duration` (en secondes, pour placer les reperes avant le chargement). `title` est obligatoire : il nomme le lecteur et le media. Jamais de lecture automatique ; `preload="metadata"`.
- **Panne et attente** : l'evenement `error` part quand le media ne se charge pas (fichier absent, format non lu, connexion coupee). `show-error` affiche alors « Le media ne se charge pas » avec un bouton « Reessayer », qui reprend au meme endroit ; desactive par defaut, pour une app qui montre deja son propre message. Un indicateur d'attente apparait quand la lecture attend la connexion plus d'une demi-seconde.
- **Sous-titres** (RGAA 4.3) : `tracks`, des fichiers WebVTT (`src`, `srclang`, `label`, `kind` `subtitles` ou `captions`, `default` pour les afficher des le depart). Un bouton « Sous-titres » (`aria-pressed`) les active, une liste choisit la langue s'il y a plusieurs pistes. Une video les affiche elle-meme (avec les reglages de sous-titres de la personne) ; un audio, sans image, ecrit le sous-titre en cours sous les controles. Une video sans `tracks` ou un media sans `transcript` le signale dans la console.
- **Transcription** (RGAA 4.1) : `transcript`, un texte (des paragraphes separes par une ligne vide) ou des passages `[{ start, end?, text, speaker? }]`. Chaque passage commence par un bouton de son temps qui y place la lecture ; le passage en cours est mis en evidence (`aria-current`, sans annonce a chaque changement) et la boite de la transcription, qui defile seule, le garde en vue pendant la lecture (jamais la page, ni pendant qu'on y lit). Une recherche filtre les passages, accents et majuscules ignores (`transcript-search`, actif). A cote de la video a partir de 48rem de large **du composant** ; dessous et repliee derriere « Afficher la transcription » sous 42rem.
- **Controles** : lecture/pause, reculer et avancer de 10 s, barre de position (curseur natif dont la valeur est dite en toutes lettres : « 1 minute 24 secondes sur 3 minutes »), temps ecoule et total (`1:24 / 3:05`, `h:mm:ss` au-dela d'une heure), son coupe et volume (le curseur est masque sous 28rem, les telephones ont leurs touches), vitesse 0,75, 1, 1,25 et 1,5 (`PR_MEDIA_PLAYER_RATES`), plein ecran pour la video (le lecteur entier, controles et reperes compris ; la video seule sur iPhone). Boutons de 44 px.
- **Clavier**, quand le focus est dans le lecteur (et jamais dans un champ de saisie) : Espace ou K lecture/pause, fleches gauche et droite 5 s, haut et bas le volume, M le son, C les sous-titres, F le plein ecran. Espace sur un bouton reste le clic du bouton, les fleches sur un curseur le deplacent. La liste est rappelee sous le lecteur (« Raccourcis clavier ») et dans `aria-keyshortcuts`. Un clic sur l'image lance ou met en pause.
- **Reperes** : `v-model` (ou `default-value`) est la liste `[{ id, time, label?, comment? }]`, renvoyee triee par temps (`sortMediaMarkers`). Avec `allow-markers`, « Poser un repere ici » met en pause (`pause-on-marker`, actif) et ouvre un titre et un commentaire au temps courant ; Entree enregistre, Echap annule, ouvrir un autre repere enregistre celui en cours (`draft` et `keep-draft` : voir ci-dessus). Chaque repere de la liste a un bouton « 1:24 » (lu « Aller a 1 minute 24 secondes »), « Modifier » et « Supprimer » ; il est aussi pose sur la barre de position, en bouton nomme (« Repere a 1 minute 24 secondes : Signal d'alerte »). Ajout, modification et suppression sont annonces poliment, et le focus va toujours quelque part d'utile. `readonly` montre les reperes et leurs commentaires sans les changer (la vue de l'examinateur).
- **Formulaire Blade** : `name` envoie les reperes en JSON dans un champ cache (`[]` sans repere, pour qu'une liste videe soit bien envoyee). Cote serveur : `'markers' => 'required|json'`, puis `json_decode($request->input('markers'), true)`.
- **Telechargement** : desactive par defaut (`downloadable` ajoute un lien « Telecharger le media ») ; le menu contextuel de la video est retire. Le fichier reste accessible a qui cherche son adresse : la protection d'un document se fait cote serveur.
- `play()`, `pause()`, `seek(secondes)` et `media` (l'element) sont exposes par une `ref`. `formatMediaTime` et `spokenMediaTime` donnent les temps ecrits et dits.

Pourquoi des controles Prisme plutot que ceux du navigateur : les controles natifs changent d'un navigateur a l'autre (Firefox ne propose pas le choix des sous-titres d'un audio, Safari pas la vitesse partout), leurs cibles font souvent moins de 44 px, leurs noms suivent la langue du navigateur et non celle de la page, et ils ne savent pas montrer des reperes sur la barre. Les controles de Prisme restent des elements natifs (`button`, `input type="range"`, `select`), tous atteignables au clavier et nommes. Les listes deroulantes de la vitesse et de la langue sont des `select` natifs : elles s'ouvrent aussi en plein ecran, ou un menu ajoute a la page ne s'afficherait pas.

### Lire, preparer et signer un PDF (`@oremis/prisme/pdf`)

Trois composants pour envoyer un document en signature : `PrPdfViewer` affiche un PDF, `PrPdfFieldEditor` y pose des champs par glisser-deposer, `PrPdfFieldFiller` les fait remplir au signataire. Ils vivent dans une entree a part, comme l'editeur : ils importent PDF.js (`npm install pdfjs-dist`), dont les autres apps n'ont pas besoin. Leurs styles sont dans `styles.css`.

PDF.js travaille dans un worker, que le bundler de l'app doit servir. A regler une fois :

```ts
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { configurePrPdf } from '@oremis/prisme/pdf'

configurePrPdf({ workerSrc })
// ou, pour les balises Blade : app.use(Prisme).use(PrismePdf, { workerSrc })
```

`configurePrPdf` prend aussi `wasmUrl`, `standardFontDataUrl` et `cMapUrl`, les adresses (barre finale comprise) des dossiers `wasm/`, `standard_fonts/` et `cmaps/` de `pdfjs-dist`, a copier dans le dossier public de l'app. **Donnez au moins `wasmUrl` si l'app recoit des scans** : certains (JBIG2, JPEG 2000) en ont besoin pour s'afficher.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { PrPdfFieldEditor, type PrPdfField } from '@oremis/prisme/pdf'

const recipients = [
  { value: '12', label: 'Camille MARTIN' },
  { value: '13', label: 'Alex DURAND' },
]
const fields = ref<PrPdfField[]>([])
</script>

<template>
  <PrPdfFieldEditor v-model="fields" src="/documents/7/pdf" :recipients="recipients" label="Convention" />
</template>
```

- **Un champ** : `{ id, type, page, x, y, width, height, recipient?, label?, required? }`. Types : `signature`, `initials`, `date`, `name`, `email`, `text`, `checkbox`. `date`, `name` et `email` sont remplis par l'app a la signature, jamais saisis.
- **Les positions** sont en pourcentage (0 a 100) de la page **telle qu'elle est affichee**, depuis son coin haut gauche : recadree (CropBox) et tournee (`/Rotate`) comme le PDF le demande. `page` commence a 1. Le serveur qui ecrit sur le PDF doit partir de la meme page affichee, sinon les champs d'une page tournee seront mal places.
- **Placer** : glisser un type sur la page (souris ou stylet), ou cliquer ou toucher pour le poser au milieu de la page vue. Au doigt, glisser depuis ces boutons fait defiler la page. Un champ se glisse aussi d'une page a l'autre (les pages defilent pres des bords), et se redimensionne par ses coins. Au clavier : fleches, Maj + fleches (taille), Ctrl (plus vite), Page suivante et precedente, Entree (reglages), Suppr. Les reglages donnent aussi la page et la position en chiffres.
- Un avertissement nomme les signataires sans champ signature (`recipientsWithoutSignature(fields, recipients)` pour bloquer l'envoi). `readonly` montre les champs sans les changer. En Blade, `name` envoie les champs en JSON.

```vue
<PrPdfFieldFiller
  v-model="values"
  src="/signer/abc/pdf"
  :fields="fields"
  recipient="12"
  :recipients="recipients"
  :automatic="{ date: '24/12/2026', name: 'Camille MARTIN' }"
  :saved-signature="pioSignature"
>
  <template #actions="{ complete }">
    <PrButton :disabled="!complete" @click="sign">Signer le document</PrButton>
  </template>
</PrPdfFieldFiller>
```

- `values` : par id de champ, un PNG en data URI (signature, paraphe), un texte, ou `true` (case cochee). Seuls les champs de `recipient` se remplissent, ceux des autres sont montres en gris.
- « Champ suivant » mene au prochain champ obligatoire. La signature, faite une fois, est posee sur chaque autre champ d'un clic, jamais d'elle-meme. La changer la change partout.
- **Le serveur ne croit pas ces valeurs** : il verifie que chaque id est bien un champ du signataire, que les champs obligatoires sont la, que l'image est un vrai PNG, et ecrit lui-meme la date, le nom et l'e-mail.

`PrPdfViewer` seul : `src` (adresse, `File` ou octets), `v-model:page`, `height`, `thumbnails`, evenements `load` (les pages et leurs tailles) et `error` (`password` ou `invalid`), slot `page` pose sur chaque page. Quand l'adresse ne repond pas (reseau coupe, erreur du serveur), un bouton « Reessayer » relance le chargement ; l'evenement reste `error` avec `invalid`, la cause en second. Seules les pages proches de l'ecran sont dessinees. Le texte de la page est selectionnable et lu par les lecteurs d'ecran ; une page scannee, sans texte, le dit.

### Signer (`PrSignaturePad`)

Dessiner (souris, doigt, stylet), ecrire son nom ou importer une photo, dont le papier est retire. Dans l'entree principale, sans PDF.js. La valeur est un PNG en data URI, fond transparent, coupe au trace, 900 x 300 px au plus, `null` sans signature. `modes` choisit les facons et leur ordre : gardez `type` avec `draw`, tout le monde ne peut pas dessiner (WCAG 2.1.1). `name` envoie la valeur dans un formulaire Blade. Le nom ecrit utilise la police Allura de `@oremis/prisme/fonts.css`, telechargee seulement a ce moment ; `font-family` en donne une autre.

### Journal d'evenements (`PrTimeline`)

Une liste d'etapes datees : `items` (`title`, `description`, `datetime` ISO, `icon`, `tone`, `details`), `time-zone`, `seconds`, slot `item`. Le titre dit toujours ce qui s'est passe : la couleur et l'icone ne font que le repeter.

### Tableaux sans cadre (`PrTable variant="borderless"`)

Pour les listes d'un tableau de bord, posees directement sur une carte ou sur la page : ni cadre ni bandeau d'en-tete, des en-tetes en gris, un trait leger entre les lignes (pas sous la derniere), la ligne survolee mise en avant. `variant="default"` garde le tableau encadre.

```vue
<PrTable variant="borderless">...</PrTable>
```

En Blade : `<table is="vue:pr-table" variant="borderless">`.

### Sidebar sur telephone (`mobile`)

Sous 780 px (48.75em : le seuil suit la taille de texte reglee dans le navigateur), `PrSidebar` devient une colonne d'icones de 70 px, avec en haut un bouton « Menu » qui l'ouvre avec les noms. Toucher une entree qui a des sous-items ouvre le menu sur ces sous-items.

`mobile="drawer"` cache la colonne : la page prend toute la largeur, et `PrNavbar` affiche tout seul un bouton « Menu » devant le logo, meme quand `<pr-navbar>` et `<pr-sidebar>` n'ont aucun parent Prisme commun (page Blade). Il faut donc une `PrNavbar` sur la page. Rien ne change sur ordinateur.

```blade
<pr-sidebar mobile="drawer">...</pr-sidebar>

{{-- Squelette de chargement : pas de colonne sur telephone non plus --}}
<div class="pr-sk-page__sidebar pr-sk-page__sidebar--drawer" aria-hidden="true">...</div>
```

Sans `drawer`, le squelette garde sur telephone la place du bouton « Menu », pour que les icones ne descendent pas quand la page est prete. Un menu avec `:collapsible="false"` n'a pas ce bouton : ajoutez `pr-sk-page__sidebar--no-menu-button` au squelette.

### Tableaux en cartes sur telephone (`PrTable stacked`)

Un tableau plus large que son cadre s'estompe du cote ou des colonnes sont cachees. Avec `stacked`, il devient une carte par ligne quand il a moins de 48rem de large : les boutons d'une ligne restent toujours visibles. `data-label` sur une cellule affiche le nom de sa colonne dans la carte. Pas de lien ni de bouton dans l'en-tete, qui n'est alors lu que par les lecteurs d'ecran.

```html
<table is="vue:pr-table" caption="Certificats" stacked>
  ...
  <td data-label="Statut">...</td>
```

`min-width="36rem"` garde des colonnes lisibles autrement : sous cette largeur, le tableau defile de cote dans son cadre au lieu d'ecraser ses colonnes. Utile surtout pour un tableau a colonnes fixes (`table-layout: fixed`). Sans effet sur les cartes de `stacked`.

### Tableau pagine par le serveur (`PrDataTable server-side`)

Filtrer ou trier ramene aussi a la page 1 : une seule action peut changer deux valeurs. Un seul `watch` sur les quatre valeurs suffit, et ne fait qu'une requete par action (un appel dans chaque evenement en ferait deux). Quand c'est l'app qui change le tri, le filtre ou la taille de page (vue enregistree, bouton Retour), le tableau garde la page donnee par l'app : remettre `page` a 1 si besoin.

```vue
<script setup lang="ts">
const page = ref(1)
const pageSize = ref(15)
const sort = ref<PrDataTableSort | null>(null)
const filter = ref('')

watch([page, pageSize, sort, filter], load, { immediate: true })
</script>

<template>
  <PrDataTable
    v-model:page="page" v-model:page-size="pageSize" v-model:sort="sort" v-model:filter="filter"
    server-side :rows="rows" :total-rows="totalRows" :loading="loading" :columns="columns" caption="Bénévoles"
  />
</template>
```

Quand la page change et que le haut du tableau est hors de l'ecran, le tableau remonte a sa premiere ligne (sauf au clavier : le bouton qui a le focus reste visible). `keep-scroll-position` l'empeche.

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
- `PrSortableList` : `move-buttons` (actif par defaut), des boutons « Monter » / « Descendre » pour deplacer un element d'un seul clic, sans glisser (WCAG 2.5.7). Dans une liste de moins de 18rem de large (telephone, liste dans une liste), la poignee et ces boutons passent au-dessus du contenu, qui prend toute la largeur.
- `PrFileUpload` : `hide-rejected`, pour masquer la liste des fichiers refuses quand l'app les affiche elle-meme. `sortable` pour changer l'ordre des fichiers sans glisser, et le slot `file` pour un texte alternatif par image (voir plus haut).

**Mode contraste eleve (Windows)** : les etats portes par un fond (interrupteur, choix d'un groupe de boutons, onglet actif, page courante, jour choisi, barre de progression, entree active de la sidebar) prennent les couleurs systeme (`src/styles/forced-colors.css`).

**Tests** : chaque story passe axe (WCAG 2.0 a 2.2 A et AA, dont `target-size`, et les bonnes pratiques) en theme clair et en theme sombre (`npm run test`).

### Largeur des fenetres et des volets (`size`)

`PrDialog` et `PrSheet` prennent `size="sm" | "md" | "lg" | "xl"` (`md` par defaut, leur largeur d'avant). Une fenetre : 24, 34, 48 ou 64rem, par exemple `lg` pour un formulaire avec un exemple ou un tableau, `xl` pour agrandir une image. `PrDialog` prend aussi `size="full"` : tout l'ecran d'un telephone (100dvh, sans marge ni coins arrondis), presque tout celui d'un ordinateur (une marge de `--pr-space-4`), pour regarder un document de pres ; le corps defile toujours. Un volet lateral : 20, 26, 36 ou 48rem, par exemple `lg` pour un formulaire avec un editeur de texte riche ; en haut ou en bas, `size` regle sa hauteur. Les deux restent dans l'ecran sur mobile.

### Fermer une fenetre en cliquant a cote

Un clic ou un appui a cote d'un `PrDialog` le ferme tant que rien n'y a ete modifie. Des que la personne a change un champ (texte, case, liste, signature..., aussi dans un `PrPopover` ouvert depuis la fenetre), il reste ouvert : la croix, Echap et vos boutons le ferment toujours. Une app qui ecoute `@interact-outside` sur le `PrDialog` decide elle-meme : `event.preventDefault()` garde la fenetre ouverte, un ecouteur vide (`@interact-outside="() => {}"`) la laisse se fermer comme avant, par exemple pour demander une confirmation dans `@update:open`. Une fois le `<form>` envoye et remplace par un message sans champ (« Copie envoyee »), le clic a cote ferme de nouveau ; sans `<form>`, ajoutez l'ecouteur vide. Ne comptent pas comme une modification : l'ordre d'un `PrSortableList`, une mise en forme seule dans `PrRichTextEditor` sans `name`, les zones de `PrImageAnnotator` et les champs poses dans `PrPdfFieldEditor`. `PrSheet` se ferme toujours au clic a cote.

### Focus a l'ouverture d'une fenetre

Un `PrDialog` place le focus sur le champ marque `autofocus`, sinon sur son premier champ, jamais sur un bouton comme « Supprimer ». Dans un `PrRadioGroup` ou un `PrToggleGroup`, il va sur le choix coche, sinon sur le premier. Sur un ecran tactile, c'est la fenetre elle-meme qui le recoit, pour que le clavier ne s'ouvre pas tout seul. Sans champ, ou si le premier est plus bas que la partie visible, il va sur la croix (un champ marque `autofocus`, lui, est amene a l'ecran). Pour choisir vous-meme, ecoutez `@open-auto-focus` et appelez `event.preventDefault()`. `PrSheet` et `PrAlertDialog` transmettent aussi `class` et les evenements (`@interact-outside`, `@escape-key-down`, `@close-auto-focus`...).

### Superposition des couches (`--pr-z-*`)

Chaque couche a son niveau, quel que soit l'ordre d'ouverture ou l'ordre du DOM : un volet (`PrSheet`, le menu de `PrNavbarMenu`, le dossier de `PrWorkspace` sur petit ecran) passe sous une fenetre (`PrDialog`), qui passe sous une confirmation (`PrAlertDialog`) ; les menus d'un `PrSelect` ou d'un `PrCombobox`, les `PrDropdownMenu`, `PrPopover`, `PrTooltip` et `PrHoverCard` passent au-dessus de tout ce qui les ouvre, et les toasts au-dessus de tout. La navbar (50), la sidebar (40) et `PrFab` (60) restent dessous.

| Token | Valeur | Couche |
| --- | --- | --- |
| `--pr-z-sheet-overlay`, `--pr-z-sheet` | 70, 75 | `PrSheet` |
| `--pr-z-dialog-overlay`, `--pr-z-dialog` | 80, 85 | `PrDialog` |
| `--pr-z-alert-dialog-overlay`, `--pr-z-alert-dialog` | 88, 90 | `PrAlertDialog` |
| `--pr-z-floating` | 95 | menus, popovers, infobulles |
| `--pr-z-toast` | 100 | toasts |

Une app qui a sa propre couche (un bandeau fixe, un lecteur flottant) se place par rapport a ces tokens, par exemple `z-index: calc(var(--pr-z-dialog) - 1)`. Un volet ouvert depuis une fenetre reste dessous : ouvrez plutot une autre fenetre, ou remplacez la premiere.

### Un dossier a cote du travail (`PrWorkspace`)

Deux volets cote a cote, chacun avec son propre defilement : le dossier a consulter (slot `reference` : documents en onglets, textes, images) et le travail a rendre (slot par defaut). Pour une etude de cas, ou pour sa correction (la copie a gauche, la grille a droite). `PrSplit` ne convient pas ici : c'est une mise en page de page vitrine, sans defilement separe.

```blade
<pr-workspace reference-label="Dossier documentaire" main-label="Vos reponses" :count="3" ratio="5/7">
    <template #reference>
        <pr-tabs :tabs="@js($documents)" aria-label="Documents du dossier">...</pr-tabs>
    </template>
    <form method="POST" action="{{ route('epreuves.rendre', $epreuve) }}">...</form>
</pr-workspace>
```

- **Hauteur** : celle de l'ecran sous la navbar de `PrAppShell`, moins une petite marge ; les volets restent colles sous la navbar quand la page defile (titre de l'epreuve au-dessus, par exemple). `offset` donne la hauteur de ce qui reste fixe en haut (`var(--pr-navbar-height)` par defaut, `0px` sans navbar) ; `height`, ou la variable CSS `--pr-workspace-height`, fixe la hauteur elle-meme.
- **Proportions** : `ratio` `5/7` (par defaut, le travail plus large), `1/1` ou `7/5`, la part du dossier d'abord. `min-pane-width` (`18rem`) est la largeur minimale de chaque volet. `framed` (actif) pose chaque volet sur une surface blanche bordee.
- **Cote du dossier** : `reference-side="start"` (a gauche, par defaut) ou `end`. L'ordre du DOM suit le cote : la tabulation va toujours de gauche a droite, comme la lecture (RGAA 12.8). Avec le dossier a gauche, le clavier atteint le dossier avant les questions.
- **Redimensionner** : `resizable` (desactive par defaut) ajoute un separateur (`role="separator"`, `aria-valuenow` en % de la largeur du dossier, de 20 a 80) : glisser au pointeur, fleches gauche et droite par pas de 5 %, Debut et Fin pour les limites. `storage-key` garde la largeur choisie dans le navigateur (`localStorage`). Un geste de glisser a toujours son equivalent au clavier (WCAG 2.5.7) ; la zone du separateur fait 24 px de large (2.5.8).
- **Petit ecran** : sous `breakpoint` (720 px par defaut) **de largeur du composant**, pas de l'ecran (dans `PrAppShell`, la sidebar ouverte prend 280 px), seul le travail s'affiche. Ce seuil vaut pour un texte de taille normale et grandit avec la taille de texte choisie dans le navigateur (1080 px a 150 %). Un bouton « Voir le dossier » (`open-label`, avec `count` : une pastille et « 3 documents » pour les lecteurs d'ecran) reste colle en bas de l'ecran tant que le composant est visible, et prend sa propre place apres le travail : il ne cache jamais la fin du formulaire, et la page s'arrete au-dessus de lui quand un champ prend le focus (`scroll-padding-bottom`). Il ouvre le dossier dans un `PrSheet` (`sheet-side`, `bottom` par defaut ; `sheet-size`, `xl` par defaut, jamais plus haut que l'ecran) ; a la fermeture, le focus revient au bouton sans faire defiler la page, et le panneau rouvre la ou la lecture s'etait arretee. `v-model:open` pilote le panneau ; `layout="columns"` ou `"single"` force une disposition.
- **Un seul rendu du dossier** : le contenu du slot `reference` est monte une fois, puis deplace (`Teleport`) entre son volet et le panneau ouvert. L'onglet choisi, le defilement d'un texte ou une image agrandie sont gardes d'un affichage a l'autre, et quand la fenetre change de largeur. Un `iframe` (lecteur PDF) est recharge a chaque deplacement : le navigateur ne sait pas deplacer un `iframe` sans le recharger.
- **Accessibilite** : chaque volet est une region nommee (`<section aria-label>`, `reference-label` « Dossier » et `main-label` « Travail » par defaut), pas un `<aside>` ni un second `<main>` : le composant se place dans le `<main>` de `PrAppShell`. Cote a cote, chaque volet prend le focus (`tabindex="0"`, anneau visible) pour defiler aux fleches meme sans lien ni champ. Quand la disposition change sous le focus, il n'est jamais perdu (du volet cache vers le bouton, du panneau ferme vers le volet). Aucun defilement horizontal a 320 px ; avec moins d'animations, le panneau s'ouvre sans glisser.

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
  - **Mobile** : sous 780 px, la barre reste sur une ligne. Le slot `nav` et les actions (slot par defaut ou `actions`) passent dans un menu (`PrNavbarMenu`, bouton « Menu ») ; le slot `user` (theme, « Quitter vite ») reste dans la barre. Sous 400 px, le titre n'est plus lu que par les lecteurs d'ecran. Ces seuils suivent la taille du texte reglee dans le navigateur (780 px avec un texte normal, plus avec un texte agrandi). `menu-until="tablet"` garde le menu jusqu'a 1024 px, pour une barre dont les liens passeraient sur deux lignes sur une tablette. Une barre plus haute que 30 % de la fenetre ne suit plus le defilement. `:mobile-menu="false"` garde l'ancien comportement (navigation sur sa propre ligne).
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

- `PrQuickExit` : bouton « Quitter vite ». Il remplace la page par une page neutre (`href`, une recherche meteo par defaut) sans possibilite de revenir avec Precedent ; deux appuis sur Echap en moins d'une seconde font la meme chose, un troisieme si le deuxieme vient de fermer une fenetre ou une liste (`:shortcut="false"` pour le desactiver). A mettre sur toute page lue par une victime.
- `PrEmergencyContacts` : numeros d'urgence cliquables (15, 112, 3114, 119, 3018, 114 par SMS). La liste vient des messages (`emergencyContacts.contacts`) : une seule a tenir a jour.

### Chat

**Experimental** : `PrChatThread`, `PrChatMessage`, `PrChatComposer`, `PrChatWindow` et `PrTypingIndicator` ne servent encore dans aucune app en ligne (OREMIS Chat a ses propres composants). Ils peuvent changer dans une version mineure.

De quoi assembler une discussion : `PrChatThread` (fil des messages, annonce poliment les nouveaux et descend tout seul sauf si on est remonte lire), `PrChatMessage` (`author="self"`, `other` ou `system`), `PrTypingIndicator`, `PrChatComposer` (`@send`, `multiline` : Entree envoie, Maj+Entree va a la ligne), `PrChatWindow` (le cadre : avatar, nom, disponibilite, actions, puis le fil et la saisie) et `PrFab` (bouton rond flottant qui ouvre la fenetre). `PrStatusDot` affiche une disponibilite (« Des benevoles vous repondent ») et `PrVisuallyHidden` un texte reserve aux lecteurs d'ecran.

## Laravel Blade

Dans une application Laravel avec Vite, Prisme peut etre monte dans une vue Blade via une petite application Vue.

1. Installez le package dans l'application Laravel (`@next` : voir [Usage](#usage)).

```bash
npm install @oremis/prisme@next
```

2. Dans la configuration Vite que l'app a deja (`vite.config.js` ou `vite.config.ts`), ajoutez cet alias et gardez le reste. Ne creez pas un second fichier : Vite lit `vite.config.js` en premier et ignore l'autre.

```ts
resolve: {
  alias: { vue: 'vue/dist/vue.esm-bundler.js' },
},
```

Sans cet alias, la page reste vide : par defaut, Vite prend une version de Vue qui ne sait pas lire les balises `<pr-button>` d'une page Blade, ni un `template` ecrit en texte. La console ne le dit qu'en developpement (`npm run dev`) : « runtime compilation is not supported ». Une SPA faite seulement de fichiers `.vue` n'en a pas besoin.

Pour ecrire vos propres fichiers `.vue`, lancez `npm install -D @vitejs/plugin-vue`, puis ajoutez `vue()` aux `plugins` deja presents.

3. Importez les polices et les styles, puis montez Vue dans `resources/js/app.ts`.

```ts
import { createApp } from 'vue'
import { PrButton } from '@oremis/prisme'
import '@oremis/prisme/fonts.css'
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

4. Ajoutez le point de montage dans une vue Blade.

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
import '@oremis/prisme/fonts.css'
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
import '@oremis/prisme/fonts.css'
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

Formes disponibles : `pr-sk--text`, `title`, `label`, `field`, `textarea`, `button`, `switch`, `icon`, `block`, `circle`, alignees par `pr-sk-stack` (en colonne) et `pr-sk-row` (en ligne). `.pr-sk-page` ne s'affiche que juste apres un `#app[v-cloak]`, et disparait au montage de Vue. Sans sidebar, `pr-sk-page__content--centered` centre le contenu. L'animation s'arrete pour les personnes qui reduisent les animations. `prSkeletonFor` reprend les memes classes pour les composants charges a la demande : champs, groupes de choix, depot de fichier, carte et declencheurs de dialogue. Les composants dont la hauteur depend de leur contenu (tableau, onglets) n'en ont pas, une hauteur fausse ferait sauter la page autrement.

`prSkeletonFor` ne connait que les composants de Prisme : pour un composant de l'app, il renvoie `undefined`, donc rien ne s'affiche. `prSkeletonBlock(hauteur)` dessine un bloc gris de la hauteur donnee ; choisissez celle du composant quand il a peu de contenu :

```ts
import { prSkeletonBlock } from '@oremis/prisme/blade'

app.component('SigningForm', defineAsyncComponent({
  loader: () => import('./components/SigningForm.vue'),
  loadingComponent: prSkeletonBlock('16rem'),
  delay: 150,
}))
```

#### Quand un fichier ne se charge pas

**Un composant** charge a la demande dont le fichier n'arrive pas (connexion coupee, onglet ouvert avant un deploiement) est redemande deux fois (apres 0,5 s puis 2 s). Ensuite, « Pole » ne s'est pas chargé. s'affiche a sa place, avec un bouton « Réessayer » ; il revient aussi tout seul avec le reseau, avec ses props et ses slots, sans recharger la page. Si le nouvel essai echoue, un bouton « Recharger la page » previent que la saisie non enregistree sera effacee. Une boite de dialogue fermee ou un toast, invisibles, n'affichent rien. `registerPrisme(app, { onLoadError: (name, error) => ... })` previent l'app (journal d'erreurs, detection d'une nouvelle version).

**Le script de l'app** lui-meme : sans lui, `v-cloak` n'est jamais retire et la page reste cachee, ou sur son squelette. `getPrLoadFailedScript()` fournit un petit script, facultatif, qui affiche alors un message et un bouton pour recharger : des que le script de l'app echoue, sinon apres 15 s. Si Vue demarre plus tard, le message disparait. Comme les styles du squelette, ecrivez-le dans une vue Blade a l'installation, avec le nonce si l'app a une CSP :

```js
// scripts/generate-prisme.mjs
import { getPrLoadFailedScript } from '@oremis/prisme'

writeFileSync('resources/views/partials/prisme-load-failed.blade.php', `<script nonce="{{ Vite::cspNonce() }}">${getPrLoadFailedScript()}</script>\n`)
```

```blade
<head>
    @include('partials.prisme-load-failed') {{-- avant @vite --}}
    @vite(...)
</head>
```

Options : `appId` (`app`), `timeout` (15000), `message`, `reloadLabel`, `ignore` (selecteur des scripts dont l'echec ne compte pas, par defaut la bulle de chat OREMIS).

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

- **`prefetch`** (`'prerender'` par defaut) : quand le pointeur reste sur un lien, le navigateur charge deja la page, et avec `'prerender'` monte meme Vue en arriere-plan : au clic, elle s'affiche tout de suite. `'prefetch'` telecharge seulement le HTML, `false` desactive. Chrome et Edge uniquement (Speculation Rules), les autres navigateurs l'ignorent. Avec la navigation sans rechargement (par defaut, voir plus bas), le survol precharge la page dans tous les navigateurs, sans Speculation Rules. Desactive avec Save-Data.
- **`preload`** (`'idle'` par defaut) : quand la page n'a plus rien a faire, les composants charges a la demande sont telecharges un par un, pour que les pages suivantes les trouvent en cache, sans squelette. Une liste (`preload: ['PrSelect', 'PrDialog']`) ne telecharge que ces composants-la, `false` aucun. Desactive avec Save-Data.
- **`transitions`** (`false` par defaut) : avec `true`, la navbar et la sidebar restent immobiles, seul le contenu fait un fondu (View Transitions entre documents). Uniquement quand la nouvelle page est deja montee, et jamais avec « reduire les animations ».
- **`measure`** (`true` par defaut) : la mesure `prisme:mount` (du debut de la navigation au montage de Vue) apparait dans l'onglet Performance des devtools et en `console.debug` (niveau « Verbose »).

Ne sont jamais precharges : les liens vers un autre site, ceux qui ont `download` ou une `target`, ceux dont l'adresse contient `logout`, ceux qui donnent un fichier (adresse terminee par `/download`, `/telecharger`, `/export`, `/pdf` ou une extension comme `.pdf`, `.zip`, `.csv`), et ceux qui portent `data-no-prefetch`. Le prechargement envoie une vraie requete GET, avec l'en-tete `Purpose: prefetch` pendant la navigation sans rechargement (`$request->prefetch()` dans Laravel) : un lien qui modifie quelque chose en GET (a eviter) doit porter `data-no-prefetch`.

#### Navigation sans rechargement (`navigation: 'swap'`, par defaut)

Par defaut, un clic sur un lien ou l'envoi d'un formulaire ne recharge plus la page, dans tous les navigateurs. Prisme recupere la page suivante (le serveur renvoie toujours sa page Blade complete) et remplace seulement le contenu de `#app` : la navbar et la sidebar restent en place avec leur etat (sidebar repliee, defilement), leurs props sont mises a jour (element actif, badges), et le contenu (`.pr-shell-grid__content`, sinon tout `#app`) est reconstruit. Le titre, l'adresse, le token CSRF, les boutons Precedent/Suivant et le defilement suivent (chaque page se rouvre la ou elle etait lue, aussi apres un rechargement ou au retour d'une page chargee en entier) ; le focus passe au contenu et les lecteurs d'ecran entendent le titre de la nouvelle page. Le survol d'un lien precharge la page (sans Speculation Rules, inutiles ici), et sur un ecran tactile, le contact du doigt immobile sur le lien (100 ms), juste avant le clic ; un doigt qui bouge pour faire defiler la page ne charge rien.

Sur un site public, le `<head>` suit aussi : la description, l'adresse canonique, la regle `robots`, les cartes de partage (`og:*`, `twitter:*`, `article:*`) et les donnees structurees (`<script type="application/ld+json">`) de la nouvelle page remplacent celles de l'ancienne. Ces blocs de donnees, differents sur chaque page, et le contenu des `<noscript>` n'empechent pas la navigation sans rechargement.

Rien a changer dans les controleurs ni dans les vues. La page se recharge normalement :

- si la page suivante apporte un script ou une feuille de style que la page actuelle n'a pas (`@push('scripts')`, carte, editeur...) ;
- si la reponse n'est pas du HTML (un export), vient d'un autre site (session expiree renvoyee au SSO) ou n'arrive pas (hors ligne, la page reste en place avec un message) ;
- pour les liens `download`, `target`, `logout`, ou marques `data-prisme-reload` (sur le lien ou un parent) ;
- pour les liens et les formulaires GET dont l'adresse finit comme celle d'un fichier (`/download`, `/telecharger`, `/export`, `/pdf`, `.pdf`, `.zip`, `.csv`...).

Un lien vers un fichier dont l'adresse ne le dit pas doit porter `download` ou `data-prisme-reload` : sinon le serveur prepare le fichier deux fois, une pour Prisme et une pour le navigateur.

Un lien dans un texte en cours d'edition (`contenteditable`) n'est jamais suivi : le clic place le curseur.

Les formulaires sont envoyes de la meme facon, sans rechargement : Prisme envoie les memes champs que le navigateur (bouton clique, token CSRF, fichiers, `@method('DELETE')` compris) et affiche la page vers laquelle le serveur redirige. Apres un succes, la page suivante avec son message flash ; apres une validation ratee, la meme page avec les erreurs et les anciennes valeurs, sans nouvelle entree dans l'historique, le defilement garde et le focus sur le premier champ en erreur (`aria-invalid`, ou le premier controle d'un groupe en erreur). Un formulaire `GET` (recherche, filtres) se comporte comme un lien vers son adresse. Un double clic n'envoie le formulaire qu'une fois, meme quand le navigateur met du temps a charger la page suivante. Pendant l'envoi, le formulaire porte `aria-busy` et le bouton clique `aria-disabled` et `data-prisme-submitting` : au-dela de 150 ms, un `PrButton` affiche le meme indicateur qu'avec `loading` (un autre bouton, seulement le curseur d'attente).

**Message de succes hors de l'ecran** : quand le serveur revient sur la meme page, le defilement est garde, donc un message affiche en haut ne se voit pas depuis le bas d'un long formulaire. Marquez-le `data-prisme-focus` : apres un envoi, Prisme l'amene a l'ecran et lui donne le focus (sauf si un champ est en erreur, qui passe avant). Mettez l'attribut sur un element HTML autour du composant, qui peut etre encore en chargement. Inutile avec un toast. L'ancre d'une redirection (`->withFragment('...')`) n'est pas suivie apres un envoi : le navigateur ne la donne pas a Prisme.

```blade
@if (session('status'))
    <div data-prisme-focus><pr-alert variant="success"><x-text :value="session('status')" /></pr-alert></div>
@endif
```

Un formulaire n'est jamais envoye deux fois. Quand sa reponse ne peut pas remplacer le contenu :

- un fichier (un export) est telecharge, la page reste en place ;
- une redirection vers une page d'une autre mise en page est suivie normalement (vers un autre site : voir plus bas) ;
- une page d'une autre mise en page, renvoyee par le formulaire lui-meme, est affichee telle quelle.

**Apres une erreur, la page et le formulaire rempli restent en place**, avec un message au-dessus (`role="alert"`) au lieu de la page d'erreur :

- 403, 409, 413, 429 et les autres refus : le texte de la page d'erreur du serveur (`abort(403, 'Cet arrêté est signé.')`), sans son menu ni ses boutons. Un texte par defaut de Laravel ou du serveur web (« Forbidden », « Interdit », « 413 Request Entity Too Large ») est remplace par une phrase plus claire ;
- 500 et suivantes : « Vérifiez si l'envoi a été pris en compte avant de recommencer », car le serveur a pu enregistrer avant d'echouer. Un lien ouvre la page d'erreur dans un nouvel onglet (celle de Laravel en developpement) ;
- 419 : Prisme redemande la page et donne un nouveau token CSRF au formulaire, la personne n'a plus qu'a renvoyer. Si sa session est finie, un lien ouvre la connexion dans un nouvel onglet, et le token est renouvele a son retour ;
- le formulaire est accepte mais la page vers laquelle le serveur redirige repond par une erreur (404 apres une suppression suivie de `back()`) : le message dit que l'envoi est parti, invite a verifier avant de recommencer, et un lien ouvre cette page dans un nouvel onglet ;
- hors ligne (`navigator.onLine`) : rien n'est envoye, le message le dit.

**Session finie sans 419** : Laravel 13 accepte un envoi du meme site sans verifier le token (`Sec-Fetch-Site`). Une session finie ne donne donc pas de 419, mais une redirection vers la connexion, que rien ne distingue d'un envoi reussi.

- Page de connexion **dans l'app** (`/login`, « Vous etes deconnecte ») : marquez-la `data-prisme-signed-out`, sur un element HTML de son contenu. Un formulaire qui y mene est alors traite comme une session finie : il reste rempli, avec le lien de connexion. Sans la marque, la page de connexion s'affiche et la saisie est perdue. Le formulaire de connexion lui-meme n'est pas concerne, ni ceux dont l'adresse contient `logout`. Un autre formulaire qui deconnecte volontairement (supprimer son compte) doit porter `data-prisme-reload`.
- Redirection **directe vers un SSO d'un autre site** : rien a faire. Prisme redemande la page du formulaire ; si elle redirige elle aussi, la session est finie et le formulaire reste rempli.

```blade
@section('content')
    <div data-prisme-signed-out>
        ...
    </div>
@endsection
```

`prisme:submit-failed` donne alors `status: 419`, comme pour une page expiree.

Une 422 qui rend le formulaire avec ses erreurs s'affiche comme une validation ratee. `data-prisme-reload` garde la page d'erreur du navigateur. Les textes sont dans `messages.navigation`.

**A verifier dans chaque app en passant a cette version** : la page n'etant plus remplacee apres une erreur, un composant qui bloque lui-meme son bouton a l'envoi (`@submit="sending = true"` avec `:loading="sending"`) doit le liberer, sinon il reste bloque pour de bon. Le plus simple est de retirer cet etat, Prisme montre deja le bouton occupe. Sinon :

```ts
const release = () => { sending.value = false }
onMounted(() => document.addEventListener('prisme:submit-failed', release))
onBeforeUnmount(() => document.removeEventListener('prisme:submit-failed', release))
```

Seule exception a l'envoi unique : si la reponse n'arrive pas alors que le reseau est la (le plus souvent une redirection vers un autre site, que le navigateur refuse de lire) et que la page du formulaire s'ouvre toujours, le navigateur renvoie lui-meme le formulaire. Un formulaire qui redirige vers un autre site (connexion OAuth, paiement) doit donc porter `data-prisme-reload`, sinon son action s'execute deux fois.

Le navigateur garde l'envoi des formulaires deja geres par l'app (`@submit.prevent`, un `onsubmit="return confirm(...)"` refuse), de ceux qui ont une `target`, qui vont vers un autre site ou vers une adresse contenant `logout`, et de ceux marques `data-prisme-reload` (sur le formulaire, un parent ou le bouton).

Un script de l'app qui agit sur la page a son chargement (`DOMContentLoaded`, `querySelector` apres le montage) ne se relance pas quand la page change : chargez-le avec `@push('scripts')` (la page se recharge alors normalement) ou marquez ses liens `data-prisme-reload`.

##### Modifications non enregistrees (`usePrUnsavedGuard`)

`beforeunload` seul ne suffit pas : sans rechargement, le navigateur ne quitte pas la page et ne demande rien. Dans un composant qui a quelque chose a perdre :

```ts
import { usePrUnsavedGuard } from '@oremis/prisme/composables/usePrUnsavedGuard'

const { allowLeaving } = usePrUnsavedGuard(isDirty) // ref ou fonction
```

Tant que `isDirty` est vrai, la question est posee avant de suivre un lien, un formulaire GET, Precedent ou Suivant, et par le navigateur si l'onglet se ferme. Un refus garde la page et son adresse. Quand le formulaire protege est lui-meme envoye, appelez `allowLeaving()` (`@submit="allowLeaving"`) ; la personne peut toucher ou faire defiler la page pendant l'envoi sans qu'aucune question soit posee, et la protection revient des qu'elle reprend sa saisie, ou si l'envoi echoue. L'envoi d'un **autre** formulaire POST de la page n'est pas intercepte. Une app qui a deja sa propre protection garde l'une ou l'autre, pas les deux sur la meme page : la question serait posee deux fois.

Le composable repose sur des evenements de `document`, utilisables directement :

- `prisme:before-navigate` (`detail: { url, type }`, `type` valant `link`, `form` ou `history`) : avant tout changement de page, `preventDefault()` l'annule ;
- `prisme:navigated` (`detail: { url }`) : la nouvelle page est affichee (statistiques, scripts a relancer) ;
- `prisme:submit-failed` (`detail: { form, status, redirected }`) : un formulaire n'a pas abouti, la page reste. `redirected` vaut `true` quand le formulaire a ete accepte et que l'erreur vient de la page suivante : il est sans doute enregistre.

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

`usePrTheme()` n'applique le theme qu'au montage de Vue, en Blade comme dans une SPA. Le HTML est deja affiche par le navigateur avant que le bundle Vue ne s'execute : sans intervention, la page s'affiche brievement dans le theme par defaut avant de basculer vers le theme reellement choisi (sombre par ex.).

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

**Dans une SPA** (Vite, sans Blade), le flash existe aussi : la page garde le theme du systeme jusqu'au demarrage de Vue. Un petit plugin ecrit le meme script dans le `<head>` de `index.html`, au build comme en developpement :

```ts
// vite.config.ts (ou vite.config.js)
import { getPrThemeInitScript } from '@oremis/prisme/composables/usePrTheme'

const prismeThemeInit = {
  name: 'prisme-theme-init',
  transformIndexHtml: () => [{ tag: 'script', children: getPrThemeInitScript() }],
}

export default defineConfig({
  plugins: [vue(), prismeThemeInit],
})
```

Avec une CSP qui interdit les scripts en ligne, le nonce va sur la balise : `<script nonce="{{ Vite::cspNonce() }}">` en Blade, l'option `html.cspNonce` de Vite dans une SPA (Vite l'ajoute a ce script aussi). Sinon, servez-le en fichier, comme ci-dessus.

Un theme choisi dans un onglet s'applique tout seul aux autres onglets ouverts de la meme app.

### Isoler Prisme dans une page qui utilise un autre framework CSS (Bootstrap, etc.)

`@oremis/prisme/styles.css` est prevue pour une page entierement en Prisme. Ses classes ne genent personne (utilitaires prefixes `pr:` depuis la 0.18, classes `pr-*`), mais quelques regles touchent toute la page : le fond, la couleur, la police et la marge du `body`, `box-sizing`, la forme des coins et, quand rien d'autre ne les regle, la police des champs, la bordure et le fond des boutons. Dans une page Blade qui a deja un autre framework CSS (Bootstrap par exemple), elles changent des elements sans rapport avec Prisme.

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

`mountPrismeIsolated()` renvoie `{ app, shadowRoot, portalTarget, unmount }` si vous avez besoin d'aller plus loin (demonter le composant, inspecter le shadow root, etc.). Les parties flottantes des composants (menus de `PrSelect` et `PrDropdownMenu`, `PrDialog`, `PrPopover`, `PrTooltip`...) sont teleportees dans `portalTarget`, a l'interieur du shadow root, et gardent donc les styles de Prisme. Elles le sont par le `teleportTo` du `ConfigProvider` de reka-ui, qui enveloppe le composant. Apres `unmount()`, le shadow root est vide et le meme element peut servir a un nouveau montage.

#### Taille du texte

Les reglages de texte de la page (majuscules, espacement, alignement, taille du `body`...) n'entrent pas dans le composant quand `styles` contient `styles.css` (avec `tokens.css` seul, ils entrent : voir [Les variables seules](#les-variables-seules-tokenscss)). Une exception : l'unite `rem` suit toujours la taille de texte de la balise `<html>` de la page, meme dans un shadow root. Les tailles et espacements de Prisme sont en `rem` : sur une page qui ecrit `html { font-size: 62.5% }`, ils retrecissent d'autant (un texte de 14 px passe a 8,75 px). Verifiez ce reglage avant d'installer le composant sur un site. Si vous ne pouvez pas le changer, redonnez aux tokens concernes une taille fixe dans `styles`, apres le CSS de Prisme (`:host { --pr-font-size-sm: 14px; }`), en sachant que des `px` ne suivent plus la taille de texte choisie par le lecteur dans son navigateur.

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
- ce qu'exportent `@oremis/prisme`, `@oremis/prisme/blade`, `@oremis/prisme/editor`, `@oremis/prisme/pdf` et `@oremis/prisme/registry` ;
- les chemins `@oremis/prisme/components/<categorie>/<Nom>` (`atoms/Button`, `molecules/Toast`...), stables meme si un composant change de categorie ;
- les props, evenements, slots et balises Blade (`<pr-xxx>`) documentes, les variables CSS `--pr-*` et les [classes stables](#classes-stables).

Les composants annonces « experimentaux » ([Chat](#chat)) ne sont pas couverts : ils peuvent changer dans une version mineure.

Ne sont pas publics : les fichiers sous `dist/internal/`, les classes utilitaires `pr:*`, les autres classes `pr-xxx` et la structure HTML interne d'un composant.

### Classes stables

Les classes que nos apps utilisent deja. Elles ne changent pas dans une version 1.x : si l'une doit changer de nom, l'ancien reste a cote du nouveau jusqu'a la majeure suivante. `src/stableClasses.test.ts` echoue si l'une disparait.

#### Classes a ecrire dans votre HTML

| Classe | Role |
| --- | --- |
| `pr-shell-grid`, `pr-shell-grid__content` | La mise en page d'une app ecrite en Blade : la grille, puis le `<main>` |
| `pr-skip-link` | Le lien « Aller au contenu » |
| `pr-editor-content`, `pr-editor-content--reading` | Un texte de `PrRichTextEditor` affiche en lecture |
| `pr-editor-sr-only` | Le prefixe cache des encadres (« Attention : »). Il est dans le HTML enregistre : votre nettoyeur doit le garder |
| `pr-sk`, `pr-sk--text`, `pr-sk--title`, `pr-sk--label`, `pr-sk--field`, `pr-sk--textarea`, `pr-sk--button`, `pr-sk--switch`, `pr-sk--icon`, `pr-sk--block`, `pr-sk--circle`, `pr-sk-stack`, `pr-sk-row`, `pr-sk-sr-only` | Les formes des squelettes de chargement |
| `pr-sk-page`, `pr-sk-page__navbar`, `pr-sk-page__sidebar`, `pr-sk-page__sidebar--drawer`, `pr-sk-page__sidebar--no-menu-button`, `pr-sk-page__content`, `pr-sk-page__content--centered`, `pr-sk-page__card` | Le squelette d'une page entiere |

#### Classes a cibler

Dans votre CSS ou vos tests :

| Classe | Role |
| --- | --- |
| `pr-navbar`, `pr-navbar--floating`, `pr-navbar-user-menu__trigger` | La barre du haut, sa variante flottante, le bouton du compte |
| `pr-sidebar`, `pr-sidebar__footer` | Le menu lateral (`data-collapsed="true"` quand il est reduit) et son pied |
| `pr-container`, `pr-footer`, `pr-footer__grid`, `pr-footer__bottom` | La largeur des pages publiques, le pied de page et ses deux parties |
| `pr-input`, `pr-textarea`, `pr-select`, `pr-select__trigger`, `pr-combobox`, `pr-combobox__anchor` | Les champs, et la boite des deux listes |
| `pr-table-wrap` | Le cadre d'un `PrTable` (sans `stacked`) |
| `pr-workspace--columns`, `pr-workspace__pane`, `pr-workspace__reference`, `pr-workspace__separator`, `pr-workspace__sheet-content` | `PrWorkspace` : ses deux volets, le dossier, le separateur, et le dossier ouvert sur telephone |
| `pr-toast`, `pr-toast__action` | Un toast et son bouton |

Une autre classe peut changer dans une version mineure. Pour un nouveau besoin, demandez plutot une prop ou une variable CSS. Et ne commencez pas vos propres classes par `pr-` : gardez ce prefixe a Prisme.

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

### Verifier un changement

- `npm run test` montre aussi chaque story sur un ecran de 320 et de 390 px : la page ne doit pas defiler de cote (`src/stories/phoneWidth.browser.ts`, avec ses exceptions).
- `npm run compare:stories -- main` compare l'apparence d'une vingtaine de stories entre `main` et le dossier de travail (clair et sombre, 390 et 1280 px), puis ecrit les images differentes et une page `index.html` dans `.cache/compare-stories`. A lancer apres un changement de token ou de style partage.
- `npm run check:package`, apres `npm run build`, essaie le paquet construit comme le ferait une app.
- `npm run test:firefox` et `npm run test:webkit` jouent les stories dans un autre navigateur, a installer avant (`npx playwright install firefox`). Le workflow « Stories in Firefox or Safari » fait de meme, a la main.

### Classes Tailwind des composants : prefixe `pr:`

Depuis la 0.18, les classes Tailwind des composants portent le prefixe `pr:` (`pr:flex`, `pr:sm:top-auto`, `pr:data-[state=open]:bg-[...]`), configure par `prefix(pr)` dans `src/styles/prisme.css`. Prisme ne genere donc aucune classe du meme nom que celles d'une app (`.hidden`, `.top-0`...) : aucune ne peut ecraser l'autre. Les classes BEM (`pr-button`, `pr-data-table__filter`) restent sans prefixe. Une classe sans `pr:` dans un composant n'est pas generee : `node scripts/prefix-classes.mjs` liste celles qui auraient ete oubliees (`--write` les corrige).

## Publier une version

On travaille sur `develop`. Pour publier :

1. Sur `develop`, un commit `chore(release): X.Y.Z` qui change `version` dans `package.json` (et `package-lock.json`, via `npm version X.Y.Z --no-git-tag-version`) et renomme la section `## Non publie` de `CHANGELOG.md` en `## X.Y.Z (AAAA-MM-JJ)`. Sans cette section, la publication echoue.
2. PR de `develop` vers `main`, puis merge.
3. Le workflow `npm-publish.yml` teste, construit et publie `X.Y.Z` sur npm, puis cree le tag `vX.Y.Z` et une release GitHub avec la section du changelog.

Un merge qui ne change pas la version ne publie rien. Ne creez pas le tag a la main : le workflow s'en charge. Une version de test (`1.0.0-beta.1`) est publiee sous le tag npm `next`, pas `latest`. Le workflow `ci.yml` verifie chaque PR (lint, types, tests, build), mais pas les commits pousses directement sur `develop`. `npm-publish.yml` refait les types, les tests et le build, pas le lint.

## License

Prisme est distribue sous licence MIT. Voir [LICENSE](./LICENSE).
