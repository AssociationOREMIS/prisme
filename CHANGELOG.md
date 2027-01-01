# Changelog

Toutes les evolutions notables de `@oremis/prisme`. Avant la 1.0, un changement cassant incremente la version mineure.

## Non publie

- Navigation sans rechargement : quand Cloudflare bloque un formulaire avant qu'il arrive a l'app (pare-feu ou verification), le message le dit en francais et donne le code a transmettre a l'equipe technique (Ray ID), au lieu de recopier la page anglaise de Cloudflare. Un envoi trop lourd refuse par Cloudflare (413) a aussi son message en francais.
- Nouveau texte `navigation.blocked` dans les messages, en francais et en anglais.

## 1.0.0-rc.30 (2026-12-28)

Trentieme version candidate, sous le tag npm `next`, la derniere prevue avant la 1.0.0 : les corrections d'un audit complet, essayees dans les huit apps. Moins de saisies perdues, des ecrans qui tiennent sur telephone et avec un texte agrandi, un clavier et des lecteurs d'ecran mieux suivis. Aucun nom retire de l'API, mais quelques comportements changent (cherchez « Changement de comportement »). A verifier dans les apps : apres une erreur du serveur, la page et la saisie restent, donc un bouton bloque ou une protection ecrite par l'app doit se liberer sur `prisme:submit-failed` ; la page de connexion porte `data-prisme-signed-out` ; les vues generees du squelette sont a regenerer (`npm run generate:prisme`, a la main si `.npmrc` contient `ignore-scripts=true`) ; `transitions: true` pour garder le fondu entre deux pages.

### Nouveautes

- Nouveau : `usePrUnsavedGuard(isDirty)` demande confirmation avant de quitter une page aux modifications non enregistrees, y compris avec la navigation sans rechargement (lien, formulaire GET, Precedent, Suivant) et a la fermeture de l'onglet.
- Nouveau : evenements `prisme:before-navigate` (annulable), `prisme:navigated` et `prisme:submit-failed` sur `document`.
- Nouveau : `getPrLoadFailedScript()`, petit script facultatif pour les layouts Blade, qui affiche un message et un bouton pour recharger quand le script de l'app ne se charge pas.
- Nouvelles sections de textes `navigation` et `loadFailed` dans les messages, en francais et en anglais.
- **Nouvelle option `keep-draft`** (les memes composants, desactivee par defaut) : le texte commence est garde dans le `v-model` quand le composant disparait (changement d'etape). Pour `PrImageAnnotator` et `PrMediaPlayer`, il est aussi dans le champ cache de `name`.
- **Nouvelle option `menu-until="tablet"`** (`PrNavbar variant="floating"`) : garde le menu mobile jusqu'a 1024 px, pour une barre dont les liens passent sur deux lignes sur une tablette. Par defaut (`phone`), le menu s'arrete toujours a 780 px.
- Nouveaux textes `carousel.pause` et `carousel.resume` dans les messages, en francais et en anglais.
- Nouvelle option `stacked` de `PrTable` (desactivee par defaut) : dans moins de 48rem de large, chaque ligne devient une carte, et ses boutons restent toujours visibles. `data-label` sur une cellule affiche le nom de sa colonne dans la carte.
- Nouveaux textes `combobox.more` et `fileUpload.required` dans les messages, en francais et en anglais.
- **Nouvelle option `position="top-right"`** (`PrToastProvider`, `bottom-right` par defaut) : place les toasts en haut a droite, sous la navbar, quand le coin du bas est deja pris, par exemple par le bouton d'envoi d'un chat. Les variables CSS `--pr-toast-offset-top` et `--pr-toast-offset-bottom` reglent la distance au bord.
- Nouvelle fonction `prSkeletonBlock(hauteur)` : un bloc gris de la hauteur donnee, pour les composants de l'app charges a la demande.
- Nouveau texte `richTextEditor.imageStillUploading` dans les messages, en francais et en anglais.
- Nouvelle entree facultative `@oremis/prisme/tokens.css` : les variables `--pr-*` et les themes clair et sombre, sans aucun composant (environ 4 ko compresses au lieu de 29). Pour un petit module pose sur un autre site, y compris dans un shadow root. Inutile avec `styles.css`, qui garde tout.

### Corrections

- Le bouton `secondary` a de nouveau son contour, en clair et en sombre : sur une carte, il se lisait comme un simple texte.
- **Changement de comportement** - Navigation sans rechargement : quand le serveur repond a un formulaire par une erreur (403, 409, 413, 429, 500...), la page et le formulaire rempli restent en place, avec un message, au lieu d'etre remplaces par la page d'erreur. Le texte du serveur (`abort(403, '...')`) est repris, sauf les textes par defaut de Laravel, remplaces par une phrase plus claire ; apres une erreur 500, le message invite a verifier avant de renvoyer et un lien ouvre la page d'erreur dans un nouvel onglet.
- **A faire en passant a cette version** - Un composant qui bloque lui-meme son bouton a l'envoi (`@submit="sending = true"` avec `:loading="sending"`) doit retirer cet etat, ou le remettre a `false` sur l'evenement `prisme:submit-failed` : la page n'etant plus remplacee apres une erreur, le bouton resterait bloque. Prisme montre deja le bouton occupe pendant l'envoi.
- Quand un formulaire est accepte mais que la page suivante repond par une erreur (404 apres une suppression, par exemple), le message dit que l'envoi est parti et invite a verifier avant de recommencer, avec un lien vers cette page.
- Session expiree (419) : le formulaire recoit un nouveau jeton CSRF et peut etre renvoye sans rien ressaisir, autant de fois que necessaire. Si la session est finie, un lien permet de se reconnecter dans un nouvel onglet.
- Hors ligne, envoyer un formulaire ou suivre un lien n'affiche plus la page d'erreur du navigateur : la page reste en place avec un message.
- Un composant dont le fichier ne se charge pas est redemande deux fois, puis remplace par un message avec un bouton « Réessayer » au lieu de disparaitre. Il revient aussi tout seul avec le reseau. Option `onLoadError` de `registerPrisme`.
- Le bouton d'un formulaire reste occupe jusqu'a l'arrivee de la page suivante, meme quand le navigateur la recharge en entier : un deuxieme clic n'envoie plus le formulaire deux fois.
- Cliquer sur un lien interne dans un texte en cours d'edition place le curseur au lieu de quitter la page.
- Precedent puis Suivant avant l'arrivee de la page n'affiche plus le contenu d'une page sous l'adresse d'une autre.
- **Un choix obligatoire oublie se voit enfin** (`PrSelect`, `PrRadioGroup`, `PrCheckbox`, `PrSwitch`) : a l'envoi d'un formulaire sans `novalidate`, la page sautait tout en haut et aucun message n'apparaissait. Le champ natif cache est maintenant place sur son controle : la page ne bouge plus et la bulle du navigateur s'affiche au bon endroit, y compris dans un tableau, une fenetre ou une zone qui defile. L'apparence au repos ne change pas.
- **La molette ne change plus un nombre** (`PrNumberInput`, et `PrInput` avec `type="number"`) : faire defiler la page avec la souris sur le champ changeait 12 en 11. Le champ perd maintenant le focus, la valeur reste et la page defile. Le clavier et les boutons + et - ne changent pas.
- **`usePrAutosave` : nouvelle option `flushOnStop`** (desactivee par defaut) : envoie la derniere modification quand le composant est retire avant la fin de la pause (changement d'ecran). Un seul essai, rien hors ligne ni apres un `stop()` appele par l'app, meme si ce `stop()` arrive une fois le composant retire.
- **`usePrAutosave`** : un envoi qui se termine apres le depart de l'ecran n'ecrase plus la copie plus recente du meme ecran rouvert entre-temps.
- `PrRichTextEditor` : une capture d'ecran collee (Ctrl+V) est envoyee par `uploadImage`, puis son texte alternatif est demande, comme avec le bouton. Avant, elle etait ecrite en base64 dans le texte et pouvait disparaitre a l'enregistrement. Sans `uploadImage`, elle est refusee avec un message. Un texte copie de Word ou d'Excel reste du texte, meme si le presse-papiers contient aussi une image.
- `PrRichTextEditor` : les images d'un texte colle que personne d'autre ne pourrait ouvrir (`data:`, `file:`, `blob:`, `cid:`...) sont ecartees, avec un message (`messages.richTextEditor.pastedImagesDropped`). Celles deja enregistrees s'ouvrent toujours.
- `PrRichTextEditor` : une seule image est envoyee a la fois. Si plusieurs images sont collees ou deposees ensemble, ou si une autre est deja en cours d'envoi, un message dit que les images n'ont pas toutes ete gardees.
- `PrRichTextEditor` : le bouton Lien complete l'adresse tapee (`https://` devant « www.oremis.fr », `mailto:` devant un e-mail) et laisse `/page`, `#ancre` et `tel:` tels quels. Sans texte selectionne, l'adresse devient le texte du lien.
- `PrRichTextEditor` : une adresse de lien refusee, ou une video qui n'est pas sur YouTube, affiche un message (`linkRefused`, `youtubeRefused`) au lieu de ne rien faire. Sur une image ou dans du code, le bouton Lien dit qu'un lien n'est pas possible a cet endroit (`linkNotHere`), sans demander d'adresse.
- `PrRichTextEditor` : le message affiche quand l'editeur n'accepte pas d'image (`noUploadHandler`) est plus simple : « Vous ne pouvez pas ajouter d'image dans ce texte. »
- **`PrImageAnnotator` : toucher a cote n'efface plus le commentaire.** Fermer la fenetre d'une zone en touchant a cote ou avec Echap enregistre l'etiquette et le commentaire s'ils ont change. « Annuler » les abandonne toujours. Rien n'est emis quand rien n'a change, meme avec « Enregistrer ».
- **`PrMediaPlayer` et `PrAnnotatedText` : ouvrir un autre repere ou un autre passage enregistre le texte en cours** au lieu de l'effacer. Un formulaire vide ou inchange se ferme sans rien emettre.
- **Nouvel evenement `draft`** (`PrImageAnnotator`, `PrMediaPlayer`, `PrAnnotatedText`) : au fil de la frappe, la valeur complete telle qu'elle serait une fois le texte enregistre, ou `null` quand il n'y a plus rien en attente. L'app peut prevenir la personne ou remplir son champ cache avant l'envoi du formulaire.
- **`PrSortableList` imbriquees : c'est toujours la bonne ligne qui bouge.** Dans une liste de modules qui contiennent chacun une liste de lecons, « Monter » / « Descendre » sur un module envoyait le focus sur le bouton d'une lecon, et un second appui sur Entree deplacait cette lecon. Quand un module et une lecon avaient le meme numero, un module saisi au clavier ne repondait plus, et la copie qui suit le pointeur etait celle de la lecon. Chaque liste ne cherche plus que parmi ses propres lignes, leur poignee et leurs boutons, et le focus reste sur la ligne deplacee. Rien a changer dans les apps.
- **`PrFileUpload` : un champ a un seul fichier se remplace**, meme avec `max-files` a 1. Le nouveau fichier etait refuse (« Nombre maximum de fichiers atteint (1) ») tant que l'ancien n'etait pas supprime a la main. L'envoi du nouveau part une fois l'ancien sorti du `v-model`, et les lecteurs d'ecran annoncent le fichier remplace.
- **`PrFileUpload` : seuls les fichiers gardes sont envoyes.** Plusieurs fichiers deposes sur un champ simple partaient tous ; les fichiers en trop sont maintenant affiches comme refuses et passent par l'evenement `reject`.
- **`PrFileUpload` : un fichier retire ou remplace pendant l'envoi n'est plus annonce comme envoye**, et n'emet plus `uploaded` ni `upload-error`. La fonction `upload` recoit un troisieme argument facultatif, un `AbortSignal` a donner a `fetch` pour arreter vraiment l'envoi. Il n'est pas declenche quand le composant disparait, ni quand l'app retire elle-meme le fichier.
- **`PrPdfFieldFiller` : Entree juste apres la derniere lettre pose le nom entier.** La signature ecrite pouvait etre coupee (« Cam » pour « Camille MARTIN »). Si aucune image ne peut etre faite (nom efface, photo illisible), la fenetre reste ouverte. `PrSignaturePad` expose `pending` et `ready()`, qui attend l'image a jour.
- **`PrPdfFieldFiller` : toucher a cote de la fenetre ne perd plus une signature faite ou un texte modifie mais pas valide.** S'il n'y a rien a perdre (nom propose, dessin efface), la fenetre se ferme comme avant. La croix, « Annuler » et Echap la ferment toujours. `PrSignaturePad` expose `made`, vrai quand la personne a fait quelque chose.
- **`PrSignaturePad` : regarder un autre onglet n'efface plus la signature de depart.** Elle reste tant que la personne n'en dessine, n'en ecrit ou n'en importe pas une autre. `update:modelValue` et `change` ne sont plus emis quand la signature n'a pas change.
- **`PrDialog` ne se ferme plus au clic a cote quand un champ a ete modifie** : un motif deja ecrit etait perdu pour un clic ou un appui sur le fond gris. La croix et Echap ferment toujours, une fenetre sans modification se ferme comme avant, et tout repart a zero a chaque ouverture. Les listes, cases et interrupteurs comptent aussi hors d'un `<form>`, de meme qu'un champ ou une couleur changes dans un `PrPopover` ouvert depuis la fenetre ; une valeur posee par l'app ne compte pas. Une fois le formulaire envoye et remplace par un message, le clic a cote ferme de nouveau. Une app qui ecoute `@interact-outside` decide elle-meme. `PrSheet` ne change pas.
- `PrSidebar` accepte `mobile="drawer"` : sur telephone, la colonne d'icones disparait, la page prend toute la largeur et `PrNavbar` affiche tout seul un bouton « Menu » qui ouvre le menu avec les noms, y compris dans une page Blade ou les deux composants sont separes. Par defaut (`mobile="rail"`), la colonne de 70 px reste. Le squelette de page a la classe assortie `pr-sk-page__sidebar--drawer`.
- Sur telephone, le bouton qui ouvre `PrSidebar` est maintenant en haut de la colonne d'icones, avec le mot « Menu » (puis « Fermer le menu »), au lieu d'une fleche sans texte tout en bas.
- Dans un `PrSidebar` etroit, toucher une entree qui a des sous-pages ouvre le menu sur ces sous-pages. Avant, rien ne se passait a l'ecran et le groupe se repliait sans qu'on le voie. Sur ordinateur, le menu reduit s'elargit et emet `update:collapsed`. Sur telephone, le menu ouvert a toujours son bouton « Fermer le menu », meme avec `collapsible` a `false`.
- Le menu lateral suit la taille de texte reglee dans le navigateur : avec un texte agrandi, il passe plus tot en colonne d'icones, et cette colonne ne depasse plus un cinquieme de l'ecran d'un telephone. Rien ne change a la taille de texte habituelle.
- A exactement 780 px de large, le menu lateral n'est plus a moitie en mode telephone : son bouton le reduit bien, sans voile gris sur la page.
- Sur un telephone tenu a l'horizontale, le menu lateral ouvert et son voile prennent toute la hauteur de l'ecran, et la colonne d'icones ne depasse plus sous l'ecran dans une app qui ne defile pas.
- Le compteur rouge des entrees de `PrSidebar` est un peu plus grand et suit la taille du texte.
- `PrNavbar` : les seuils suivent la taille du texte reglee dans le navigateur. Avec un texte agrandi, la barre flottante passe plus tot au menu mobile au lieu de s'etaler sur plusieurs lignes. Rien ne change avec un texte de taille normale sur un telephone de 390 px, une tablette ou un ordinateur.
- `PrNavbar variant="floating"` : une barre plus haute que 30 % de la fenetre ne suit plus le defilement, pour laisser la place de lire.
- `PrNavbar` : sur un ecran peu haut, une barre decalee par l'app (`top`, par exemple sous une barre d'administration) ne descend plus sur le contenu de la page.
- `PrNavbar` : sur un petit telephone ou avec un texte agrandi, le compte, le theme et le menu de la barre flottante ne se posent plus sur le logo. Le bouton du compte se resserre et, si la place manque encore, le logo prend sa propre ligne. Dans la barre des apps, un titre qui serait coupe au milieu d'un mot n'est plus lu que par les lecteurs d'ecran.
- `PrCarousel variant="testimonials"` : un bouton « Mettre en pause » / « Reprendre » s'affiche sous les cartes quand elles defilent seules. Toucher une carte arrete aussi le defilement, et les lecteurs d'ecran annoncent la carte affichee apres une fleche ou un glissement.
- `PrCarousel variant="testimonials"` : les cartes se deplacent au doigt. Sur telephone, les fleches sont sous les cartes et ne cachent plus le texte.
- `PrCombobox` : toucher ou cliquer le champ, ou sa fleche, ouvre la liste, comme `PrSelect`. Le passage au clavier avec Tab ne l'ouvre pas.
- `PrCombobox` : en recherche sur le serveur, l'aide « Tapez au moins 2 caractères » s'affiche a chaque ouverture, meme quand un choix est deja fait. Seul le texte tape est cherche : le libelle du choix n'est plus envoye au serveur a l'affichage de la page ni apres un choix.
- `PrCombobox` : en choix simple, le clic qui ouvre la liste selectionne le texte du choix, et la frappe le remplace (« Can » donnait « FranceCan » et aucun resultat).
- `PrCombobox` : effacer le texte a la main retire le choix, comme la petite croix. Avant, l'ancien choix revenait en quittant le champ et partait quand meme avec le formulaire. Un champ `required` garde son choix tant qu'un autre n'est pas pris.
- Sur ecran tactile, le texte des champs passe a 16 px : Safari sur iPhone n'agrandit plus la page a chaque champ touche. La hauteur des champs d'une ligne ne change pas, et rien ne change a la souris. Le nouveau token `--pr-font-size-field` regle cette taille, `--pr-font-size-md` reste le meme.
- `PrTagInput` : sur Android, la virgule valide bien le mot. « a, b » donne deux etiquettes, aussi en quittant le champ ou avec Entree.
- `PrSlider` : faire defiler la page en partant du curseur fait defiler la page et ne change plus la valeur.
- `PrDialog` : avec un texte agrandi sur telephone, ou une page zoomee, une fenetre au titre et a la description longs ne cache plus son contenu ni ses boutons. Le corps garde une hauteur utile et la fenetre entiere defile quand la place manque. Rien ne change avec un texte normal.
- `PrDialog` : la taille `full` prend vraiment tout l'ecran sur un telephone couche (ecran de 500 px de haut ou moins), sans marge et avec un en-tete reduit.
- `PrAlertDialog` : un mot trop long pour la fenetre, avec un grand texte, passe a la ligne au lieu de pousser le titre et les boutons hors du bord.
- `PrDropdownMenu` : un menu plus long que l'ecran s'arrete au bord et defile, a la souris, au doigt et au clavier.
- `PrImageViewer` : l'image est plus grande sur un telephone couche, et la description n'est plus ecrite sous l'image quand elle est deja le titre de la visionneuse.
- `PrRichTextEditor` : sur telephone, la barre d'outils tient sur une seule ligne qui defile de cote (52 px au lieu de 213), et le texte garde l'ecran quand le clavier est ouvert. Tous les boutons restent accessibles au doigt et aux fleches du clavier, et les menus des couleurs et des emojis s'ouvrent en entier. Rien ne change sur ordinateur.
- `PrPdfFieldEditor` et `PrImageAnnotator` : un petit champ (une case a cocher) ou une petite zone se deplace enfin par son milieu, au doigt comme a la souris, au lieu de s'agrandir. Ses poignees se placent autour de lui, et un coin ne saute plus sous le pointeur quand on le saisit. Dans `PrImageAnnotator`, tant que « Tracer une zone » est actif, les poignees restent sur les coins, pour pouvoir tracer une autre petite zone juste a cote.
- `PrPdfFieldEditor` : au doigt, la page defile aussi depuis les boutons de champs. Toucher un bouton pose le champ au milieu de la page ; le glisser depuis ces boutons reste possible a la souris et au stylet. L'aide sur ecran tactile le dit.
- `PrFileUpload` : les boutons Supprimer et Reessayer font 44 px sur ecran tactile dans la liste simple aussi.
- `PrFileUpload` : un nom de fichier long est coupe par des points de suspension, au lieu d'elargir le champ et de pousser le bouton Supprimer hors de l'ecran d'un telephone.
- Un tableau plus large que son cadre (`PrTable`, `PrDataTable`) s'estompe du cote ou des colonnes sont cachees : on voit qu'il faut le faire glisser. S'il ne contient ni lien, ni bouton, ni champ, il prend le focus au clavier pour pouvoir defiler, seulement quand il deborde.
- `PrPageHeader` et les titres de `PrTypography` : un mot long ou une adresse e-mail passe a la ligne au lieu d'elargir toute la page sur telephone. La taille des titres ne change pas.
- `PrPageHeader` et `PrHero` : sur telephone, un mot du titre de 14 lettres ou plus peut etre coupe avec un trait d'union, si le navigateur sait laisser les mots courts entiers et si la langue de la page est indiquee (`lang="fr"`).
- `PrHero` : un mot long du titre ou du texte n'est plus coupe au bord sur un ecran tres etroit ou avec un zoom de 400 %, y compris avec `align="center"` ou une image a cote.
- `PrEmbed` : la demande d'accord ne depasse plus de l'ecran sur telephone avec `aspect-ratio`.
- `PrButton` : un texte sur plusieurs lignes ne touche plus les bords en haut et en bas. Un bouton sur une ligne garde la meme hauteur.
- `PrBadge` : une etiquette plus large que la place disponible passe a la ligne au lieu d'elargir la page. Les autres restent sur une ligne, y compris dans les tableaux.
- `PrPagination` : sur telephone, une pagination de 5 pages ou plus tient sur une ligne, avec « Page 10 sur 24 » entre les deux fleches. « Page suivante » reste au meme endroit d'une page a l'autre. Jusqu'a 4 pages, les numeros restent affiches.
- `PrSortableList` : dans une liste de moins de 18rem de large (telephone, liste dans une liste), la poignee et les boutons « Monter » / « Descendre » passent au-dessus du contenu, qui prend toute la largeur. Les titres et les boutons ne se chevauchent plus.
- `PrWorkspace` : fermer le dossier sur telephone ne fait plus defiler la page, le focus revient au bouton « Voir le dossier » sans bouger la question en cours. Un dossier ouvert par un autre bouton de la page (`v-model:open`) rend toujours le focus a ce bouton.
- `PrWorkspace` : si l'ecran s'elargit pendant que le dossier est ouvert, le focus n'est plus perdu quand il etait sur le bouton de fermeture : il passe au volet du dossier.
- `PrWorkspace` : le dossier rouvert sur telephone reprend la ou la lecture s'etait arretee, au lieu de revenir tout en haut.
- `PrWorkspace` : le seuil `breakpoint` grandit avec la taille de texte choisie dans le navigateur (1080 px a 150 % au lieu de 720). Le deuxieme volet ne sort plus de l'ecran avec un texte agrandi. Rien ne change a la taille normale.
- La remise a zero des boutons et des champs natifs (`button`, `input`, `textarea`, `select`) est maintenant dans `@layer base` : les classes Tailwind d'une app (bordure, fond, taille du texte) s'appliquent de nouveau a ses propres boutons et champs. Les composants Prisme ne changent pas, sauf un champ qui porte une classe de l'app : `font-mono` sur un `<pr-input>` s'applique maintenant. `styles-scoped.css` ne change pas.
- En theme sombre, les ombres (`--pr-shadow-xs`, `--pr-shadow-sm`, `--pr-shadow-md`) sont noires et plus marquees : un menu ou une fenetre se detache mieux de ce qu'il recouvre. Le theme clair ne change pas.
- Les aides, les erreurs et les descriptions des champs, des choix, des etapes, des listes et de la grille d'evaluation ont un interligne de 1,5 au lieu de 1,25, plus facile a suivre pour un lecteur dyslexique. Les libelles, badges et boutons ne changent pas.
- `PrPagination` : la page courante est enfin remplie en bleu avec un texte blanc, au lieu d'un simple contour.
- `PrButton` : le variant `link` n'a plus de marge sur les cotes et s'aligne avec le texte autour de lui. Un bouton a icone seule prend bien la taille de 44 px demandee dans `PrImageAnnotator` et `PrPdfFieldEditor`.
- `PrToggleGroup` : le bloc bleu est exactement derriere l'element choisi, il ne touche plus son voisin.
- `PrListItem` (actif) et `PrCommand` (ligne active au clavier) : le fond colore prevu s'affiche.
- `PrNavigationMenu` vertical : chaque lien fait au moins 44 px de haut, avec un texte de taille normale.
- `PrFileUpload` desactive : le curseur montre que la zone est indisponible. `PrRubric` : les points du niveau choisi ne restent plus gris. `PrPdfFieldEditor` et `PrPdfFieldFiller` : les champs facultatifs ont bien un contour en pointilles.
- `PrTabs` et `PrStepper` : quand la barre defile (telephone), elle s'ouvre sur l'onglet ou l'etape en cours, et le suit a chaque changement, sans faire bouger la page.
- `PrStepper` horizontal : les etapes se partagent la largeur, le trait va jusqu'au rond suivant, les descriptions ne se collent plus, et les textes commencent sous leur rond.
- `PrTabs` : le cadre de focus au clavier est complet, il n'est plus coupe en haut et en bas.
- `PrSkeleton` : une classe de taille (`h-10`, `pr:h-6`...) l'emporte sur la taille par defaut. Les lignes de chargement de `PrDataTable` ont presque la hauteur des vraies lignes.
- `PrNavbar` flottante : le menu de l'utilisateur (`PrNavbarUserMenu`) est lisible sans CSS dans l'app, il etait blanc sur blanc.
- `PrTable` : une classe de l'app sur une cellule (`text-right`, `text-center`, `py-6`) l'emporte sur l'alignement et la marge par defaut, sans `!`.
- Un test verifie, sur toutes les stories et tous les composants, qu'une classe ajoutee a un element n'est pas annulee par une autre classe `pr:` du meme element.
- `PrFileUpload` : un champ obligatoire affiche l'asterisque rouge, et les lecteurs d'ecran annoncent « Obligatoire ».
- `PrErrorSummary` : les liens menent au champ visible (liste, radios, cases, fichier, etiquettes), jamais a un champ cache, et trouvent aussi les lignes repetees (`sections.1.title`, `docs.1`, `rows.1.tags`). `usePrForm` ne place plus le focus sur un champ cache non plus.
- `PrSelect`, `PrCheckbox`, `PrSwitch`, `PrRadioGroup` et `PrFileUpload` : quand le navigateur refuse un champ obligatoire oublie plus haut dans la page, le champ et son libelle restent visibles sous la barre de navigation collante.
- `PrSelect` : une valeur sur deux lignes ne touche plus le cadre. La hauteur sur une ligne ne change pas.
- `PrSelect` et `PrCombobox` : les options sur plusieurs lignes sont mieux separees, et chaque option fait au moins 44 px de haut sur ecran tactile.
- `PrCombobox` : un champ desactive est grise comme un `PrInput` desactive.
- `PrCombobox` multiple et `PrTagInput` : le champ ne grandit plus des le premier choix dans une colonne etroite ; dans `PrCombobox`, la croix et la fleche restent a droite.
- **Changement de comportement** - `PrCombobox` : au-dela de 200 options chargees dans la page, seuls les 200 premiers resultats sont affiches, avec une phrase qui invite a taper pour trouver les autres. A l'ouverture, les choix deja faits sont toujours dans la liste. Les listes plus courtes et `search-url` ne changent pas.
- Navigation sans rechargement : recharger une page, ou y revenir depuis une page chargee en entier, la rouvre la ou elle etait lue, meme si ses composants arrivent un peu apres ou si on la recharge deux fois de suite. Avant, elle s'ouvrait tout en haut.
- Navigation sans rechargement : « Suivant » retrouve la position de lecture, et « Précédent » apres une ancre de la page (un sommaire par exemple) revient a l'endroit d'avant, meme si la page n'avait pas encore defile.
- Navigation sans rechargement : apres l'envoi d'un formulaire, un message marque `data-prisme-focus` est amene a l'ecran et recoit le focus, sauf si un champ est en erreur. Sans l'attribut, rien ne change.
- Navigation sans rechargement : apres un formulaire refuse, le focus va au premier controle d'un groupe en erreur (`PrCheckboxGroup`) au lieu de rester en haut du contenu.
- Navigation sans rechargement : un bouton que l'app bloque elle-meme a l'envoi (`:loading="sending"`) et libere sur `prisme:submit-failed` redevient utilisable. Prisme lui remettait `aria-disabled="true"`, et il ne repondait plus a la souris ni au doigt.
- Navigation sans rechargement : une session finie ne fait plus perdre la saisie quand Laravel 13 redirige vers la connexion au lieu de repondre 419. Marquez la page de connexion de l'app `data-prisme-signed-out` : le formulaire reste rempli, avec un lien pour se reconnecter. Pour une redirection directe vers un SSO d'un autre site, c'est automatique, et le formulaire n'est plus envoye une deuxieme fois.
- **Un toast affiche pendant qu'une fenetre est ouverte n'est plus cache aux lecteurs d'ecran**, et la touche F8 mene a ses boutons depuis la fenetre. Une fois le toast ferme, on reprend la ou on en etait : le champ garde le focus apres un clic sur le toast, et le retrouve apres une fermeture au clavier.
- **Les toasts ne se recouvrent plus** : les messages de la page (`<pr-toast>`) et ceux de `usePrToast` s'empilent dans le meme coin, le plus recent pres du bord.
- Les toasts se decalent tout seuls pour ne pas recouvrir `PrFab` et `PrQuickExit` quand ils apparaissent.
- **Changement de comportement** - `PrDialog` : a l'ouverture, le focus va sur le champ marque `autofocus`, sinon sur le premier champ, au lieu de la croix. Dans un `PrRadioGroup` ou un `PrToggleGroup`, il va sur le choix coche, sinon sur le premier. Il ne va jamais sur un bouton comme « Supprimer ». Sur un ecran tactile, c'est la fenetre qui le recoit, pour que le clavier ne s'ouvre pas tout seul. Sans champ, ou si le premier est plus bas que la partie visible, il reste sur la croix. Un champ marque `autofocus` est, lui, amene a l'ecran. Une app qui ecoute `@open-auto-focus` et appelle `preventDefault()` decide elle-meme.
- `PrPdfFieldFiller` : sur ordinateur, on peut taper des l'ouverture d'un champ texte. Pour une signature, le focus va sur l'onglet choisi (« Dessiner » par defaut) au lieu de la croix.
- `PrSheet` et `PrAlertDialog` transmettent enfin `class`, les attributs et les evenements (`@interact-outside`, `@escape-key-down`, `@close-auto-focus`...) a leur panneau, comme `PrDialog`. `PrSheet` sans `description` n'affiche plus d'avertissement dans la console.
- `PrHoverCard` : une carte plus haute que l'ecran s'arrete au bord et son contenu defile.
- `PrRichTextEditor` : une image dont le texte alternatif est ecrit part avec le formulaire, meme sans avoir presse « Insérer l'image ». Elle etait perdue sans un mot. Elle se place apres le texte selectionne, sans le remplacer. Sans texte alternatif, l'envoi attend et le message s'affiche, meme dans un formulaire `novalidate` ou depuis les onglets « Aperçu » et « Code HTML ».
- `PrRichTextEditor` : la description d'une image s'enregistre sur la bonne image, meme si le texte a change pendant que le panneau etait ouvert. Le panneau se ferme si l'image est supprimee.
- `PrRichTextEditor` : le message d'un lien ou d'une video refuses disparait des que le texte est modifie.
- `PrRichTextEditor` et `PrMediaPlayer` : le champ « Code HTML » et les listes de vitesse et de sous-titres passent a 16 px au doigt, l'iPhone ne zoome plus dans la page.
- `PrPdfViewer` : la page affichee est annoncee aux lecteurs d'ecran quand on la change avec les boutons, le champ ou une miniature, et une fois le document ouvert. Rien n'est annonce pendant un defilement a la main.
- `PrSignaturePad` : en contraste eleve, la zone de dessin et l'apercu gardent leur papier blanc, la signature reste visible.
- `PrTabs` : en contraste eleve, l'onglet actif de la variante `pills` se distingue des autres.
- `PrColorPicker` : sur un petit telephone (320 px), la palette et le bouton « Appliquer » ne depassent plus de l'ecran. Les couleurs retrecissent un peu, toujours 11 par ligne. Rien ne change quand la place suffit.
- Tests : chaque story est aussi affichee sur un ecran de 320 et de 390 px, et la page ne doit pas defiler de cote.
- Tests : le paquet construit est essaye comme dans une app avant chaque publication et sur chaque PR (page Blade construite et ouverte, tous les chemins importes, aucun type perdu dans les declarations) avec `npm run check:package`.
- Tests : la CI refuse une dependance installee avec Prisme qui a une faille grave (`npm audit --omit=dev --audit-level=high`).
- Outils : `npm run compare:stories -- main` montre les differences d'apparence d'une vingtaine de stories entre `main` et le dossier de travail, en clair et en sombre, a 390 et 1280 px.
- Outils : `npm run test:firefox` et `npm run test:webkit` jouent les stories dans un autre navigateur. Un workflow a lancer a la main fait de meme sur GitHub.
- README : nouvelle section « Classes stables », la liste des classes `pr-*` que les apps peuvent ecrire dans leur HTML ou cibler dans leur CSS et leurs tests. Un test echoue si l'une disparait. Les autres classes `pr-*` ne font plus partie de l'API promise et peuvent changer dans une version mineure.
- README : nouvelle section « Changer une couleur de Prisme », avec le selecteur qui marche dans les apps (`html[data-pr-theme]`) et le cas de la charte. Un simple `:root` ne suffit pas quand le CSS de Prisme est charge apres celui de l'app.
- README : l'installation demande `@oremis/prisme@next` tant que la 1.0.0 n'est pas sortie (sans `@next`, npm installe la 0.23.0).
- README : le guide Laravel Blade donne l'alias de Vue a ajouter dans la configuration Vite de l'app (`vite.config.js` ou `vite.config.ts`), sans lequel la page reste vide, et ses exemples chargent aussi les polices (`fonts.css`).
- README : ajout d'un sommaire, et correction de ce que `styles.css` change dans toute la page et de ce que verifie la CI.
- Storybook : la page d'introduction est reecrite (installation avec les polices, app Vue, page Blade, entrees a part, sites publics).
- `PrSelect` et `PrCombobox` : une option peut porter un `group`. Les options du meme groupe sont listees ensemble sous son nom, qu'un lecteur d'ecran lit avec elles ; celles sans groupe restent a leur place. Dans `PrCombobox`, une recherche masque les groupes sans resultat. Le formulaire envoie la meme chose qu'avant.
- `PrCombobox`, `PrDatePicker`, `PrNumberInput`, `PrTagInput`, `PrSwitch` et `PrFileUpload` acceptent `size="lg"`, comme les autres champs : 50 px de haut et texte de 17 px pour les champs d'une ligne, libelle de 16 px. Sans `size`, rien ne change.
- `PrInput` et `PrTextarea` : un champ en lecture seule (`readonly`) a un fond legerement gris, avec un texte de couleur normale. Il ressemblait a un champ a remplir.
- `PrRubric` : sur un critere note en points, le message d'erreur est relie a son champ et s'affiche juste dessous. Un lecteur d'ecran disait « invalide » sans dire pourquoi.
- `PrCheckboxGroup` : une question obligatoire est annoncee « (obligatoire) » aux lecteurs d'ecran, qui ne voyaient pas l'etoile. Le texte se change avec le message `checkboxGroup.required`.
- `PrRadioGroup` : le point du bouton choisi est au centre dans une page sans Tailwind. Il etait decale de 2 px.
- `PrCombobox`, `PrSlider`, `PrErrorSummary` et `PrMediaPlayer` gardent le focus dans un composant monte avec `mountPrismeIsolated` : ils cherchaient leurs elements dans la page, hors du shadow root. Le bouton plein ecran de `PrMediaPlayer` y propose aussi de quitter le plein ecran.
- `PrButton` : nouvelle prop facultative `loading-label`, un texte qui reste visible a cote de l'indicateur d'attente pendant `loading` (« Connexion… »). Sans elle, rien ne change.
- `PrButton` avec seulement une icone s'affiche environ quatre fois plus vite : son infobulle n'est creee qu'au premier survol ou au premier focus. Le nom lu, l'infobulle, le clavier et Echap fonctionnent comme avant. L'attribut `data-state` n'est plus pose sur le bouton avant ce premier survol.
- `PrTooltip` : nouvelle prop facultative `reference`, l'element que la bulle designe quand ce n'est pas celui du slot.
- `PrMediaPlayer` : nouvel evenement `error` quand le media ne se charge pas, et nouvelle prop `show-error` qui affiche un message avec un bouton « Réessayer », qui reprend au meme endroit. Le message est desactive par defaut.
- `PrMediaPlayer` : un indicateur d'attente apparait, et est annonce aux lecteurs d'ecran, quand la lecture attend la connexion plus d'une demi-seconde.
- `PrFileUpload` : le bouton « Réessayer » garde le focus pendant le nouvel envoi, au lieu de le renvoyer en haut de la page. Apres un envoi reussi, le focus va au nom du fichier, sans faire defiler la page.
- `usePrForm` : une valeur initiale venue d'un `ref` parent ne fait plus planter la page, un second `handleSubmit` pendant un envoi est ignore, un message d'erreur part des que le champ est corrige, et le focus apres une erreur 422 fonctionne aussi quand les champs sont desactives pendant l'envoi.
- `usePrForm` : les regles `min` et `max` acceptent maintenant un champ vide, comme `email` et `minLength`. Ajoutez `required()` pour un nombre obligatoire.
- `PrDialog` et `PrToast` : sur un ecran tactile, la croix de fermeture repond sur une zone de 44 px. Son dessin ne change pas, et rien ne change a la souris.
- `PrQuickExit` : fermer une liste puis sa fenetre avec Echap ne fait plus quitter le site, et garder la touche enfoncee compte pour un seul appui. Deux appuis sans rien d'ouvert quittent toujours la page, et un troisieme appui de suite la quitte dans tous les cas.
- `PrDropdownMenu` : apres une fenetre ouverte depuis une entree du menu (`PrDialog`, `PrAlertDialog`, `PrSheet`), le focus revient sur le bouton du menu au lieu de repartir en haut de la page, y compris quand le menu s'ouvre au survol (`openOnHover`).
- `PrToastProvider` : la prop `duration` s'applique enfin aux toasts qui n'ont pas leur propre duree. Un toast `danger` reste affiche jusqu'a sa fermeture.
- `usePrToast` : quand le premier `PrToastProvider` de la page disparait, le suivant affiche les messages au lieu de les perdre.
- `PrCommand` : la liste suit la selection au clavier, meme quand la souris est posee dessus, et la recherche ne tient plus compte des accents (« benevole » trouve « Bénévoles »).
- `PrSidebar` : sur telephone, le menu ouvert affiche les noms et les descriptions en entier, sur plusieurs lignes, au lieu de les couper par des points de suspension. Avec un texte agrandi, il prend aussi plus de largeur et garde les mots longs a l'interieur.
- `PrTabs` : nouvelle prop `keep-mounted`, pour un formulaire reparti dans des onglets. Les champs des onglets caches gardent leur valeur et partent avec le formulaire. Sans elle, rien ne change.
- `PrTable` : nouvelle prop `min-width` (`min-width="36rem"`), pour qu'un tableau a colonnes fixes defile dans son cadre sur un telephone au lieu d'ecraser ses colonnes. Sans elle, rien ne change.
- `PrDataTable` : au changement de page, le tableau remonte a sa premiere ligne quand son haut est hors de l'ecran. Rien ne bouge au clavier, ni avec `keep-scroll-position`.
- `PrDataTable` en `server-side` : `update:page` n'est emis que si la page change vraiment, juste avant `update:filter`, `update:sort` ou `update:page-size`. Taper dans le filtre n'envoie plus rien avant la fin de la frappe.
- `PrDataTable` en `server-side` : quand l'app change elle-meme le tri, le filtre ou la taille de page (vue enregistree, bouton Retour), le tableau garde la page donnee par l'app au lieu de revenir a la page 1.
- `PrDataTable` : masquer une colonne depuis son menu garde le focus dans le tableau (bouton « Colonnes », ou en-tete voisin) et l'annonce aux lecteurs d'ecran.
- `PrDataTable` : les cases vides sont toujours a la fin, en tri croissant comme decroissant.
- `PrDataTable` : le bouton « Vue » s'appelle « Colonnes », et le nombre de lignes selectionnees s'accorde (« 1 ligne sélectionnée sur 12 », « 3 lignes sélectionnées sur 12 »).
- `prSkeletonFor` dessine aussi `PrNumberInput`, `PrFileUpload`, `PrRadioGroup`, `PrCheckboxGroup` et `PrCard` : la page saute moins pendant le chargement. Les classes n'ont pas change, les styles deja generes dans les apps suffisent.
- Un lien ou un formulaire GET vers un fichier (adresse terminee par `/download`, `/telecharger`, `/export`, `/pdf` ou une extension comme `.pdf`, `.zip`, `.csv`) n'est plus precharge au survol et est laisse au navigateur : le serveur ne prepare plus le fichier deux fois.
- Le prechargement d'une page envoie l'en-tete `Purpose: prefetch`, reconnu par Laravel (`$request->prefetch()`).
- Sur un ecran tactile, un doigt qui bouge pour faire defiler la page en partant d'un lien ne telecharge plus la page liee : elle n'est prechargee que si le doigt reste immobile 100 ms. Aucune page n'est prechargee en economie de donnees (Save-Data).
- Un clic tres rapide sur un lien ne demande plus la page deux fois.
- Navigation sans rechargement : la zone qui annonce le titre des pages aux lecteurs d'ecran existe des le depart, pour que le premier changement de page soit lu lui aussi, comme un titre identique au precedent.
- `registerPrisme` accepte une liste dans `preload` (`preload: ['PrSelect', 'PrDialog']`) pour ne telecharger d'avance que ces composants. `'idle'` reste la valeur par defaut.
- Le message affiche apres une erreur du serveur est plus compact : sur ordinateur, il est large et bas et ne cache plus le lien de retour ; sur telephone, ses deux boutons sont cote a cote.
- `PrRichTextEditor` : une legende saisie ou une largeur de colonne choisie dans le panneau du tableau part avec le formulaire, meme sans cliquer sur « Enregistrer » du panneau. Avant, elle etait perdue sans un mot. La legende va toujours sur le tableau pour lequel le panneau a ete ouvert, meme si le curseur est passe dans un autre.
- `PrRichTextEditor` : enregistrer le panneau du tableau ne change plus la largeur d'une colonne si on n'en a pas choisi une dans le panneau. Avant, ajouter une legende pouvait effacer la largeur de la colonne ou se trouvait le curseur. Une largeur choisie va a la colonne ou etait le curseur au moment du choix.
- **Changement de comportement** - `PrRichTextEditor` : un formulaire envoye pendant l'envoi d'une image est retenu, avec un message qui demande d'attendre puis d'enregistrer de nouveau. Avant, il partait sans l'image.
- `PrRichTextEditor` (`variant="blocks"`) : « Aucun bloc ne correspond » est annonce aux lecteurs d'ecran, et le menu « / » se ferme quand on quitte le texte.
- `PrRichTextEditor` : la coloration du code se charge juste apres l'affichage de l'editeur, qui arrive plus vite sur une connexion lente. Les blocs de code deja enregistres se colorent ensuite, sans changer le texte ni le signaler comme modifie.
- `PrRichTextEditor` : avec un `v-model`, le texte n'est plus converti en HTML deux fois a chaque lettre, ce qui se sentait sur un tres long texte.
- `PrColorPicker` : en contraste eleve Windows, les pastilles et l'echantillon « Aa » gardent leurs vraies couleurs, et la pastille choisie a un contour visible.
- `PrPdfViewer` : au clavier, la colonne des miniatures ne compte plus que pour un seul arret de Tab. Les fleches haut et bas, Debut et Fin passent d'une miniature a l'autre, Entree affiche la page.
- `PrPdfViewer`, `PrPdfFieldFiller` et `PrPdfFieldEditor` : quand l'adresse du PDF ne repond pas (reseau coupe, erreur du serveur), le message ne parle plus d'un mauvais fichier et un bouton « Réessayer » relance le chargement. L'evenement `error` garde ses valeurs (`invalid`, puis la cause).
- `PrPdfViewer`, `PrPdfFieldFiller` et `PrPdfFieldEditor` : quand le worker de PDF.js n'a pas pu etre telecharge, un nouvel essai fonctionne des que le reseau revient, sans recharger la page. Le worker est maintenant demande une premiere fois par `fetch`, puis repris dans le cache du navigateur.
- `PrPdfViewer` : la barre n'affiche plus « sur 0 » quand aucun document n'est ouvert.
- **Imprimer une page en theme sombre donne un texte fonce sur blanc**, au lieu d'un gris tres pale. A l'impression (ou en PDF), le lien « Aller au contenu », la navbar, le menu lateral, `PrFab` et les toasts ne sortent plus, et le contenu de `PrAppShell` prend toute la largeur. Les parties de `PrReveal` pas encore vues a l'ecran sont imprimees aussi, et les passages surlignes de `PrAnnotatedText` prennent leurs couleurs claires. Rien ne change a l'ecran.
- Au premier chargement, les titres et les textes s'affichent dans une police de secours de meme largeur (`fonts.css`) : la page se decale beaucoup moins quand Nunito Sans et Poppins arrivent. L'aspect final ne change pas.
- `PrButton` avec `pulse` : le halo ne fait plus redessiner la page 60 fois par seconde, ce qui economise la batterie des telephones. Il apparait maintenant en fondu au lieu de grandir ; a son maximum, il est identique.
- `PrCarousel` avec `variant="testimonials"` : la rangee ne calcule plus rien quand elle est hors de l'ecran, en pause, ou quand la personne a demande moins d'animations. Elle reprend la ou elle etait, sans saut.
- `styles/editor-content.css` importe apres `styles.css` ne remet plus les petits coins : dans Chrome et Edge, les cartes et les boutons de Formation ont les memes arrondis que les autres apps. Importe seul, il garde ses propres valeurs.
- Dans Chrome et Edge, les ronds et les interrupteurs des squelettes de chargement restent ronds, sans regenerer le squelette des apps. Le README explique comment garder rond un element dessine par une app (`corner-shape: round`).
- Le build affiche le poids compresse de `styles.css` et s'arrete au-dela de 32 ko, pour qu'une hausse ne passe plus inapercue.
- Un theme choisi dans un onglet s'applique aussi aux autres onglets ouverts de la meme app, et a une page retrouvee avec le bouton Retour du navigateur.
- `mountPrismeIsolated()` avec `styles.css` : les reglages de texte de la page hote (majuscules, espacement, alignement, italique, taille du `body`) n'entrent plus dans le composant isole. Un texte sans taille precise prend la taille de texte choisie par le lecteur dans son navigateur.
- `mountPrismeIsolated()` : apres `unmount()`, le meme element peut servir a un nouveau montage, au lieu d'une erreur.
- `mountPrismeIsolated()` n'embarque plus tous les textes francais de Prisme quand le composant n'en affiche aucun : le script de la bulle du chat perd environ 10 Ko compresses.
- README : le script `getPrThemeInitScript()` sert aussi dans une SPA, avec un exemple de plugin Vite et le cas d'une CSP avec nonce.
- README : les tailles en `rem` d'un composant isole suivent toujours la taille de texte de la balise `<html>` de la page hote ; la section « Taille du texte » dit quoi faire. Avec `tokens.css` seul, les reglages de texte de la page entrent aussi : il faut les fixer sur `:host`.
- `PrDialog` : le premier champ recoit aussi le focus a la toute premiere ouverture dans une page Blade, quand ses composants arrivent juste apres la fenetre.
- `PrSheet` et `PrPopover` : la croix se touche sur 44 px sur ecran tactile, comme celle de `PrDialog`.
- **Changement de comportement** - `registerPrisme` : le fondu entre deux pages est coupe par defaut, comme dans cinq des sept apps. `transitions: true` le remet.
- README : les composants de chat (`PrChatThread`, `PrChatMessage`, `PrChatComposer`, `PrChatWindow`, `PrTypingIndicator`) sont annonces « expérimentaux ». Aucune app en ligne ne s'en sert, ils peuvent encore changer apres la 1.0.0.
- `PrPageHeader` : a cote de plusieurs boutons, un mot du titre ou une adresse e-mail n'est plus coupe en deux. Les boutons passent sous le titre avant. Seul un mot plus long que tout l'en-tete se coupe encore.
- `PrHero` : dans une colonne etroite d'un grand ecran, le texte prend toute la largeur du bandeau et l'image passe dessous, au lieu de couper les mots du titre. La mise en page suit maintenant la largeur du bandeau (a partir de 48rem) en plus de celle de l'ecran. Rien ne change pour un bandeau aussi large que la page.
- `PrNavbar` flottante : sur telephone, le bouton du menu reste toujours a cote de la zone `user` quand elle termine la barre. Quand la place manque, par exemple avec « Quitter vite », les deux passent ensemble sous le logo, sans le recouvrir ni couper un mot du titre.
- A l'impression, les fleches et le bouton de pause des carrousels ne sont plus imprimes.
- `PrDialog` : une fenetre rouverte apres un refus du serveur donne le focus au premier champ en erreur, et non plus au premier champ. Il est amene a l'ecran s'il se trouve sous un long texte. Un champ marque `autofocus` par l'app passe toujours avant. Sur un ecran tactile, le champ en erreur est montre sans ouvrir le clavier, et la fenetre ne defile pas s'il est deja visible avec son message.
- `PrTextarea` : une classe de police de l'app (`font-mono`) s'applique au champ, comme sur `PrInput`. Sans classe, rien ne change.
- `PrRichTextEditor` : a 320 px, le bouton de la barre d'outils atteint au clavier est amene en entier a l'ecran, avec son contour.
- `PrRichTextEditor` (variante `blocks`) : sur un petit telephone, la barre affichee au-dessus du texte selectionne reste dans l'ecran et ne fait plus defiler la page de cote.
- `PrRichTextEditor` : le champ « Texte alternatif » laisse vide a l'envoi du formulaire s'arrete sous la barre d'outils collee en haut, avec son libelle, au lieu d'etre cache derriere, meme si l'image a fini de s'envoyer pendant qu'un autre onglet etait affiche. Il en va de meme pour les autres champs des panneaux de l'image et du tableau.
- `PrCommand` : le contour de focus de la recherche entoure toute la ligne, il n'est plus coupe en haut.
- `PrFileUpload` : apres un « Réessayer » reussi, le contour de focus du nom du fichier ne recouvre plus la taille. Chaque ligne de la liste gagne 2 px de hauteur.
- Squelette de page : sur telephone, la place du bouton « Menu » est gardee en haut du menu lateral, les icones ne descendent plus quand la page est prete. Pour un menu avec `:collapsible="false"`, qui n'a pas ce bouton, ajoutez `pr-sk-page__sidebar--no-menu-button`.
- Squelettes de `PrRadioGroup`, `PrCheckboxGroup`, `PrSwitch` et `PrCheckbox` : les barres grises retrecissent avec leur colonne au lieu d'en sortir.

## 1.0.0-rc.29 (2026-12-24)

Vingt-neuvieme version candidate, sous le tag npm `next`. De quoi envoyer un PDF en signature : l'afficher, y poser des champs par glisser-deposer, les faire remplir, signer, et montrer le journal des etapes. Aucun changement cassant. Les composants PDF sont dans une nouvelle entree, `@oremis/prisme/pdf`, qui demande `pdfjs-dist` : une app qui ne l'importe pas n'a rien a installer.

### Nouveautes

- **Nouvelle entree `@oremis/prisme/pdf`** (`pdfjs-dist` en `peerDependencies` optionnelle, plugin `PrismePdf`, `configurePrPdf({ workerSrc })` a appeler une fois).
- **Nouveau `PrPdfViewer`** : les pages d'un PDF (adresse, `File` ou octets) qui defilent, miniatures sur un ecran large, zoom de 50 % a 400 %, aller a une page. Texte selectionnable et lu par les lecteurs d'ecran, une page scannee le signale. Seules les pages proches de l'ecran sont dessinees. PDF protege ou illisible explique en clair. Slot `page` pour poser quelque chose sur chaque page.
- **Nouveau `PrPdfFieldEditor`** : sept types de champs (signature, paraphe, date, nom, e-mail, texte, case a cocher) a glisser sur les pages, chacun pour un signataire (couleur et nom). Deplacement d'une page a l'autre, coins, defilement pres des bords, tout au clavier et en chiffres aussi. Positions en pourcentage de la page affichee. Signale les signataires sans champ signature.
- **Nouveau `PrPdfFieldFiller`** : la vue du signataire. « Champ suivant », progression, une signature faite une fois et posee d'un clic sur les autres champs, champs automatiques, champs des autres en gris.
- **Nouveau `PrSignaturePad`** (entree principale) : dessiner, ecrire son nom ou importer une photo dont le papier est retire. PNG transparent coupe au trace.
- **Nouveau `PrTimeline`** (entree principale) : une liste d'etapes datees, avec icone, ton et details (adresse IP, navigateur).
- `fonts.css` : police Allura pour la signature ecrite, telechargee seulement quand elle sert.

## 1.0.0-rc.28 (2026-12-18)

Vingt-huitieme version candidate, sous le tag npm `next`. Une fenetre ouverte depuis un volet passe enfin au-dessus de lui : chaque couche (volet, fenetre, confirmation, menus, toasts) a son niveau dans des tokens `--pr-z-*`. Aucun changement cassant. A verifier dans les apps : retirer les `z-index` poses a la main sur les volets et les fenetres.

### Corrections

- **Une fenetre ouverte depuis un volet passe au-dessus du volet**, quel que soit l'ordre du DOM : une image agrandie (`PrImageViewer`) dans le dossier d'un `PrWorkspace` ouvert en `PrSheet` sur un telephone s'ouvrait derriere le volet. `PrSheet` et `PrDialog` etaient au meme niveau (90) ; a niveau egal, le dernier dans `<body>` l'emporte, et le portail de la visionneuse, monte avec le dossier avant d'etre deplace dans le volet, venait avant celui du volet. Chaque couche a maintenant son niveau, dans de nouveaux tokens : `--pr-z-sheet-overlay` 70 et `--pr-z-sheet` 75 (`PrSheet`, donc aussi `PrNavbarMenu` et le volet de `PrWorkspace`), `--pr-z-dialog-overlay` 80 et `--pr-z-dialog` 85 (`PrDialog`), `--pr-z-alert-dialog-overlay` 88 et `--pr-z-alert-dialog` 90 (`PrAlertDialog`, une confirmation demandee depuis l'un ou l'autre), `--pr-z-floating` 95 (menus de `PrSelect`, `PrCombobox` et `PrDropdownMenu`, `PrPopover`, `PrTooltip`, `PrHoverCard`, editeur de `PrImageAnnotator` : toujours au-dessus de ce qui les ouvre) et `--pr-z-toast` 100. La navbar (50), la sidebar et `PrFab` restent dessous. A verifier dans les apps : retirer les `z-index` poses a la main sur `.pr-sheet`, `.pr-sheet__overlay`, `.pr-dialog` ou leurs voiles ; une couche de l'app se place par rapport aux tokens (`calc(var(--pr-z-dialog) - 1)`). Un volet ouvert depuis une fenetre reste dessous.

## 1.0.0-rc.27 (2026-12-18)

Vingt-septieme version candidate, sous le tag npm `next`. Les briques d'un examen « etude de cas » corrige par un examinateur : un dossier a consulter a cote du travail (`PrWorkspace`), des images en grand (`PrImageViewer`, `PrDialog` `size="full"`), un lecteur video et audio avec reperes (`PrMediaPlayer`), un texte a surligner (`PrAnnotatedText`, entree `./editor`), des zones sur une image (`PrImageAnnotator`), un tableau a remplir (`PrEditableTable`), une frise (`PrSortableList` `max`), un chrono (`PrCountdown`), l'enregistrement automatique (`usePrAutosave`, `PrSaveStatus`) et la grille d'evaluation, par niveaux ou en points (`PrRubric`). Aucun changement cassant. A verifier dans les apps : les attributs poses sur un `PrDialog` (classe, ecouteurs) arrivent maintenant sur la fenetre elle-meme, ils etaient perdus avant.

### Nouveautes

- **Nouveau `PrWorkspace`** : deux volets cote a cote, un dossier de reference (slot `reference`) et le travail (slot par defaut), chacun avec son propre defilement, pour une etude de cas ou une correction (la copie a gauche, la grille a droite). Hauteur de l'ecran sous la navbar de `PrAppShell` (`offset`, `height` ou `--pr-workspace-height`), `ratio` `5/7`, `1/1` ou `7/5`, `reference-side` `start` ou `end` (l'ordre du DOM suit le cote : l'ordre de tabulation suit ce que l'on voit), `min-pane-width`. `resizable` (desactive par defaut) ajoute un separateur au pointeur et au clavier (fleches, Debut, Fin ; `role="separator"`), la largeur gardee sous `storage-key`. Sous 720 px de large (la largeur du composant, pas de l'ecran : `breakpoint`), seul le travail s'affiche ; un bouton colle en bas, « Voir le dossier » (`open-label`, `count`), ouvre le dossier dans un `PrSheet` (`sheet-side`, en bas par defaut) et reprend le focus a la fermeture. Le dossier n'est rendu qu'une fois, deplace entre le volet et le panneau : l'onglet ouvert, le defilement ou une image agrandie sont gardes. `v-model:open`, `layout` (`auto`, `columns`, `single`), `framed`. Deux regions nommees (`reference-label`, `main-label`), sans second `main`. Nouveaux types `PrWorkspaceProps`, messages `workspace.*`.
- **Nouveau `PrCountdown`** : un compte a rebours pour une epreuve chronometree. Le serveur donne les secondes restantes (`remaining-seconds`), l'heure de fin est gardee et chaque seconde est recalculee sur l'horloge (`Date.now`), jamais en comptant les ticks : un onglet en arriere-plan ou un ordinateur en veille finit a l'heure. `mm:ss`, `h:mm:ss` au-dela d'une heure. Etats avertissement (`warning-at`, 10 min par defaut) et danger (`danger-at`, 1 min) dits en toutes lettres (« Moins de 10 minutes ») et par une autre icone, pas par la couleur seule. `role="timer"` sans annonce a chaque seconde ; quelques rappels calmes aux lecteurs d'ecran (`reminders`, 10, 5 et 1 minute par defaut), ceux deja passes a l'ouverture ne sont pas lus. `paused`, slot `hint`, evenements `expire` (une seule fois) et `tick`. Avec `form` (id d'un formulaire, pour Blade), le formulaire est envoye a zero (`requestSubmit`). Nouveaux types `PrCountdownProps`, `PrCountdownTone`, messages `countdown.*`.
- **Nouveau `usePrAutosave`** : enregistre une valeur apres une pause de saisie (`debounce`) avec la fonction `save(value)` de l'app. Une copie est gardee dans le navigateur (`storageKey`) a chaque changement et restauree au demarrage si elle n'a jamais atteint le serveur et qu'elle est plus recente que sa valeur (`serverSavedAt`). Un echec est reessaye de plus en plus tard (`retryDelay`, `maxRetryDelay`) ; sans reseau, l'envoi attend l'evenement `online`. Renvoie `status` (`idle`, `saving`, `saved`, `offline`, `error`), `lastSavedAt`, `pending`, `restored`, `error`, `flush()`, `clear()` et `stop()`. Supporte un `localStorage` indisponible (navigation privee). Nouveaux types `PrAutosaveOptions`, `PrAutosaveReturn`, `PrAutosaveStatus`.
- **Nouveau `PrSaveStatus`** : l'etat de `usePrAutosave` en une ligne, icone et texte : « Enregistre il y a 5 s » (rafraichi par pas de 5 s, sans annonce), « Enregistrement... », « Hors ligne : enregistre sur cet appareil », « Echec de l'enregistrement, nouvel essai... » et un bouton « Reessayer » (`retryable`, evenement `retry`). Les lecteurs d'ecran n'entendent que ce qui change la situation : hors ligne, echec, retour a la normale. Nouveau type `PrSaveStatusProps`, messages `saveStatus.*`.
- **`PrFileUpload` : apercus, ordre et champs par fichier**, pour une galerie d'images (le dossier d'une etude de cas). Aucun changement cassant : sans les nouvelles props ni le slot, le composant s'affiche comme avant. `previews` montre une miniature devant chaque image (URL locale creee avec `URL.createObjectURL`, liberee quand le fichier est retire ou le composant demonte ; decorative, `alt=""`, le nom du fichier etant ecrit a cote) et une icone de son type devant les autres fichiers. `sortable` change l'ordre des fichiers avec `PrSortableList` (clavier, souris, toucher, boutons « Monter » / « Descendre », memes annonces) ; le `v-model` et les fichiers postes suivent l'ordre. Le slot `file` (`{ file, index, fileKey, nameId }`) ajoute les champs de l'app sous chaque fichier, dans un groupe nomme par le nom du fichier : une legende et un texte alternatif obligatoire, envoyes en `images[0][alt]`. Avec l'un d'eux, boutons de 44 px et, sous 28rem de large, poignee et boutons au-dessus du fichier (rien ne deborde a 320 px). Nouveau type `PrFileUploadFileSlotProps`, message `fileUpload.fileList`.
- **Nouveau `PrImageAnnotator`** : des rectangles traces sur une image, comme dans Paint, pour reperer des elements d'une capture ou d'un plan (etude de cas), chacun avec une etiquette (`tags` : `value`, `label`, `color`) et un commentaire. Zones `{ id, x, y, width, height, tag?, comment? }` en pourcentage de l'image (0 a 100), justes a toutes les tailles d'ecran, verifiees et gardees dans l'image. Bouton bascule « Tracer une zone » (`aria-pressed`) : glisser trace une zone ; `touch-action: none` seulement dans ce mode, le doigt fait defiler la page sinon. La zone choisie se deplace en la glissant et se redimensionne par ses coins (24 px, 44 px au toucher) ; Echap annule un glisser. Clavier : « Ajouter une zone » cree une zone au centre ; chaque zone est un bouton et un arret de Tab ; fleches pour deplacer (1 %), Maj + fleches pour redimensionner, Ctrl ou Cmd pour un pas de 10 %, Entree pour l'etiquette et le commentaire (popover), Suppr pour supprimer ; aide ecrite sous l'image. Zones numerotees (badge et bordure, jamais la couleur seule) et liste sous l'image (numero, etiquette, commentaire, boutons Modifier et Supprimer). Annonces polies : ajoutee, deplacee ou redimensionnee (en fin de mouvement), enregistree, supprimee. `readonly` pour l'examinateur (popover de lecture), `max-zones`, `min-size`, `image-max-height`, `width`, `height`, `label`, `expandable` (« Agrandir » ouvre l'image et ses zones dans un `PrDialog` `size="full"`). `v-model`, `default-value` ; en Blade, `name` envoie les zones en JSON dans un champ cache. Nouveaux types `PrImageAnnotatorProps`, `PrImageAnnotatorZone`, `PrImageAnnotatorRect`, `PrImageAnnotatorTag`, constante `PR_IMAGE_ANNOTATOR_MIN_SIZE`, messages `imageAnnotator.*`.
- **Nouveau `PrImageViewer`** : une galerie de miniatures et une visionneuse qui prend l'ecran (`PrDialog` `size="full"`), pour les documents d'une etude de cas (captures, plans, pages de PDF converties en images). Chaque miniature est un bouton « Agrandir : » suivi du texte alternatif (cible de 44 px, grille `auto-fill` sans debordement a 320 px). Le titre de la visionneuse est la legende, sinon le texte alternatif ; la legende et le texte alternatif sont ecrits sous l'image. « Image 2 sur 5 » est affiche et annonce a chaque changement d'image. Boutons precedente et suivante, sans boucle (`aria-disabled` aux extremites, le focus reste sur le bouton) ; zoom de 50 % a 400 % par les boutons -, + et « Ajuster », Ctrl + molette, pincement, double clic ou double tap ; deplacement de l'image agrandie a la souris, au doigt et aux fleches ; balayage pour changer d'image. Regle des fleches : elles changent d'image tant que l'image tient dans son cadre (zoom de 100 % ou moins), elles la deplacent au-dela ; + et - zooment, 0 ajuste, Debut et Fin vont a la premiere et a la derniere image. Echap ferme et rend le focus a la miniature de la derniere image vue. `v-model` (index ouvert ou `null`), `default-value`, `thumbnails`, `aria-label` ; un `alt` vide est signale dans la console. Nouveaux types `PrImageViewerProps`, `PrImageViewerImage`, constantes `PR_IMAGE_VIEWER_MIN_ZOOM` et `PR_IMAGE_VIEWER_MAX_ZOOM`, messages `imageViewer.*`.
- **Nouveau `PrMediaPlayer`** : un lecteur video ou audio pour les documents d'une etude de cas (mise en situation filmee, message vocal fictif). Sous-titres WebVTT (`tracks`, bouton « Sous-titres » et choix de la langue ; sous les controles pour un audio), transcription en texte ou en passages minutes (`transcript`) a cote de la video sur grand ecran, dessous et repliable sur telephone, passages cliquables, passage en cours mis en evidence sans annonce, recherche sans accents. Controles Prisme sur l'element natif (lecture, reculer et avancer de 10 s, position dite en toutes lettres, son et volume, vitesse 0,75 a 1,5, plein ecran du lecteur entier), cibles de 44 px, raccourcis clavier quand le focus est dans le lecteur (Espace, K, fleches, M, C, F) sans prendre les touches des champs. Pas de lecture automatique. Reperes minutes en `v-model` (`[{ id, time, label, comment }]`, tries par temps) : « Poser un repere ici » (pause automatique, `pause-on-marker`), titre et commentaire, liste « Aller a », modifier, supprimer, et boutons sur la barre de position ; `readonly` pour l'examinateur, `name` pour un formulaire Blade (JSON). Telechargement seulement avec `downloadable`. Une video sans sous-titres ou un media sans transcription le signale dans la console (RGAA 4.1, 4.3). Nouveaux exports `formatMediaTime`, `spokenMediaTime`, `sortMediaMarkers`, `PR_MEDIA_PLAYER_RATES`, types `PrMediaMarker`, `PrMediaTranscriptSegment`, `PrMediaPlayerTrack`, `PrMediaPlayerSource`, et textes `mediaPlayer` (fr, en).
- **`PrDialog` : `size="full"`.** Tout l'ecran d'un telephone (100dvh, sans marge ni coins arrondis), presque tout celui d'un ordinateur (une marge de `--pr-space-4`) ; le corps defile toujours. Les attributs et les ecouteurs poses sur `PrDialog` (`class`, `@keydown`, `@close-auto-focus`, `aria-describedby`...) vont maintenant sur la fenetre elle-meme : ils etaient perdus sur `DialogRoot`, qui ne rend aucun element.
- **Nouveau `PrRubric`** : la grille d'evaluation d'un examinateur (examen pratique, etude de cas). Une ligne par critere (`criteria` : `id`, `label`, `description`, `points`, `eliminatory`, `group`, `descriptors` par niveau), une colonne par niveau (`levels`, par defaut « Non acquis » 0, « Partiel » la moitie, « Acquis » tous les points ; `factor` ou `points` fixes). Tableau sur grand ecran, cartes empilees sur telephone (selon la largeur du composant, sans defilement horizontal a 320 px). Chaque critere est un groupe de boutons radio natifs nomme par le critere : Tab pour entrer, fleches pour choisir. Le niveau choisi est dit par la bordure, une coche et le texte, pas par la couleur seule. Total en points et en pourcentage, arrondis a la francaise (« 12,5 / 20 points (62,5 %) »), annonce poliment apres chaque choix ; le verdict n'est relu que s'il change. Verdict `passed`, `failed`, `eliminated` (critere eliminatoire non acquis, signale a cote du critere), `incomplete` (« 2 criteres a noter ») ou `graded`, avec `pass-threshold` en % ou en points (`threshold-unit`). `suggested` marque un niveau suggere sans le choisir. Points saisis a la main : `scoring` (`levels` par defaut, `points` pour taper un nombre de points sans niveau, `both` pour ajuster les points d'un niveau), pour toute la grille ou par critere, `v-model:points`, `default-points`, `points-step` (0,5 par defaut) ; nouvelle fonction `manualPoints`, nouveaux types `PrRubricScoring`, `PrRubricPoints`. Commentaires par critere (`with-comments`, `v-model:comments` ou slot `comment`), `readonly` pour montrer le resultat au candidat, erreurs du serveur par critere (`errors`), `required`, `disabled`. En Blade, `name="grading"` envoie `grading[critere]=niveau`, `points-name` les points (champs caches), `comments-name` les commentaires. `v-model`, `default-value`, evenement `change` et slot `summary` avec le resultat. Nouvelle fonction `computeRubric` (le meme calcul hors du composant), nouveaux types `PrRubricProps`, `PrRubricCriterion`, `PrRubricLevel`, `PrRubricValue`, `PrRubricResult`, `PrRubricCriterionResult`, `PrRubricStatus`, `PrRubricThresholdUnit`, messages `rubric.*`.
- **`PrBadge` : `variant="purple"`**, une couleur de categorie (pas un etat) pour distinguer un type de contenu, par exemple « Etude de cas » a cote des QCM et des examens pratiques. Texte a 4,5:1 au moins sur sa teinte et sur la surface, en clair comme en sombre (verifie par `contrast.test.ts`). Nouvelle palette `--pr-purple-50` a `--pr-purple-900` et tokens `--pr-color-purple`, `--pr-color-purple-soft`, `--pr-color-purple-border`.
- **Nouveau `PrEditableTable`** : un tableau a remplir (la chronologie d'une etude de cas, les acteurs et leurs roles). Colonnes typees (`columns` : `key`, `label`, `type` `text`, `textarea`, `number`, `date` ou `select` avec `options`, `required`, `width`, `hint`, `placeholder`, `min`, `max`, `step`), lignes en `v-model` (un tableau d'objets) ou `default-value` dans un formulaire Blade. « Ajouter une ligne » place le focus dans la premiere cellule de la nouvelle ligne ; « Supprimer la ligne N » le place dans la ligne voisine (ou sur le bouton d'ajout) et propose « Annuler la suppression », sans limite de temps, jusqu'a la prochaine ligne ajoutee ou supprimee. `min-rows` (lignes vides ajoutees au depart, jamais supprimables), `max-rows` (le bouton d'ajout dit la limite). Chaque champ s'appelle « Colonne, ligne N ». `name` envoie `name[0][key]` ; `errors` prend le sac d'erreurs de Laravel (`name.0.key`) et garde chaque erreur sur sa ligne apres une suppression, `errors[name]` s'affiche sous le tableau. `readonly` montre les valeurs en texte (libelle du choix, date en toutes lettres). Un vrai tableau quand le composant a la place (requete de conteneur, 42rem), une carte par ligne avec les libelles visibles en dessous : aucun defilement horizontal a 320 px. Textes en francais et en anglais (`editableTable`).
- **`PrSortableList` : `max`**, le nombre d'elements qu'une liste accepte, pour une frise chronologique dont chaque case (une date) prend un evenement. Aucun changement cassant : sans `max`, rien ne change. Une liste pleine refuse un element venu d'une autre liste : au pointeur, elle s'entoure de rouge et affiche « Cette case est pleine » (icone et texte, `full-text`), l'element lache dessus revient a sa place ; au clavier et avec les boutons « Monter » / « Descendre », la case pleine est sautee pour la suivante qui a de la place, et si aucune n'en a, l'element ne bouge pas. Chaque refus est annonce (« Septembre : cette case est pleine. », `sortableList.full`). Story « Frise chronologique ».
- **Nouveau `PrAnnotatedText`** (entree `@oremis/prisme/editor`) : lire un texte et en surligner des passages, avec une etiquette et un commentaire, sans jamais le modifier (le document d'une etude de cas, la copie d'un candidat commentee par l'examinateur). Les annotations viennent de l'app (`v-model`) : `{ id, from, to, quote: { exact, prefix, suffix }, tag?, color?, comment? }`, positions en caracteres du texte brut et citation facon W3C Web Annotation (retrouvee par la citation d'abord, la position departageant plusieurs occurrences, puis sans tenir compte de la casse ni des espaces). Elles sont dessinees par des decorations ProseMirror ; une annotation introuvable est signalee (evenement `orphans`, liste « Passages introuvables ») sans rien casser. Sur une selection (souris, doigt, Maj + fleches), un menu sous le passage propose les etiquettes (`tags`) ou « Surligner », et « Commenter » (evenement `create`) ; un clic ou Entree sur un surlignage ouvre son menu (evenement `select`) : modifier le commentaire, changer l'etiquette, supprimer (`update`, `remove`). `select-by="sentence"` prend des phrases entieres, au doigt ou aux fleches (`Intl.Segmenter`, la ponctuation sans lui). `readonly` pour montrer le resultat. `list` (ou le slot `list`) liste les passages et mene a chacun ; slot `annotation` dans le menu, `openAnnotation(id)` expose. Texte en lecture seule avec un vrai curseur (`role="textbox"`, `aria-readonly`, `inputmode="none"`), surlignages en `<mark>` avec `aria-description`, couleur jamais seule (un soulignement par etiquette, legende, numeros), contrastes verifies en clair et en sombre, menu au clavier dans le flux, rien ne deborde a 320 px. Nouvelles extensions `PrAnnotations` et `PrReadingGuard`, fonctions `annotationTextIndex`, `anchorAnnotation`, `anchorQuote`, `resolveAnnotations`, `describeTextRange`, `sentenceRanges`, constantes `PR_ANNOTATION_COLORS` et `PR_ANNOTATION_UNDERLINES` (aussi `@oremis/prisme/tiptap/annotations`), types `PrAnnotation`, `PrAnnotationQuote`, `PrAnnotationColor`, `PrAnnotationUnderline`, `PrAnnotationTag`, `PrAnnotatedTextProps`, `PrAnnotatedTextListItem`, messages `annotatedText.*`.

## 1.0.0-rc.26 (2026-12-15)

Vingt-sixieme version candidate, sous le tag npm `next`. Un selecteur de couleurs large, `PrColorPicker`, et son usage dans l'editeur sur demande (`colors="extended"`), pour les e-mails ou la communication a besoin de ses propres couleurs. Aucun changement cassant : sans la nouvelle prop, l'editeur garde sa palette fermee. A verifier dans les apps qui passent `colors="extended"` : le nettoyeur HTML doit garder `mark` avec ses attributs `data-color` et `style` (`background-color`).

### Nouveautes

- **Nouveau `PrColorPicker`** : les couleurs de la Charte OREMIS 2026 avec le noir et le blanc, une palette de onze teintes en cinq nuances (du tres clair au tres fonce), les couleurs recentes (gardees dans le navigateur, cle `recent-key`) et une couleur personnalisee (code `#rrggbb` ou carre de couleur du navigateur). Un apercu « Aa » et une phrase disent si le texte reste lisible (contraste WCAG 1.4.3, 4,5:1 par defaut, prop `min-contrast`), contre la couleur `against` : un texte sur un fond (`mode="text"`) ou un fond sous un texte (`mode="background"`, pour un bouton). Les nuances trop pales ou trop sombres restent proposees, leur nom dit « peu lisible ». Au clavier, chaque groupe est un arret de Tab, les fleches se deplacent dans la grille sans choisir, Entree choisit. Evenement `pick` a chaque choix, pour fermer un popover. Nouveaux types `PrColorPickerProps`, messages `colorPicker.*`.
- **Utilitaires de couleur** exportes par `@oremis/prisme` : `parseColor`, `toHexColor`, `contrastRatio`, `relativeLuminance`, `readableOn`, `PR_MIN_TEXT_CONTRAST`, `PR_MIN_LARGE_TEXT_CONTRAST`, et la palette `PR_BRAND_COLORS`, `PR_PALETTE_HUES`, `PR_PALETTE_SHADES`, `PR_BLACK_WHITE`.
- **`PrRichTextEditor` : `colors="extended"`.** Les boutons « Couleur du texte » et « Couleur de surlignage » ouvrent un `PrColorPicker` dans un popover ; le surlignage devient multicolore. Une barre sous chaque bouton montre la couleur en cours. Le texte s'affiche sur un « papier » blanc dans les deux themes, comme il sera lu dans un e-mail (une couleur libre n'a pas de nuance pour le theme sombre). Le verificateur signale en plus les passages peu lisibles (texte sur son surlignage, ou sur le blanc). Nouvelle option `checkContrast` de `contentIssues(doc, imageType, options)`, nouveau compteur `lowContrastText` de `PrContentIssues` (a 0 sans l'option), messages `richTextEditor.highlightColor`, `removeHighlight` et `lowContrastText`.

### Corrections

- **`PrPopover` jamais plus haut que l'ecran** : au-dela de la place disponible, son contenu defile. Un popover trop haut depassait de l'ecran et passait d'un cote a l'autre de son bouton quand son contenu changeait, sous le pointeur (un clic tombait a cote).
- **`PrRichTextEditor` : pas de barre de mise en forme sur un bloc selectionne en entier** (un bloc d'une app, un separateur) : il n'a pas de texte a mettre en gras.

## 1.0.0-rc.25 (2026-12-14)

Vingt-cinquieme version candidate, sous le tag npm `next`. Le reste de l'audit d'accessibilite de la rc.7 : legendes des tableaux et des images, palette de couleurs contrastees et verificateur plus complet dans l'editeur, liens du resume d'erreurs vers les champs, `PrCheckboxGroup`, infobulles de la sidebar reduite, mention de conformite dans `PrFooter`. Les champs d'une meme ligne ont la meme hauteur, les portails restent styles dans `mountPrismeIsolated()`, `PrNumberInput` se pilote au clavier, et des tests d'interaction couvrent tous les composants interactifs. Aucun changement cassant. A verifier dans les apps qui enregistrent le HTML de l'editeur : le nettoyeur doit garder `caption`, `figure`, `figcaption` et la propriete `color` (en `rgb(...)`).

### Nouveautes

- **Slot `append` sur `PrInput`, `PrSelect` et `PrCombobox`** : un bouton a cote du champ, sur la ligne du controle. Il reste aligne sur la boite de saisie quand une aide ou une erreur s'affiche dessous (avant, en `items-end`, il s'alignait sur le bas du texte d'aide). Sans le slot, rien ne change.

- **`PrErrorSummary` : liens vers les champs** (modele GOV.UK, RGAA 11.10). Chaque message qui connait son champ (`errorList` de `usePrForm`, ou le sac d'erreurs de Laravel `$errors->toArray()`, desormais accepte) est un lien qui place le focus dans le champ, trouve par son `id` puis par son `name` (`documents.0` comme `documents[]`). Nouvelle prop `focus-on-show` : le resume prend le focus a son apparition. Nouveau type `PrErrorBag`.

- **`PrDataTable` : `filter-label`**, un libelle visible au-dessus du champ de recherche (RGAA 11.2). Sans lui, rien ne change : le champ reste nomme par son placeholder.

- **Nouveau `PrCheckboxGroup`** : plusieurs cases a cocher pour une question, dans un `fieldset` dont la `legend` est la question (RGAA 11.5), avec aide, erreur et asterisque. `v-model` recoit les valeurs cochees dans l'ordre des options ; en Blade, `name="roles[]"` les envoie en tableau. Nouveaux types `PrCheckboxGroupProps`, `PrCheckboxOption`.

- **Sidebar repliee : le libelle de chaque entree dans une infobulle**, au survol comme au focus clavier (RGAA 10.4). Avant, il n'etait que dans un attribut `title`, montre par le navigateur au survol seulement, apres un delai.

- **`PrFooter` : `accessibility`**, la mention obligatoire de l'etat de conformite d'un site public (« Accessibilite : partiellement conforme », RGAA), en tete des liens legaux et liee a la declaration d'accessibilite. Nouveau type `PrFooterAccessibility`. Plutot qu'un composant `PrSiteFooter` en plus, `PrFooter` porte deja les liens attendus (mentions legales, plan du site, contact) dans `legal-links`.

- **`PrNumberInput` au clavier**, comme un « spinbutton » (WAI-ARIA APG) : les fleches haut et bas avancent d'un pas, arrondi au pas (0,1 + 0,2 = 0,3) et borne par `min` et `max` ; Page haut et Page bas de dix pas ; Debut et Fin vont au minimum et au maximum. Le champ et le `v-model` suivent aussitot. Les fleches etaient laissees au navigateur (sans arrondi, et sans `v-model` dans les tests), Page et Debut/Fin ne faisaient rien. Sur telephone, le clavier est numerique, ou decimal pour un pas decimal (celui du navigateur reste quand la valeur peut etre negative, le seul qui ait le signe moins sur iOS).

### Corrections

- **`PrRichTextEditor` : verificateur plus complet** (EN 301 549 11.8.4). En plus des images sans texte alternatif, l'editeur signale sous le texte les titres qui sautent un niveau (un « Sous-titre » sans « Titre » au-dessus) et les tableaux sans ligne d'en-tete. Nouvelle fonction `contentIssues(doc)` et type `PrContentIssues` (`@oremis/prisme/editor`), messages `richTextEditor.skippedHeadings` et `tablesWithoutHeaders`.
- **`PrRichTextEditor` : legende des images.** Le panneau de l'image propose une « Legende (facultative) », affichee sous l'image dans l'editeur et ecrite en `<figure><img><figcaption>`. La `figcaption` d'une figure ouverte dans l'editeur (WordPress) devient cette legende, au lieu d'un paragraphe detache de l'image. Commande `setImageCaption` sur `AccessibleImage`. Le nettoyeur HTML des apps doit garder `figure` et `figcaption`.
- **`PrRichTextEditor` : legende des tableaux et largeur des colonnes au clavier.** Le bouton « Legende et colonnes du tableau », actif dans un tableau, ouvre un panneau : la legende (`<caption>`, RGAA 5.4), affichee au-dessus du tableau dans l'editeur comme sur la page, et la largeur de la colonne courante (etroite, moyenne, large, automatique), qui ne se reglait qu'en glissant sa bordure a la souris. Nouveau noeud `AccessibleTable` (commandes `setTableCaption` et `setColumnWidth`) et `PR_COLUMN_WIDTHS`, exportes par `@oremis/prisme/editor`. Le nettoyeur HTML des apps doit garder l'element `caption`.
- **`PrRichTextEditor` : palette de couleurs fermee.** Le selecteur de couleur libre (`<input type="color">`) laissait ecrire du jaune pale sur blanc. Le bouton « Couleur du texte » ouvre maintenant un menu de six couleurs lisibles sur fond clair (4,5:1), affichees dans une teinte plus claire en theme sombre par `editor-content.css`. Les couleurs deja enregistrees hors palette restent affichees telles quelles. Nouveaux exports `PR_TEXT_COLORS`, `textColorNamed` et le type `PrTextColorName` (`@oremis/prisme/editor`), message `richTextEditor.textColorName`. Dans les menus de la barre d'outils, Entree choisit l'element sans ajouter de retour a la ligne dans le texte.
- **`mountPrismeIsolated()` : les parties flottantes gardent les styles de Prisme.** Les menus de `PrSelect`, `PrCombobox` et `PrDropdownMenu`, `PrDialog`, `PrSheet`, `PrAlertDialog`, `PrPopover`, `PrHoverCard` et `PrTooltip` se teleportaient dans le `<body>` du document, hors du shadow root, donc sans style. Ils vont maintenant dans un conteneur a l'interieur du shadow root, renvoye en `portalTarget`. La racine de l'app montee est desormais un `ConfigProvider` de reka-ui qui enveloppe le composant.
- **`PrStepper`** : l'etat « Etape 2 sur 4 » en francais etait masque a tous (`display: none`) avec celui, en anglais, de reka-ui : dans une variante Tailwind arbitraire, les `_` de `.pr-stepper__status` deviennent des espaces et le selecteur visait aussi la ligne francaise. Il est de nouveau lu par les lecteurs d'ecran. Les etapes a venir prennent enfin leur style attenue (reka-ui les marque `data-state="inactive"`, pas `incomplete`).
- **Tests d'interaction** sur les composants interactifs qui n'en avaient pas : `PrTooltip`, `PrHoverCard`, `PrDatePicker`, `PrCommand`, `PrThemeToggle`, `PrSlider`, `PrNumberInput`, `PrTagInput`, `PrTextarea`, `PrToggle`, `PrRadioGroup`, `PrStepper` et `PrFileUpload` (clavier, souris, etats ARIA, envoi dans un formulaire natif).
- **`PrSlider` desactive** : le curseur (`role="slider"`) porte maintenant `aria-disabled="true"`. Il n'etait que grise et retire de l'ordre de tabulation, et un lecteur d'ecran l'annoncait comme utilisable.
- **`PrCombobox` a valeur unique aussi haut qu'un `PrInput` ou un `PrSelect`** : sa boite ajoutait sa propre marge verticale a celle de l'input, et sa fleche passait sous l'input dans une colonne etroite. Une rangee de filtres n'etait pas alignee. La marge et le retour a la ligne ne servent plus qu'aux etiquettes d'un combobox multiple. Une app qui le contournait en CSS (`.pr-combobox__anchor:not(:has(.pr-combobox__tag))`) peut retirer ce contournement.


### Dependances

- tiptap 3.31.3 -> 3.35.2 (versions testees ; les `peerDependencies` acceptent toujours `^3.31.3`, mais tous les paquets tiptap d'une app doivent avoir la meme version), `tiptap-extension-resize-image` 1.5.1, `reka-ui` 2.12.0, `@lucide/vue` 1.91.0, Storybook 10.6.10, Vite 8.4, Vue 3.5.47, Tailwind 4.3.5, Playwright 1.66 et les outils de lint et de type. `npm audit` ne trouve plus aucune faille (`cross-spawn` critique corrige ; `glob` et `minimatch` de `js-beautify`, utilise par `@vue/test-utils`, forces a des versions corrigees par `overrides`).
- Avec `reka-ui` 2.12, la liste d'options de `PrCombobox` (`role="listbox"`) n'avait plus de nom accessible : elle porte maintenant celui du champ (`aria-labelledby` vers son libelle, sinon son `aria-label` ou son placeholder).
- Non mis a jour, migrations a part : Storybook 11, Vitest 5, TypeScript 7, jsdom 29, `@types/node` 26, et `eslint-plugin-vue` 10.13 (sa chaine de dependances facultatives, jusqu'a `vite-plus`, bloque la resolution de npm).
## 1.0.0-rc.24 (2026-12-09)

Vingt-quatrieme version candidate, sous le tag npm `next`. Placer ce qu'on veut ou on veut dans `PrNavbar`, des menus de navigation qui s'ouvrent au survol, des sections repliables qui glissent. Aucun changement cassant : sans `layout`, la barre est la meme qu'avant. Les groupes de `PrNavigationMenu` s'ouvrent maintenant aussi au survol.

### Nouveautes

- **`PrNavbar` : `layout` place chaque zone ou l'on veut**, barre des apps comme barre flottante d'un site. La liste, dans l'ordre, des zones : `brand`, `nav`, `actions`, `user`, `spacer` (la place libre, qui pousse ce qui suit au bout ; deux `spacer` centrent ce qui est entre eux) et tout nom de slot de l'app (`<template #signaler>`), place comme les actions et range dans le menu mobile de la barre flottante. Par defaut `['brand', 'nav', 'spacer', 'actions', 'user']`. Une zone absente de la liste n'est pas affichee. L'ordre visuel reste celui du DOM, donc celui du clavier et des lecteurs d'ecran (WCAG 1.3.2, 2.4.3). Le site public d'OREMIS met ainsi « Faire un signalement » juste apres son menu. Nouveau type `PrNavbarZone`.
- Les marges entre les zones passent de `margin-left` a `margin-inline-start` : une app qui les ecrasait en CSS par `margin-left` doit suivre.
- **Menus de la navigation ouverts au survol** : dans `PrNavigationMenu` horizontal, un groupe (« Qui sommes-nous ? ») ouvre son menu des que la souris s'y pose (100 ms), un seul a la fois, et le referme quand elle a quitte le bouton et le menu (250 ms). Le menu reste ouvert sous la souris et Echap le ferme (WCAG 1.4.13). Le tactile et le clavier l'ouvrent comme avant ; un clic l'epingle. Ouvert a la souris, il ne prend pas le focus ; Entree, Espace ou fleche bas y entrent. Active par defaut (`:open-on-hover="false"` pour le clic seul). Vient de `PrDropdownMenu` `open-on-hover`, utilisable seul ; le menu ouvert au survol n'est pas modal.
- **Sections repliables de `pr-editor-content` qui glissent** : un `<details>` s'ouvre et se ferme en douceur (hauteur et fondu, 320 ms) au lieu d'apparaitre d'un coup. Chrome et Edge animent la hauteur ; Firefox et Safari gardent l'ouverture immediate. Rien ne bouge avec `prefers-reduced-motion`.

## 1.0.0-rc.23 (2026-12-09)

Vingt-troisieme version candidate, sous le tag npm `next`. Sur un ecran peu haut, la barre de navigation ne suit plus le defilement. Aucun changement cassant : au-dessus de 500 px de haut, rien ne change.

### Accessibilite

- **Ecran peu haut : la barre ne suit plus le defilement** (WCAG 1.4.10 et 1.4.4). Sous 500 px de haut (une page zoomee a 200 % ou plus, un telephone tenu a l'horizontale), `PrNavbar`, flottante ou non, reste en haut de la page au lieu d'en occuper un tiers ou la moitie. `PrSidebar` colle alors au haut de la fenetre, sur toute sa hauteur. Le decalage du defilement (`scroll-padding-top`) et l'arret des titres de `pr-editor-content--reading` suivent : le focus et les ancres s'arretent en haut. Une barre ou un element collant propre a l'app doit faire de meme (`@media (max-height: 500px)`).

## 1.0.0-rc.22 (2026-12-09)

Vingt-deuxieme version candidate, sous le tag npm `next`. Ce qu'un site en Blade montre aux robots des assistants IA, qui n'executent pas JavaScript : `PrCrawlable` porte la copie HTML de ce que les composants dessinent a partir de leurs props. Aucun changement cassant ; regenerez la vue Blade des styles du squelette.

### Blade

- **`PrCrawlable` (`<pr-crawlable>`)** : la copie HTML de ce qu'un composant dessine a partir de ses props (le `h1` de `PrHero`, le lien de `PrButton` et `PrLink`, le menu de `PrNavbar` et `PrNavigationMenu`, les liens de `PrFooter`, les cartes et citations de `PrCarousel`). Ecrite par le serveur a cote du composant, elle est dans le HTML que lisent les robots qui n'executent pas JavaScript (GPTBot, ClaudeBot, PerplexityBot) et s'affiche sans JavaScript ; une fois Vue monte, elle ne rend rien : chaque titre et chaque lien n'est qu'une fois dans la page. `registerPrisme` l'enregistre toujours tel quel, jamais a la demande. Le balisage conseille pour chaque composant est dans le README (« HTML lisible sans JavaScript »). Remplace le composant que le site public d'OREMIS avait ecrit pour cela (`site-crawlable`).
- **Sans JavaScript, le squelette de page s'efface** : `getPrSkeletonStyles()` cache `.pr-sk-page` avec `@media (scripting: none)`. Il restait affiche sous la page, que Vue ne monte jamais. Regenerez la vue Blade des styles (`npm run generate:prisme` ou votre script).
- **Navigation par echange** : sans `<main>` ni `PrShellGrid`, le contenu reconstruit a chaque page est le premier element de `#app` qui n'est pas un `<pr-crawlable>` (la copie d'un en-tete, qui ne rend rien).

## 1.0.0-rc.21 (2026-12-03)

Vingt-et-unieme version candidate, sous le tag npm `next`. Ce que l'audit d'accessibilite du site public d'OREMIS (RGAA 4.1.2) a releve dans Prisme. Aucun changement d'API cassant ; un lien `target="_blank"` de `PrLink`, `PrButton` ou `PrSidebarItem` gagne une icone et « (nouvel onglet) » : retirez la mention que l'app ecrivait elle-meme, sinon elle est lue deux fois.

### Accessibilite

- **`PrSkipLink`** : le lien « Aller au contenu » seul (props `target`, `main-content` par defaut, et `label`, sinon `messages.appShell.skipLink`), pour une page sans `PrAppShell` comme un site public. Il deplace lui-meme le focus sur sa cible. `PrAppShell` l'utilise.
- **Liens ouverts dans un nouvel onglet (RGAA 13.2)** : avec `target="_blank"`, `PrLink`, `PrButton` et `PrSidebarItem` affichent une petite icone apres le texte et disent « (nouvel onglet) » aux lecteurs d'ecran (nouveau message `common.newTab`). Un `aria-label` le recoit a sa fin, un bouton a icone seule dans son nom et son infobulle. `PrLink` prend `newTabHint` (`false` quand le texte le dit deja).
- **`PrFileUpload`** : le nom de la zone de depot est son texte visible, dans l'ordre (la consigne, puis les types et la taille), ce que dit une commande vocale (WCAG 2.5.3). Le libelle du champ passe dans sa description, avant l'erreur et l'aide.

### Corrections

- **`PrSelect` sans `v-model`** : une liste recevant sa valeur par `model-value` (un formulaire Blade) revenait a cette valeur a chaque choix, et `model-value=""` ne laissait rien choisir. La liste suit maintenant sa propre valeur, comme `PrRadioGroup`.
- **`PrSidebarItem`** : props `target` et `rel` (`noopener` par defaut avec `_blank`). Donnes en attributs, ils arrivaient sur l'element qui entoure le lien, pas sur le lien.

## 1.0.0-rc.20 (2026-12-03)

Vingtieme version candidate, sous le tag npm `next`. Ce que le site public d'OREMIS rattrapait encore de son cote : le lien de la page courante apres une navigation par echange, des temoignages qui defilent, des boutons ronds que l'app peut placer. Aucun changement cassant : sans les nouvelles props, rien ne change a l'ecran.

### Sites publics

- **`PrCarousel variant="testimonials"`** : une rangee de cartes de citation (citation, initiale, nom, role) qui defile seule et lentement, en boucle, en fondu sur les bords, avec une fleche ronde de chaque cote. Une fleche arrete le defilement pour de bon, le moyen de l'arreter que demande le WCAG 2.2.2 ; le pointeur et le clavier le mettent en pause ; rien ne bouge seul quand l'utilisateur demande moins d'animations. Le guillemet ouvrant suit la langue de la page (« en francais). La copie qui ferme la boucle est `aria-hidden` et `inert`. Nouveaux champs de `PrCarouselItem` : `quote` (sinon `description`) et `role` ; props `autoplay` (`true`) et `secondsPerCard` (14).
- **`PrButton shape="round"`** : un cercle pour un bouton a icone seule (les fleches d'un carrousel), une pilule avec un libelle.

### Corrections

- **Navigation par echange : le lien de la page courante suit la navigation.** Sans `PrShellGrid`, la cle qui reconstruit chaque page etait posee sur le premier element de `#app`. Sur un site public dont la barre d'administration precede l'en-tete, l'en-tete n'etait que patche et ses liens, qui lisaient `window.location` sans reactivite, gardaient la page precedente comme courante (« Accueil » restait actif sur « Nous contacter »). L'adresse affichee est maintenant une valeur reactive, rafraichie par la navigation : `PrLink`, `PrNavigationMenu` et `PrSidebarItem` se mettent a jour. Le contenu d'une page est celui de `.pr-shell-grid__content`, sinon son `<main>`, sinon le premier element : la cle, le focus apres la navigation et le premier champ en erreur l'utilisent.
- **`PrSidebarItem`** : la meme detection de la page courante que `PrLink` (barre oblique finale, autres sites).
- **`PrButton`** : la position `relative` qui tient le chargement et la pulsation passe dans `:where(.pr-button)`. En utilitaire, chargee apres les styles de l'app, elle passait devant la position donnee par une classe de l'app (une fleche placee sur une rangee de cartes).

## 1.0.0-rc.19 (2026-11-30)

Dix-neuvieme version candidate, sous le tag npm `next`. Ce qui manquait au site public d'OREMIS (oremis.fr) pour n'utiliser que Prisme : un hero avec un visuel, des champs plus grands, des sous-menus, des cartes d'actualite, la lecture publique d'un contenu riche. Aucun changement cassant : sans les nouvelles props, rien ne change a l'ecran.

### Sites publics

- **`PrHero`** : prop `width` (`narrow` par defaut, `wide`) sur une image, pour aligner le texte sur le reste de la page au lieu d'une colonne etroite centree. Slot `media` facultatif, a droite du texte a partir de 1024 px et dessous en dessous (un logo, une illustration) ; avec lui, pas de carres decoratifs.
- **Champs `size="lg"`** : `PrInput`, `PrTextarea`, `PrSelect`, `PrRadioGroup`, `PrCheckbox` et `PrLabel`. Les formulaires d'un site public, remplis sur un telephone, sous le coup de l'emotion ou avec une deficience visuelle : champs de 50 px, texte en 17 px, libelles en 16 px. Type `PrFieldSize`.
- **`PrNavigationMenu` : sous-menus** : un element avec `children` (un niveau) ouvre ses liens dans un `PrDropdownMenu` sur grand ecran, avec une fleche ; le bouton est marque (`data-current`) quand l'une des pages du groupe est la page courante. A la verticale (le menu d'un telephone, `PrNavbarMenu`), le groupe devient une liste titree (`role="group"` nomme par son titre), tous les liens visibles.
- **`PrCarousel variant="cards"`** : une rangee de cartes (image, etiquette, titre-lien, date, texte), trois sur grand ecran, deux sur tablette, une et un bout sur telephone. Defilement par cartes (scroll snapping) au doigt, aux fleches du clavier et avec les boutons, qui n'apparaissent que si tout ne tient pas et restent focalisables aux extremites (`aria-disabled`). Toute la carte est cliquable, seul le lien est lu ; l'image est decorative. Nouveaux champs de `PrCarouselItem` : `href`, `image`, `tag`, `date`, `datetime` ; prop `headingLevel` (3 par defaut).
- **`PrNavbar`** : `title=""` affiche le logo seul, sans le separateur. Le logo garde son alternative (`logoAlt`, sinon `brandLabel`).
- **Contenu riche, variante de lecture** : `pr-editor-content pr-editor-content--reading`, le texte d'une page ou d'un article publics. Texte en 18 px sur des lignes aerees, paragraphes d'environ 70 caracteres (`--pr-reading-measure`, 44 rem ; les tableaux, le code, les videos et les blocs `.pr-editor-wide` prennent toute la largeur), intertitres dans la police et la couleur des titres, puces dans la couleur primaire, citations, sections repliables et tableaux defilants. La largeur des lignes passe par `:where()` : un bloc large de l'app n'a besoin que de `max-width: none`.
- **`PrFileUpload`** : les types acceptes sont ecrits comme on les connait (« JPG, PNG, WebP ») et non plus comme la valeur de `accept` (« image/jpeg,image/png,image/webp ») ; `image/*` devient « Images ». Nouveaux messages `fileUpload.anyImage`, `anyVideo`, `anyAudio`.
- **`PrSection`** : prop `spacingTop` (`none`, `md`, `lg`, `spacing` par defaut), l'espace au-dessus du contenu seul. `none` pour la section qui suit un `PrHero`, qui finit deja par son propre espace : les utilitaires de Prisme, hors couche et charges apres la feuille de l'app, ne pouvaient pas etre surcharges.

### Corrections

- **`PrCheckbox`** : sur un libelle de plusieurs lignes (un consentement), l'asterisque d'un champ obligatoire partait au bout de la premiere ligne, loin du texte. Il suit maintenant le dernier mot.

## 1.0.0-rc.18 (2026-11-26)

Dix-huitieme version candidate, sous le tag npm `next`. Un `PrDialog` plus haut que l'ecran defile. Aucun changement cassant.

### Corrections

- **`PrDialog`** : un contenu plus haut que l'ecran etait coupe en bas et ne defilait pas (un formulaire long perdait son bouton d'envoi sur un ordinateur portable). Le dialog donne a ses lignes une taille, comme `PrSheet` : l'en-tete et le pied gardent la leur, le corps prend le reste et defile.

## 1.0.0-rc.17 (2026-11-25)

Dix-septieme version candidate, sous le tag npm `next`. L'editeur par blocs garde sa barre de mise en forme. Aucun changement cassant.

### `PrRichTextEditor`

- **`variant="blocks"`** : la barre de mise en forme reste, sous les onglets, menee par un bouton « Inserer un bloc » qui ouvre le menu « / » (blocs de l'app compris) ; ferme sans choix, le menu retire le « / » ajoute. Pour qui ne connait pas Notion. `formattingToolbar` (par defaut `true`) : `false` ne garde que la petite barre (options du bloc, annuler, retablir). Nouveau message `richTextEditor.insertBlock`.

## 1.0.0-rc.16 (2026-11-25)

Seizieme version candidate, sous le tag npm `next`. Un mode blocs facon Notion pour l'editeur, et trois corrections : les images dans un `<figure>`, les liens sans `nofollow`, la hauteur de la barre flottante. Aucun changement cassant : la variante par defaut de l'editeur ne change pas.

### `PrRichTextEditor`

- **`variant="blocks"`** : un editeur par blocs, sur le modele de celui de PIO. Menu « / » pour inserer un bloc (Texte, Titre, Sous-titre, listes, Citation, encadres, Image, Tableau, Video YouTube, Section repliable, Separateur), filtre par ce qui suit la barre, au clavier (motif « listbox » de l'APG, `aria-activedescendant`), a 8 px des bords de l'ecran. Poignee pour glisser un bloc et menu Monter, Descendre, Dupliquer, Supprimer ; au clavier, Alt + fleches et le bouton « Options du bloc » (WCAG 2.5.7), avec des annonces polies. Barre de mise en forme sur le texte selectionne (Gras, Italique, Souligne, Barre, Lien, Surligner, Titre, Sous-titre), atteinte par Alt + F10. Onglets « Ecrire », « Apercu » et « Code HTML » (un bloc par ligne, recharge dans l'editeur en revenant sur « Ecrire ») ; le champ cache `name` envoie toujours le dernier HTML, meme depuis l'onglet du code.
- **`extensions`** : des extensions tiptap ajoutees apres celles de l'editeur (les blocs de mise en page d'un site).
- **`slashItems`** : des entrees du menu « / » (`PrRichTextEditorSlashItem` : `title`, `hint`, `icon`, `keywords`, `group`, `command`), apres celles de l'editeur, regroupees par `group`.
- `@oremis/prisme/editor` exporte `PrRichTextEditorSlashItem`, `PrRichTextEditorBlock`, `filterSlashItems`, `keepSlashMenuOpen`, `moveBlock`, `duplicateBlock`, `deleteBlock`, `topBlockPos`, `htmlToSource`, `SlashCommand` et `BlockKeys`.
- Nouveaux messages `richTextEditor` : `blocksPlaceholder`, `blocksHelp`, `slashMenu`, `slashEmpty`, `slashBlock`, `blockHandle`, `blockHandleTitle`, `blockMenu`, `blockMoveUp`, `blockMoveDown`, `blockDuplicate`, `blockDelete`, `blockMovedUp`, `blockMovedDown`, `blockAlreadyFirst`, `blockAlreadyLast`, `blockDuplicated`, `blockDeleted`, `selectionToolbar`, `underline`, `strike`, `views`, `viewWrite`, `viewPreview`, `viewSource`, `sourceHint`, `sourceLoaded`.
- Nouvelles `peerDependencies` optionnelles de l'editeur : `@tiptap/pm` et `@tiptap/extension-bubble-menu` (3.31.3). La poignee est faite maison plutot qu'avec `@tiptap/extension-drag-handle`, qui importe Yjs et l'extension de collaboration.

### Corrections

- **`PrRichTextEditor`** : les liens ne recoivent plus `target="_blank" rel="noopener noreferrer nofollow"` (le reglage par defaut de tiptap) : un lien du site s'ouvre sur place et les moteurs de recherche le suivent. Un lien qui avait deja une `target` la garde.
- **`PrRichTextEditor`** : une image placee dans un `<figure>` (presque toutes celles d'un contenu venu de WordPress) disparaissait du texte ouvert dans l'editeur, et donc a l'enregistrement : `tiptap-extension-resize-image` les ignore (`img[src]:not(figure img)`). Elles sont lues comme les autres ; leur legende reste, en paragraphe.
- **`PrNavbar` `variant="floating"`** : la barre mesure sa vraie hauteur (`ResizeObserver`) et l'ecrit dans `--pr-navbar-floating-height`, sur `<html>`. Une `PrSection` ou un `PrHero` `under-navbar` passe ainsi exactement dessous, quel que soit le contenu de la barre : avec la hauteur fixe de `layout.css` (7,5 rem, 5,25 rem sur telephone), une barre un peu plus haute laissait une bande du fond de la page au-dessus de l'image. Les valeurs fixes restent pour le premier affichage.

## 1.0.0-rc.15 (2026-11-25)

Quinzieme version candidate, sous le tag npm `next`. La navigation sans rechargement fonctionne sur les sites publics. Aucun changement cassant.

### Corrections

- **Navigation sans rechargement** (`navigation: 'swap'`) sur un site public : chaque page rechargeait completement, car ses donnees structurees (`<script type="application/ld+json">`, differentes sur chaque page) et le `<style>` d'un `<noscript>` comptaient comme des scripts et styles nouveaux. Ils sont ignores, et le `<head>` suit la page affichee : description, adresse canonique, `robots`, cartes de partage (`og:*`, `twitter:*`, `article:*`) et JSON-LD.

## 1.0.0-rc.14 (2026-11-25)

Quatorzieme version candidate, sous le tag npm `next`. Des coins plus doux (squircles) et un appel a l'action qui bouge sans a-coups. Aucun changement cassant ; les keyframes `pr-pulse-out` deviennent `pr-pulse-glow`.

### Apparence

- **Squircles** : les coins arrondis deviennent continus, comme sur les interfaces d'Apple (`corner-shape: squircle`), dans les navigateurs qui le connaissent (Chrome et Edge 139+) ; les autres gardent les arcs de cercle. Les rayons `--pr-radius-xs` a `--pr-radius-xl` grandissent de moitie la ou les squircles s'appliquent, pour garder la meme taille visuelle. Les pilules (`--pr-radius-full`) gardent des bouts ronds. Pour s'en passer sur une page : `--pr-corner-shape: round`.
- **`PrButton` `variant="cta"`** : le survol est doux (320 ms, courbe qui ralentit) : le degrade glisse, le bouton se souleve et son ombre grandit ; il s'enfonce au clic. Avant, il sautait de 2 px en 120 ms.
- **`PrButton` `pulse`** : une lueur qui respire autour du bouton toutes les 3 s, au plus 8 px, au lieu d'un anneau qui grossissait de moitie chaque seconde et debordait sur le bouton voisin. Keyframes `pr-pulse-glow` (remplace `pr-pulse-out`).
- Nouveaux tokens : `--pr-duration-moderate` (320 ms), `--pr-ease-out`, `--pr-corner-shape`.

## 1.0.0-rc.13 (2026-11-18)

Treizieme version candidate, sous le tag npm `next`. Les composants des sites publics, completes pour un site entier et pour le telephone, un modele de site public dans Storybook, et une revue responsive de tout Prisme a 320 px. Un seul changement cassant : la classe `pr-navigation-menu__link--active` disparait (voir `PrNavigationMenu`).

### Nouveaux composants

- **`PrLink`** : le lien de base des autres composants, `href` ou `to` (le `RouterLink` de l'application, sans reglage), detection de la page courante (`aria-current`, `data-current`).
- **`PrSection`** : section pleine largeur, fond doux ou image sous un voile sombre (contenu en theme sombre), parallaxe, sous la barre flottante.
- **`PrSplit`** : texte et illustration en deux colonnes, inversables sans changer l'ordre de lecture, une colonne sous 900 px.
- **`PrImage`** : image jamais plus large que sa colonne, `alt` obligatoire.
- **`PrReveal`** : apparition au defilement, rien ne bouge avec moins d'animations, aucun defilement horizontal.
- **`PrEmbed`** : service tiers dans un cadre, consentement avant chargement (RGPD).
- **`PrNavbarMenu`** : le menu d'un telephone, un bouton et un panneau lateral.
- Nouveaux messages : `embed`, `navbar.menu`, `navbar.closeMenu`. Nouveau token : `--pr-space-16`. Variable `--pr-navbar-floating-height`.

### Composants existants

- **`PrNavbar`** (`floating`) : `width` (aligne sur `PrContainer`), menu mobile sous 780 px (`mobile-menu`, `menu-label`), titre seulement lu sous 400 px, fond opaque avec `prefers-reduced-transparency`, ombre renforcee au defilement, `home-to`.
- **`PrFooter`** : `width`, `flush`, liens et `home-to` avec `to`.
- **`PrHero`** : `background`, `parallax`, `overlay`, `under-navbar`, `align="center"`.
- **`PrButton`** : `to`, `variant="cta"`, `pulse`.
- **`PrNavigationMenu`** : `orientation="vertical"`, liens `to`. La page courante se style par `data-current` : la classe `pr-navigation-menu__link--active` disparait. `/adherer/` (barre finale) est reconnu comme `/adherer`.

### Corrections

- **`PrSheet`** : sans pied, l'en-tete prenait la moitie de la hauteur (un grand vide sous le titre). Lignes de grille explicites. Hauteurs en `100dvh` quand le navigateur le connait : le panneau ne passe plus sous la barre d'adresse d'un telephone.

### Responsive : tout Prisme a 320 px (WCAG 1.4.10, 1.4.12, 2.5.8)

Revue des 270 stories a 320 et 390 px, avec l'espacement de texte agrandi et le texte a 200 %, et des fenetres ouvertes a 320 px.

- **Plus de defilement horizontal de la page** : `PrDataTable` (jusqu'a 745 px de trop, a cause des textes pour lecteurs d'ecran qui sortaient du conteneur), `PrTable` et `PrStepper` horizontal. `PrDataTable` et `PrTabs` ne font plus grandir une colonne de grille ou de flex.
- **`PrTabs` vertical** : sous 780 px, la liste des onglets passe au-dessus du panneau.
- **Fenetres** : `PrTooltip`, `PrPopover`, `PrHoverCard`, `PrDropdownMenu`, `PrSelect` et `PrCombobox` gardent 8 px du bord de l'ecran et ne depassent plus sa largeur ; hauteur maximale selon la place disponible. Le selecteur d'emoji de `PrRichTextEditor` se decale pour tenir a l'ecran. `PrDialog`, `PrAlertDialog` et les toasts en `dvh`.
- **Cibles tactiles de 24 px** (WCAG 2.5.8) : zone de clic invisible de 24 x 24 autour de `PrCheckbox`, `PrRadioGroup`, `PrSwitch` et du curseur de `PrSlider`, sans changement visuel ; declencheur compact de `PrCollapsible` et lien retour de `PrPageHeader` a 24 px.
- **`PrDialog` et `PrAlertDialog`** sans description : plus d'`aria-describedby` vers un element absent.
- **Storybook** : stories qui marchent a 320 px, et une story « Foundations/Reflow » qui verifie en navigateur qu'une colonne de 320 px ne deborde jamais.

## 1.0.0-rc.12 (2026-11-16)

Douzieme version candidate, sous le tag npm `next`. Les composants des sites publics d'OREMIS : theme de la charte, en-tete flottant, pied de page, blocs de mise en page, securite des personnes aidees et chat. Aucun changement cassant.

### Charte OREMIS

- **Theme de marque `data-pr-brand="charte"`** : la charte graphique 2026 de l'association (celle de PIO) en clair et en sombre, par-dessus `data-pr-theme`. Bordures gris-bleu, ni beige ni jaune autour des controles. Contrastes verifies par les tests (texte 4,5:1, bordures de champ et focus 3:1).
- **Nouveaux tokens** : `--pr-radius-xl`, `--pr-color-heading`, `--pr-color-accent`.

### Nouveaux composants

- Mise en page : `PrContainer`, `PrStack`, `PrGrid`, `PrHero`, `PrBand`, `PrPanel`, `PrFeature`, `PrLinkList`, `PrFooter`.
- Icones des reseaux sociaux : `PrIconDiscord`, `PrIconInstagram`, `PrIconFacebook`, `PrIconLinkedin`, `PrIconYoutube`, `PrIconX`, `PrIconTiktok`.
- Securite : `PrQuickExit` (« Quitter vite », aussi par deux appuis sur Echap ; la page quittee ne revient pas avec Precedent), `PrEmergencyContacts` (le 114 est lu « 114 par SMS »).
- Chat : `PrChatWindow`, `PrChatThread`, `PrChatMessage`, `PrTypingIndicator`, `PrChatComposer`, `PrFab`.
- Petits outils : `PrStatusDot`, `PrVisuallyHidden`.
- Nouveaux messages : `chat`, `emergencyContacts`, `footer`, `linkList`, `quickExit`.

### Composants existants

- **`PrNavbar`** : `variant="floating"` (barre claire, arrondie et flottante des sites publics), slot `nav` juste apres la marque, `logo-src-dark` (logo du theme sombre). La barre par defaut ne change pas.
- **`PrNavigationMenu`** : `variant="subtle"`, le lien actif souligne en plus de sa couleur (WCAG 1.4.1).
- **`PrTabs`** : `variant="pills"`, groupe de boutons dont l'onglet actif est rempli ; les onglets passent a la ligne sur un ecran etroit.
- **`PrBadge`** : `shape="tag"`, etiquette compacte sans bordure.
- **`PrButton`** : `variant="link"` et `icon-position="end"`.
- **`PrInput`** : prop `icon`, une icone decorative au debut du champ (cotes logiques, suit une page de droite a gauche).
- **`PrTypography`** : les titres (`h1` a `h4`) prennent `--pr-color-heading`, et un lien dans un titre garde la couleur du titre, souligne au survol.
- **`PrSelect`** : la valeur choisie est alignee a gauche comme dans un champ, et tient sur deux lignes au plus dans un select etroit (elle etait centree).

## 1.0.0-rc.11 (2026-10-28)

Onzieme version candidate, sous le tag npm `next`. Le minuteur des notifications suit ce qui se voit : il continue quand on clique sur un autre ecran, s'arrete quand la page est cachee. Aucun changement cassant.

### Corrections

- **Les notifications continuent de s'ecouler quand on clique ailleurs** : Reka mettait leur minuteur en pause des que la fenetre perdait le focus, par exemple un clic sur un deuxieme ecran ou une autre application, alors que la page restait visible. Le minuteur continue maintenant tant que la page se voit. Il s'arrete toujours au survol ou au focus clavier de la notification, et quand la page est cachee (autre onglet, fenetre reduite, ecran verrouille), pour reprendre avec le temps restant : une notification arrivee dans un onglet en arriere-plan attend qu'on revienne (WCAG 2.2.1). Nouveau composant interne `PrToastTimerVisibility`, dans `PrToast` et `PrToastProvider`.

## 1.0.0-rc.10 (2026-10-28)

Dixieme version candidate, sous le tag npm `next`. Les champs gardent leur hauteur cote a cote dans une grille de formulaire. Aucun changement cassant.

### Corrections

- **Les champs ne s'etirent plus dans une grille de formulaire** : cote a cote dans une grille, quand le champ voisin a une aide ou une erreur, la ligne prend sa hauteur, et le champ sans aide etirait son controle pour la remplir (50 px au lieu de 38). `PrInput`, `PrTextarea`, `PrSelect`, `PrCombobox`, `PrTagInput`, `PrNumberInput`, `PrFileUpload`, `PrRadioGroup` et `PrSlider` gardent leurs lignes en haut (`align-content: start`). Plus besoin de `items-start` sur la grille de l'app. Nouvelle story « Forms/Input / In A Form Grid », qui le verifie.

## 1.0.0-rc.9 (2026-10-27)

Neuvieme version candidate, sous le tag npm `next`. Le nom accessible de `PrStepper` et de `PrFileUpload` contient tout le texte qu'ils affichent (WCAG 2.5.3). Aucun changement cassant, rien ne change a l'ecran.

### Corrections

- **`PrStepper` : le nom de chaque etape contient son numero** : le bouton rond affichait « 1 », mais s'appelait seulement « Identite » pour les outils d'assistance. Une commande vocale qui dit ce qui est affiche (« clique sur 1 ») ne le trouvait pas. Il s'appelle maintenant « Etape 1 Identite » (nouveau message `stepper.step` : « Etape », « Step » en anglais). Rien ne change a l'ecran.
- **`PrFileUpload` : le nom de la zone de depot contient tout ce qu'elle affiche** : les types acceptes et la taille maximale (`accept`, `maxSize`) etaient ecrits dans la zone, mais absents de son nom. Ils en font maintenant partie, apres le libelle et la consigne.
- Les tests d'accessibilite passent a axe-core 4.14, qui a detecte ces deux defauts (regle `label-content-name-mismatch`, WCAG 2.5.3).

## 1.0.0-rc.8 (2026-10-27)

Huitieme version candidate, sous le tag npm `next`.

Accessibilite : corrige les non-conformites de l'audit RGAA 4.1.2 / WCAG 2.2 AA de la rc.7. Aucun changement cassant ; quelques changements visibles, listes plus bas.

### Mise en page

- **Lien d'evitement** : `PrAppShell` commence par « Aller au contenu », visible a la premiere tabulation, qui envoie le focus sur le contenu (`<main id="main-content">`). Props `main-id`, `skip-link-label`, `hide-skip-link`. Sans `PrAppShell`, la classe `pr-skip-link` donne le meme style.
- **Pied de page** : nouveau slot `footer` de `PrAppShell`, rendu en `<footer>` (repere `contentinfo`), pour la mention « Accessibilite : partiellement conforme » et les liens obligatoires.
- **Lien vers l'accueil** : `home-href` sur `PrNavbar` fait du logo et du titre un lien. `logo-alt` donne l'alternative du logo ; elle reste vide quand le titre dit deja la meme chose (« OREMIS OREMIS » etait lu).
- **La navbar collante ne cache plus l'element qui a le focus** (WCAG 2.4.11) : `scroll-padding-top` sous la navbar.
- **Menu utilisateur nomme sur telephone** : sous 768 px, le bouton de `PrNavbarUserMenu` n'avait aucun nom (le nom etait masque). Il est garde pour les lecteurs d'ecran. Le nom, l'email et les roles en tete du menu le decrivent.
- **Sidebar** : la navigation est nommee (et n'est plus une `nav` sans nom dans un `aside`). Une pastille est lue apres le libelle (« Membres, 3 notifications »), et le libelle reste dans le nom du lien quand la sidebar est etroite. Le bouton du menu mobile dit s'il est ouvert. Les libelles et descriptions longs passent sur deux lignes au lieu d'etre coupes.
- La navigation sans rechargement met aussi a jour la langue de la page (`<html lang>`).

### Focus

- **Le focus ne tombe plus sur la page** quand le bouton presse devient indisponible ou disparait :
  - `PrButton` en chargement (`loading`, dont la confirmation asynchrone de `PrAlertDialog`) reste focalisable : `aria-disabled` et clics ignores, au lieu de `disabled`. Meme chose pour un `aria-disabled="true"` donne par l'app.
  - « Page suivante » sur la derniere page (et « Page precedente » sur la premiere) de `PrPagination` et de `PrDataTable`.
  - Retrait d'une puce de `PrCombobox` ou de `PrTagInput`, d'un fichier de `PrFileUpload` : le focus va a la puce ou au fichier suivant, sinon au champ.
  - `PrTagInput` a sa limite reste focalisable (lecture seule) et affiche « 5 maximum atteint ».
- **Focus visible** : les elements de `PrDropdownMenu` (le contour etait annule), l'option surlignee de `PrSelect`, `PrCombobox` et `PrCommand` (un contour en plus du fond gris clair, 1,10:1 seul), les boutons de `PrCarousel`, le bouton d'effacement de `PrCombobox`, la zone de depot de `PrFileUpload`.

### Couleurs et contrastes

- **Onglet actif souligne** : l'indicateur de `PrTabs` avait une largeur nulle, l'onglet actif n'etait reconnu qu'a sa couleur.
- **Plus de fond gris du navigateur sur les boutons** (`reset.css` et `styles-scoped.css`) : les onglets en theme sombre (1,93:1), les boutons +/- de `PrNumberInput`, les croix des puces. Les champs internes de `PrNumberInput`, `PrCombobox` et `PrTagInput` perdent leur bordure native.
- **Contrastes des composants (3:1)** : pouce de `PrSwitch` gris quand il est eteint (au lieu de blanc sur gris clair) ; pistes de `PrSlider` et `PrProgress` bordees ; le survol d'un champ assombrit sa bordure au lieu de l'eclaircir (nouveau token `--pr-color-border-hover`) ; entree active de la sidebar en vert plus fonce en theme clair (`--pr-color-sidebar-active` passe a `--pr-green-600`), icone sombre sur le vert en theme sombre (nouveau token `--pr-color-sidebar-active-contrast`).
- **Mode contraste eleve Windows** (`forced-colors`) : interrupteur, groupe de boutons, onglet actif, page courante, jour choisi, etapes, barre de progression et curseur, case cochee, entree active de la sidebar et option surlignee restent visibles, en couleurs systeme.

### Messages et noms

- **`PrDataTable`** : nouvelles props `caption` (et `caption-hidden`), `aria-label`, `row-header-key` (en-tetes de ligne), `actions-label`. Les en-tetes ont `scope="col"`, le tableau est `aria-busy` pendant le chargement, et une region polie annonce le chargement, le nombre de resultats d'un filtre et la page atteinte. Le bouton d'actions de chaque ligne est nomme « Actions pour » et la premiere colonne. Un tableau sans `caption` ni `aria-label` le signale dans la console, comme `PrTable` (nouvelles props `caption-hidden`, `aria-label`).
- **Annonces** : puces ajoutees et retirees (`PrTagInput`, `PrCombobox`), nombre de resultats de `PrCombobox`, fichiers envoyes, retires ou refuses (`PrFileUpload`).
- **`PrFileUpload`** affiche les fichiers refuses et leur raison (prop `hide-rejected` pour les masquer), dit « Envoye » aux lecteurs d'ecran, et « 8 Mo maximum » au lieu de « Max 8 Mo ». Son champ fichier masque n'apparait plus comme un second bouton.
- **L'aide d'un champ reste affichee avec son erreur** (tous les champs) : le format qu'elle donne sert justement a corriger l'erreur. Le champ est decrit par l'erreur puis par l'aide.
- **Champs sans nom signales dans la console** : `PrInput`, `PrTextarea`, `PrSelect`, `PrNumberInput`, `PrTagInput`, `PrCombobox`, `PrFileUpload`, `PrProgress`, `PrToggle`.
- **Textes en francais** : statut « Etape 2 sur 4 » et nom du groupe de `PrStepper` (reka les ecrivait en anglais), `aria-roledescription` de `PrCarousel`, region des toasts (« Notifications, touche F8 »). Nouvelles cles dans `messages` : `appShell`, `stepper`, et des cles ajoutees a `carousel`, `combobox`, `dataTable`, `fileUpload`, `navbar`, `pagination`, `sortableList`, `tagInput`, `toast`.
- **`PrPagination`** nomme ses pages « Page 2 ».
- **Cases, radios et interrupteurs avec description** : le libelle les nomme, la description les decrit (elle faisait partie du nom).
- **`PrSpinner`** porte son texte dans la region de statut (un `aria-label` seul n'etait souvent pas lu). Le `<output>` de `PrSlider` n'est plus lu en double.
- **Toasts** : info, succes et neutre sont annonces poliment, seuls l'avertissement et l'erreur interrompent.
- **`PrCombobox`** : `aria-activedescendant` ne pointe plus vers une option disparue apres une recherche serveur.
- **Attributs transmis au vrai champ** : `autocomplete="bday"` sur `PrDatePicker` atterrissait sur le `div` ; `PrCombobox` et `PrSelect` transmettent aussi leurs attributs (`class` et `style` restent sur l'enveloppe).
- **Titres** : `PrStepper` n'ecrit plus un `h4` par etape ; `heading-level` sur `PrAccordion` et `PrPopover` (dont le titre nomme maintenant la fenetre), `as` sur `PrTypography`.
- Fleches decoratives des menus, popovers et infobulles masquees aux lecteurs d'ecran ; `aria-label` sur `PrTabs`, `PrStepper` et `PrScrollArea` ; zones defilantes de `PrScrollArea` et blocs de code de `PrTypography` atteignables au clavier.

### Glisser-deposer

- **`PrSortableList` : boutons « Monter » / « Descendre »** sur chaque element, pour deplacer d'un seul clic sans glisser (WCAG 2.5.7). Actifs par defaut, ce qui ajoute deux boutons a chaque ligne ; `:move-buttons="false"` les retire si la page offre un autre moyen. Les annonces passent en poli.

### Editeur de texte riche (outil auteur, EN 301 549 11.8)

- **`PrRichTextEditor` demande le texte alternatif des images** : apres l'envoi, un panneau demande une description, ou la case « Image decorative » (`alt=""`). Aucune image n'est plus inseree sans `alt`. Le bouton « Texte alternatif et taille de l'image » modifie l'`alt` et la largeur (petite, moyenne, pleine largeur) d'une image selectionnee, au clavier. Une image sans `alt` (contenu plus ancien) est signalee sous l'editeur. `insertImageFromFile(file)` ouvre ce panneau ; `insertImageFromFile(file, alt)` insere directement.
- **Le bouton image garde le focus pendant l'envoi** (`aria-disabled` au lieu de `disabled`), et l'envoi est annonce aux lecteurs d'ecran (« Envoi de l'image en cours... », « Image envoyee. »).
- **Videos YouTube nommees** : le titre de l'iframe est demande a l'insertion (« Video YouTube » par defaut, aussi pour les videos deja enregistrees).
- **Tableaux de l'editeur** : les cellules d'en-tete ont `scope="col"` (ou `scope="row"` pour une colonne d'en-tete).
- **Listes a cocher** : chaque case porte le texte de sa tache (`aria-label`) dans le HTML enregistre, et devient une cible de 24 px. Le bouton des sections repliables est en francais (« Deplier la section ») et fait 24 px.
- **Encadres** : le HTML contient leur sens en texte (« Attention : », « Information : »...), masque a l'ecran mais lu par les lecteurs d'ecran et visible sans CSS. Les encadres enregistres avant se relisent sans perte.
- **Liens soulignes** dans `.pr-editor-content`.
- **Barre d'outils au clavier** (motif « toolbar » de l'APG) : un seul arret de tabulation, fleches gauche/droite, Debut et Fin entre les boutons. Les boutons bascule disent s'ils sont actifs (`aria-pressed`). Le bouton Italique ne montrait jamais son etat actif, c'est corrige.
- **Selecteur de couleur** : il a maintenant un contour de focus visible.
- **Menu emoji** : fleches, Debut/Fin, Echap rend le focus au bouton, noms d'emoji en francais (« Coche » et non `white_check_mark`), contour de focus visible.
- **Noeuds tiptap accessibles** exportes par `@oremis/prisme/editor` et `@oremis/prisme/tiptap/<nom>` : `AccessibleImage`, `AccessibleYoutube`, `AccessibleTaskItem`, `ScopedTableHeader`. Nouvelle option `prefixes` sur `Callout`. Un nettoyeur HTML cote serveur doit garder `alt`, `title`, `scope`, `aria-label`, `class` et `data-callout-*`.

### Tests

- axe tourne sur chaque story avec les regles WCAG 2.0, 2.1 et 2.2 A/AA (dont `target-size`) et les bonnes pratiques, en theme clair **et** en theme sombre (nouveau projet de test `storybook-dark`). Les regles qui concernent une page entiere (repere `main`, `h1`) sont ecartees.
- `contrast.test.ts` couvre les paires qui manquaient (avertissement, primaire, erreur, boutons survoles, navbar, survol des champs, pouce du switch, sidebar active, anneaux de focus) et verifie que les deux blocs du theme sombre restent identiques.
- Nouveaux tests de non-regression : `src/components/accessibility.test.ts`, et des `play` (lien d'evitement, focus du bouton en chargement, pagination au clavier, puces, contour du menu, indicateur d'onglet).

### Changements visibles

- Un trait sous l'onglet actif ; le pouce de l'interrupteur eteint en gris ; une bordure autour des pistes de curseur et de progression ; un contour sur l'option surlignee des listes ; le vert actif de la sidebar plus fonce en theme clair et son icone sombre en theme sombre ; l'aide affichee avec l'erreur ; les fichiers refuses listes sous `PrFileUpload` ; le message de limite de `PrTagInput` ; les boutons « Monter » / « Descendre » de `PrSortableList` ; les libelles longs de la sidebar et le titre de la navbar sur deux lignes au lieu d'etre coupes.

## 1.0.0-rc.7 (2026-10-18)

Septieme version candidate, sous le tag npm `next`. Des titres de groupes dans la sidebar, et des tableaux sans cadre pour les tableaux de bord.

### Ajouts

- **`PrSidebarSection`** : un titre au-dessus d'un groupe d'entrees de la sidebar (`label`). Dans une sidebar etroite (repliee, ou menu ferme sur telephone), le titre devient un trait entre les groupes, et reste lu par les lecteurs d'ecran. Voir le README, « Groupes d'entrees dans la sidebar ».
- **`variant="borderless"` sur `PrTable`** : un tableau sans cadre ni bandeau d'en-tete, pour les listes des tableaux de bord : en-tetes en gris, trait leger entre les lignes (pas sous la derniere), ligne survolee mise en avant. Par defaut (`variant="default"`), rien ne change.

## 1.0.0-rc.6 (2026-10-13)

Sixieme version candidate, sous le tag npm `next`. Affiche la photo de l'utilisateur dans la navbar.

### Ajouts

- **`PrAvatar`** : une image ronde de la taille voulue (`size`, 28 px par defaut), pour la photo d'un utilisateur ou son identicon. Decorative par defaut (`alt` vide), puisqu'un nom l'accompagne toujours. Sans image, ou si elle ne se charge pas, elle laisse la place a l'icone de personne, jamais a l'icone d'image cassee du navigateur.
- **`avatarUrl` sur `PrNavbarUserMenu`** : la photo de l'utilisateur (l'`avatar_url` de PIO : sa photo, ou son identicon) remplace l'icone de personne devant son nom. Sans `avatarUrl`, rien ne change.

## 1.0.0-rc.5 (2026-10-10)

Cinquieme version candidate, sous le tag npm `next`. Corrige deux defauts trouves en passant Formation a Prisme.

### Corrections

- **`PrRichTextEditor` reste dans son conteneur** : sa grille avait une colonne implicite, qui s'elargissait avec le contenu le plus large. Une grande image ou un tableau elargissait l'editeur au-dela de la page. La colonne est maintenant `minmax(0, 1fr)`.
- **Les titres du contenu ont un style** (`editor-content.css`) : `h1` a `h4` ecrits dans l'editeur s'affichaient comme du texte normal, le reset retirant leur taille. Ils ont maintenant une taille, une graisse et des marges, dans l'editeur comme dans un rendu en lecture seule (`.pr-editor-content`). Le premier element du contenu n'a plus de marge en haut.

## 1.0.0-rc.4 (2026-10-10)

Quatrieme version candidate, sous le tag npm `next`. Ajoute ce qui manquait pour passer Formation a Prisme.

### Ajouts

- **`PrSortableList`** : une liste a reordonner a la souris, au doigt ou au clavier (poignee nommee, Espace pour saisir, fleches pour deplacer, Espace pour deposer, Echap pour annuler, chaque etape lue par les lecteurs d'ecran). Les listes d'un meme `group` s'echangent leurs elements, comme les lecons entre les modules d'une formation. `v-model` (ou `default-value` et `name` dans un formulaire Blade), evenement `change` une fois l'element depose. Voir le README, « Listes a reordonner ».
- **`size` sur `PrDialog` et `PrSheet`** : `sm`, `md` (par defaut, la largeur d'avant), `lg` ou `xl`, pour une fenetre qui montre un exemple ou une image, ou un volet qui contient un editeur de texte riche.

## 1.0.0-rc.3 (2026-10-09)

Troisieme version candidate, sous le tag npm `next`.

### Changements visibles

- **Nouvelles polices, reprises du design system Atmosphere** : Nunito Sans pour le texte (`--pr-font-sans`, en police variable) et Poppins pour les grands titres (nouveau token `--pr-font-heading`) : `PrTypography` de `h1` a `h4`, en-tete de page, titres de carte, de fenetre, de volet, de confirmation et de navbar. Les petits titres (alertes, toasts, listes) restent en Nunito Sans. `@oremis/prisme/fonts.css` les charge (auto-hebergees, via `@fontsource`) a la place de Roboto : les apps qui l'importent changent de police sans rien faire.
- Les boutons et les titres `h1`/`h2` de `PrTypography` passent en graisse 700. Avec Roboto, seule la graisse 700 etait chargee, si bien qu'ils s'affichaient deja en 700 : leur aspect ne change pas.

## 1.0.0-rc.2 (2026-10-09)

Deuxieme version candidate, sous le tag npm `next`. Corrige deux bugs trouves en passant Formation a la rc.1.

### Corrections

- **`mountPrismeIsolated` : les bordures, ombres et anneaux de focus reviennent.** Les utilitaires Tailwind de Prisme s'appuient sur des regles `@property` pour leurs valeurs par defaut (`--tw-border-style: solid`...), que le navigateur ignore dans un shadow root : un composant isole perdait ses bordures (l'editeur de Formation n'avait plus de cadre). Ces regles, qui ne font que declarer des variables, sont maintenant copiees une fois dans le document de l'element cible.
- **`PrRichTextEditor` garde les espaces dans un shadow root.** Tiptap injecte `white-space: pre-wrap` et ses autres styles de base dans le `<head>` du document, invisible depuis un shadow root : ProseMirror fusionnait les espaces. Prisme les declare maintenant dans le CSS de l'editeur, limites a sa zone de saisie.

## 1.0.0-rc.1 (2026-10-09)

Premiere version candidate de la 1.0, publiee sous le tag npm `next` (`npm install @oremis/prisme@next`) : elle fige l'API. Voir le README, « Passer de 0.x a 1.0 » et « Versions et compatibilite ».

### Changements cassants

Les alias deprecies entre la 0.20 et la 0.22 sont retires. Une app en 0.23 sans avertissement `[prisme]` dans la console n'a rien a changer.

- `PrCheckbox`, `PrSwitch` : `checked` et `update:checked` retires, utilisez `v-model` (ou `default-checked`).
- `PrToggle` : `pressed` et `update:pressed` retires, utilisez `v-model` (ou `default-pressed`).
- `PrToast` : `variant="default"` retire, utilisez `neutral`.
- `PrSpinner`, `PrSidebar`, `PrNavigationMenu`, `PrToastProvider`, `PrThemeToggle` : `label` retire, utilisez `aria-label`.
- `PrDataTable` : `data`, `is-loading`, `display-pagination`, `display-view-options`, `hide-selected-rows-count` et `danger` des actions de ligne retires, utilisez `rows`, `loading`, `hide-pagination`, `hide-view-options`, `show-selected-rows-count` et `tone: 'danger'`.

### Documentation

- Politique de versions : semver, alias deprecies en version mineure, retrait en majeure, et liste de ce qui fait partie de l'API publique (dont les chemins `components/<categorie>/<Nom>`).
- Guide de migration de 0.x vers 1.0.

## 0.23.0 (2026-10-09)

### Ajouts

- **`usePrToast()`** : afficher un toast depuis le code, composant ou non (un store, un intercepteur HTTP), via le `PrToastProvider` de la page. Au plus quatre toasts a l'ecran, les plus anciens se ferment. Voir le README, « Toasts depuis le code ».
- **`PrAlertDialog` attend une confirmation asynchrone** : si le gestionnaire `@confirm` renvoie une promesse (une requete), le bouton de confirmation affiche un chargement, Annuler et Echap attendent, et la fenetre se ferme a la fin, ou reste ouverte en cas d'echec pour que l'app affiche l'erreur. Un gestionnaire synchrone ferme toujours la fenetre tout de suite.
- **Option `delimiters` de `registerPrisme`** : Vue compile toute la page Blade, donc un `{{ ... }}` saisi par quelqu'un et oublie hors de `v-pre` etait execute. D'autres delimiteurs (`['[[%', '%]]']`) le laissent en texte.

### Changements de comportement

- **Un champ lie par `v-model` affiche exactement sa valeur** : `PrRadioGroup`, `PrCombobox`, `PrSelect`, `PrTagInput`, `PrToggleGroup`, `PrSlider` et `PrCalendar` ignoraient une valeur revenue a `undefined` et gardaient l'ancienne selection, si bien que `usePrForm.reset()` la laissait affichee. Sans `v-model` (formulaire Blade), le champ garde sa propre valeur, comme `PrInput` depuis la 0.22.
- **`PrNumberInput` peut etre vide** : `modelValue` devient `number | null`, et un champ vide envoie `null` au lieu de reprendre l'ancienne valeur en sortant du champ. `+` et `-` arrondissent au pas (0,1 + 0,2 donne 0,3).

### Tests

- Interactions au clavier verifiees pour `PrAlertDialog` (focus dans la fenetre, Echap, retour du focus), `PrDropdownMenu` (fleches, Echap), `PrPopover` et `PrAccordion`.

## 0.22.0 (2026-10-09)

### Ajouts

- **`default-value` sur `PrInput`, `PrTextarea` et `PrDatePicker`**, pour un champ sans `v-model` (formulaire Blade).
- **`PrToggleGroup` a un `label` visible**, `required` et `id`, comme les autres champs : le libelle nomme le groupe pour les lecteurs d'ecran.
- **`aria-label` sur `PrDialog` et `PrSheet`** : sans `title`, une fenetre n'avait aucun nom pour les lecteurs d'ecran. Un avertissement le signale en console quand les deux manquent.
- `PrDataTableRowAction` est exporte.

### Corrections

- **Le texte tape dans `PrInput` et `PrTextarea` n'est plus perdu** quand le champ se re-affiche (une erreur qui apparait) alors qu'il recoit un `model-value` sans ecouteur, comme dans un formulaire Blade : il revenait a la valeur du serveur. Un `model-value` sans ecouteur est maintenant une valeur de depart. Une date incomplete dans `PrDatePicker` revient a la derniere date valide tapee.
- **Le volet mobile de `PrSidebar` se ferme quand le focus le quitte** : en tabulant, on arrivait sur la page cachee derriere le fond. Echap n'est ecoute que pendant que le volet est ouvert.
- `error` de `PrFileUpload` accepte le tableau de Laravel, comme les autres champs.
- **`PrDataTable` distingue ses deux messages vides** : `empty-text` quand le tableau n'a aucune ligne, `no-results-message` (par defaut « Aucun resultat ») seulement quand la recherche ne trouve rien. Avant, `no-results-message` remplacait les deux.

### Depreciations (retirees en 1.0)

- **`PrDataTable`** : `data` devient `rows`, `is-loading` devient `loading`, `display-pagination` et `display-view-options` deviennent `hide-pagination` et `hide-view-options`, `hide-selected-rows-count` devient `show-selected-rows-count`, et `danger: true` d'une action de ligne devient `tone: 'danger'`.
- **`label` devient `aria-label`** sur `PrSpinner`, `PrSidebar`, `PrNavigationMenu`, `PrToastProvider` et `PrThemeToggle` : ce texte n'etait jamais affiche. Desormais `label` designe toujours un texte visible.

Les anciens noms fonctionnent toujours, avec un avertissement dans la console qui donne le nouveau.

### Tests et CI

- En CI, la suite est relancee une fois si le navigateur de test lache (import perdu, page fermee, run bloque), avec un avertissement. Chaque tentative est limitee a 10 minutes, pour qu'un blocage ne fige pas la CI. Un vrai echec echoue deux fois.

## 0.21.0 (2026-10-09)

### Ajouts

- **`usePrForm` met le focus sur le premier champ en erreur** quand `handleSubmit` refuse l'envoi (regles ou 422) : au clavier ou avec un lecteur d'ecran, on arrive directement sur ce qu'il faut corriger. Le champ est cherche dans le formulaire qui a le focus, ou celui passe en option (`usePrForm(schema, { form: formRef })`) ; `focusOnError: false` desactive ce comportement. `focusFirstError()` le fait a la demande.
- **`PrErrorSummary`** : liste des erreurs au-dessus d'un formulaire, annoncee des son apparition (`role="alert"`). Il prend `errorList` de `usePrForm` (« Email : Adresse email invalide », grace au nouveau `label` de chaque champ du schema) ou des messages simples (`$errors->all()` en Blade).
- **Squelettes de chargement fournis par Prisme** : `getPrSkeletonStyles()` donne le CSS a mettre dans le `<head>` (formes `pr-sk--*`, silhouette de page `pr-sk-page`), avec les couleurs des tokens en clair et en sombre ; `prSkeletonFor` dessine les composants charges a la demande (`registerPrisme(app, { loading: prSkeletonFor })`). Les copies de `skeleton-styles.blade.php` et `skeletons.ts` dans les apps peuvent etre retirees. Voir le README, « Squelettes de chargement ».
- **Token `--pr-color-primary-contrast-accent`** : un accent lisible sur un fond primaire, en clair (bleu clair sur bleu) comme en sombre (bleu sur fond clair). Remplace les `:global([data-pr-theme='dark'])` d'une icone posee sur une bulle de message.
- **`search-placeholder` de `PrCombobox` s'affiche enfin** : quand le champ a le focus, pour dire quoi taper (« Nom ou CIB »). Le prop existait mais n'etait jamais utilise.

### Changements visibles

- Tri des colonnes de `PrDataTable` : « Croissant » et « Decroissant » au lieu de « Asc » et « Desc ».

### Corrections

- `PrSkeleton` scintille aussi en theme sombre : ses deux couleurs y etaient identiques. Nouveaux tokens `--pr-color-skeleton` et `--pr-color-skeleton-shine`.

### Tests

- Un composant oublie dans `registry.ts` ou dans les exports de `src/index.ts` fait echouer les tests (`src/components/registry.test.ts`).
- Les tests de stories ne sont plus instables : `@lucide/vue` est pre-optimise par Vite (75 000 requetes par run faisaient perdre des imports a Chrome). La suite passe d'environ 110 s a 20 s.
- Contraste verifie pour le texte et l'accent poses sur la couleur primaire.

## 0.20.0 (2026-10-09)

### Ajouts

- **Textes et langue configurables** : tous les textes que Prisme ecrit lui-meme (boutons Fermer/Annuler, noms lus par les lecteurs d'ecran, messages vides, erreurs d'envoi et de recherche, messages des regles de `usePrForm`) viennent d'un catalogue type, `PrMessages`. Francais par defaut (`prMessagesFr`), anglais fourni (`prMessagesEn`). L'option `messages` de `app.use(Prisme)`, `registerPrisme` et `mountPrismeIsolated` remplace un pack entier ou quelques textes : `{ dataTable: { empty: 'Aucun benevole' } }`. Un prop sur le composant reste prioritaire pour cette instance. `usePrMessages()` donne ces textes aux composants de l'app. Voir le README, section « Textes et langue ».
- **`v-model` sur `PrCheckbox`, `PrSwitch` et `PrToggle`** : la valeur d'un champ passe toujours par un `v-model` simple, comme sur `PrInput` ou `PrSelect`. Un etat qui n'est pas une valeur (`open`, `page`, `collapsed`) garde son nom : `PrPagination` reste en `v-model:page`.
- **`PrToast` accepte `variant="neutral"`**, comme `PrBadge`.

### Changements visibles

- Les tailles de fichier de `PrFileUpload` suivent la langue : « 1,5 Mo » au lieu de « 1.5 Mo », « 12 o » au lieu de « 12 B ».
- `PrCommand` met en surbrillance l'element qui recoit le focus clavier, comme au survol.

### Depreciations (retirees en 1.0)

- `v-model:checked` (`PrCheckbox`, `PrSwitch`) et `v-model:pressed` (`PrToggle`) : remplacer par `v-model`. `default-checked` et `default-pressed` ne changent pas.
- `variant="default"` sur `PrToast` : remplacer par `variant="neutral"`.

Les anciens noms fonctionnent toujours, avec un avertissement dans la console qui donne le nouveau.

### Corrections

- `tabs` (`PrTabs`) et `steps` (`PrStepper`) sont optionnels pour TypeScript : ils avaient deja une liste vide par defaut.

### Outillage

- ESLint (`npm run lint`, verifie en CI) : regles recommandees de TypeScript, Vue, Storybook et d'accessibilite (`vuejs-accessibility`). Les regles de mise en page sont desactivees.

## 0.19.3 (2026-10-08)

### Ajouts

- **Pagination en liens pour une liste paginee par le serveur** : avec `page-param`, `PrPagination` affiche de vrais liens au lieu de boutons, suivis sans rechargement par la navigation de Prisme. Chaque lien reprend l'adresse actuelle en changeant seulement ce parametre (les filtres et la page d'une autre liste sont gardes), et `fragment` ajoute une ancre pour que la page suivante s'ouvre sur la liste. Le README donne une vue de pagination Laravel qui l'utilise (`Paginator::defaultView`), a la place de celle de Laravel, en anglais et avec un theme sombre qui suit le systeme plutot que Prisme.
  - A verifier dans une app : plusieurs paginations sur une meme page ont chacune besoin de leur `aria-label`.

### Correctifs

- **`PrScrollArea` n'affiche une barre de defilement que si le contenu deborde** : la barre horizontale apparaissait meme sans debordement, et le coin entre les deux barres provoquait une erreur `ResizeObserver loop` a l'affichage. Le coin est retire, la barre verticale s'arrete au-dessus de la barre horizontale.
- **`usePrForm` accepte les regles typees** : `rules: [required(), minLength(2)]`, l'usage documente, etait refuse par TypeScript. Chaque champ reste type d'apres sa valeur initiale.

### Tests

- `npm run type-check` verifie aussi les tests et les stories, qui cachaient des erreurs de type.
- Les rechargements complets de la navigation sont verifies (quelle page est chargee), ainsi que l'arrivee sur l'ancre d'un lien.
- Sortie des tests sans bruit : messages de jsdom, `localStorage` de Node 25, avertissements du compilateur Vue dans les stories.

## 0.19.2 (2026-10-08)

### Correctifs

- **Un bouton icone seule recoit ses ecouteurs et attributs** : sa racine est son infobulle, qui recevait jusqu'ici `@click`, `class`, `data-*`... et le clic n'atteignait jamais le bouton. `PrButton` les pose maintenant sur le vrai `<button>` ou `<a>`, dans les deux formes. Les contournements (clic capte sur un element parent) peuvent etre retires.

### Tests

- Story `IconOnlyListeners` : un bouton icone seule porte son attribut `data-*` et sa classe, et son `@click` s'execute.

## 0.19.1 (2026-10-07)

### Ajouts

- **Le bouton d'un formulaire en cours d'envoi affiche un indicateur** (navigation sans rechargement) : au-dela de 150 ms, un `PrButton` montre le meme indicateur qu'avec `loading`, et ne peut plus etre clique ; une reponse rapide ne fait rien clignoter. Le bouton porte `aria-disabled` et `data-prisme-submitting` pendant l'envoi.
- **Prechargement sur ecran tactile** : sans survol possible, la page suivante est demandee des que le doigt touche un lien, un peu avant le clic.

### Tests

- Bouton marque pendant l'envoi puis libere, prechargement au toucher (pas a l'appui de la souris). Indicateur verifie dans Chromium (apparition apres 150 ms, largeur du bouton gardee).

## 0.19.0 (2026-10-07)

### Changements visibles

- **Les formulaires ne rechargent plus la page** (`navigation: 'swap'`, par defaut), comme les liens depuis la 0.16 : la navbar et la sidebar restent en place, seul le contenu change. Rien a modifier dans les controleurs ni les vues : Prisme envoie les memes champs que le navigateur et affiche la page vers laquelle Laravel redirige.
  - Succes : la page suivante, avec son message flash.
  - Validation ratee : la meme page avec les erreurs et les anciennes valeurs, sans nouvelle entree dans l'historique, le defilement garde et le focus sur le premier champ en erreur.
  - Formulaire `GET` (recherche, filtres) : comme un lien vers son adresse.
  - Un double clic n'envoie le formulaire qu'une fois ; `aria-busy` pendant l'envoi.
  - Jamais renvoye deux fois : un export est telecharge sans quitter la page, une redirection vers un autre site ou une autre mise en page est suivie normalement, une page d'erreur (419, 500) est affichee telle quelle.
  - Le navigateur garde les formulaires deja geres par l'app (`@submit.prevent`, `onsubmit` refuse), ceux qui ont une `target`, vont vers un autre site ou un `logout`, et ceux marques `data-prisme-reload`.
  - A verifier dans une app : un script qui agit apres l'envoi d'un formulaire en comptant sur le rechargement de la page.
  - A verifier dans une app : un formulaire qui redirige vers un autre site (OAuth, paiement) doit porter `data-prisme-reload`, sinon il est envoye deux fois.

### Tests

- Envoi avec redirection (shell garde, message flash), validation ratee (meme page, historique, focus), formulaire `GET`, double clic, formulaires laisses au navigateur, export telecharge, page d'erreur 419. Verifie aussi dans Chromium sur un serveur qui repond comme Laravel.

## 0.18.1 (2026-10-07)

### Corrections

- **Navigation sans rechargement derriere Cloudflare** : chaque clic rechargeait toute la page en production. Cloudflare ajoute a chaque reponse un script toujours different (detection des bots, Rocket Loader), que Prisme prenait pour un script propre a la page suivante. Les scripts servis sous `/cdn-cgi/` sont maintenant ignores.

### Tests

- Les scripts injectes par Cloudflare, differents d'une reponse a l'autre, n'empechent plus la navigation sans rechargement.

## 0.18.0 (2026-10-07)

### Changements visibles

- **Les classes Tailwind de Prisme sont prefixees : `pr:flex`, `pr:sm:top-auto`...** (`prefix(pr)`). Prisme et les apps generaient les memes noms de classes (`.hidden`, `.flex`, `.top-0`...) et l'un ecrasait toujours l'autre : `hidden md:flex` sur un element de l'app ne fonctionnait pas, et en 0.17 en essai les notifications de Superviseur passaient en haut. Plus aucune collision : `hidden md:flex`, `hidden peer-checked:flex` fonctionnent. Les 180 stories, en clair et en sombre, rendent a l'identique.
  - A verifier dans une app : son propre HTML ne peut plus compter sur une classe generee par Prisme ; il doit etre couvert par le Tailwind de l'app (c'est le cas de Superviseur, data et Forge).
  - Les classes BEM (`pr-button`...) ne changent pas. Une classe ajoutee a un composant Prisme (`class="w-full"`) reste une classe de l'app.
  - data peut retirer ses contournements (`!`).

### Ajouts

- **`PrPageHeader`** : lien retour, titre `h1`, description et actions a droite.
- **`PrDescriptionList`** (et `PrDescriptionItem`) : paires libelle / valeur d'une fiche, valeurs riches (badge, lien), « Non renseigné » pour une valeur vide, deux colonnes ou une selon la largeur de la liste.
- **En-tete de `PrCard`** : `title`, `description`, slot `actions` a droite (dessous sur une carte etroite), `heading-level`.
- **Recherche cote serveur dans `PrCombobox`** : `search-url` depuis Blade ou `search` en Vue, avec delai de frappe, nombre minimal de caracteres, chargement, annulation de la requete precedente et messages d'etat annonces aux lecteurs d'ecran. Remplace les composants de recherche ecrits dans data.
- `scripts/prefix-classes.mjs` : liste les classes sans `pr:` oubliees dans un composant (`--write` les corrige).

### Tests

- Aucune classe Tailwind sans prefixe dans les styles de Prisme ; en-tetes de page et de carte (titres, actions a droite puis dessous) ; liste de description (deux colonnes, une colonne etroite, valeur vide) ; recherche serveur (minimum de caracteres, une requete pour une frappe rapide, valeur envoyee, `search-url` et collection Laravel).

## 0.17.0 (2026-10-07)

### Changements visibles

- `PrButton` sans `variant` reste `primary`, sauf avec `action` (`ghost`).

### Ajouts

- **`PrButton`** :
  - `action="view|edit|delete|..."` : icone, libelle et ton des actions courantes en une prop (`prButtonActions`, voir README) ;
  - `icon` : une icone Lucide avant le libelle ;
  - bouton a icone seule (`icon` sans texte) : carre, nomme par `label`, affiche aussi en infobulle ;
  - `tone="danger"` : `ghost` ou `secondary` en rouge, pour Supprimer / Retirer / Rejeter dans un tableau.
- **`unchecked-value`** sur `PrSwitch` et `PrCheckbox` : une case decochee envoie cette valeur (`"0"`), le serveur peut desactiver l'option. Les apps peuvent retirer leur champ cache.
- **`hide-label`** sur `PrInput` : libelle garde pour les lecteurs d'ecran seulement, pour un formulaire compact sur une ligne.
- **`PrCollapsible`** : `keep-mounted` garde le contenu ferme dans la page (les champs d'un formulaire gardent leur valeur et sont envoyes), `variant="compact"` sans cadre, avec un declencheur discret comme un lien.

### Corrections

- **Plus d'erreur « Transition was aborted because of invalid state » a l'envoi d'un formulaire.** Avec la navigation sans rechargement, Prisme n'active plus les transitions entre documents (ses transitions restent dans la page) ; sans elle, la transition est annulee avant de partir quand un formulaire est envoye.
- `PrRichTextEditor` n'importe plus une seconde fois ses styles : ils sont dans `styles.css`.

### Tests

- Les notifications restent en bas a droite quand l'app genere les memes classes que Prisme (`top-0`, `w-full`...). Actions et boutons a icone (infobulle, carre, ton), valeur decochee envoyee, libelle cache, contenu replie envoye, transitions apres un envoi de formulaire.

## 0.16.1 (2026-10-07)

### Corrections

- **`PrButton` ne coupe plus ses mots** dans une colonne etroite (« Gé / rer ») : `overflow-wrap: break-word` au lieu de `anywhere`, un mot ne se coupe que s'il ne tient vraiment pas. Le libelle passe toujours a la ligne entre deux mots sur un petit ecran. Les apps peuvent retirer leur `.pr-button { white-space: nowrap }`.
- **`PrDataTable`** : une taille de page absente de `pageSizeOptions` y est ajoutee (le select affichait « Sélectionner », qui debordait sur « Page 1 sur 1 ») ; le select et « Page x sur y » s'elargissent selon leur contenu ; le filtre s'etend jusqu'a 28rem au lieu de 16rem fixes.
- **Listes a puces et numerotees** dans `PrRichTextEditor` et `.pr-editor-content` : puces, numeros et retrait (seules les listes de taches etaient stylees). Les apps peuvent retirer leur regle provisoire.

### Tests

- Bouton dans une colonne de largeur minimale, taille de page hors options, styles des listes.

## 0.16.0 (2026-10-07)

### Changements visibles

- **Navigation sans rechargement par defaut** (`navigation: 'swap'` de `registerPrisme`), dans tous les navigateurs : un clic recupere la page suivante et seul `#app` est remplace. La navbar et la sidebar restent en place avec leur etat (sidebar repliee, defilement) et leurs props a jour (element actif) ; le contenu (`.pr-shell-grid__content`, sinon tout `#app`) est reconstruit ; titre, adresse, token CSRF, Precedent/Suivant, defilement, focus et annonce aux lecteurs d'ecran suivent. Le survol d'un lien precharge la page. Retour a un chargement normal pour une page qui apporte d'autres scripts ou styles (`@push('scripts')`), une reponse non HTML ou d'un autre site, et les liens `download`/`target`/`logout`/`data-prisme-reload`. Les formulaires gardent leur envoi normal.
  - A verifier dans une app : un script qui agit sur la page a son chargement (`DOMContentLoaded`) ne se relance pas a chaque page (voir README).
  - Pour revenir au chargement complet : `navigation: false` dans l'app, ou `localStorage.setItem('prisme:navigation', 'off')` dans un navigateur.
- **La page suivante est preparee** une fois l'app montee (voir README, « Navigation plus rapide entre les pages »), chaque option se coupe avec `false` :
  - `preload` (`'idle'` par defaut) : les composants charges a la demande sont telecharges pendant les temps morts, plus de squelette sur les pages suivantes ;
  - `transitions` (`true` par defaut) : navbar et sidebar immobiles, fondu du contenu ;
  - `measure` (`true` par defaut) : mesure `prisme:mount` dans l'onglet Performance des devtools (et `prisme:navigation` a chaque page sans rechargement) ;
  - `prefetch` (`'prerender'` par defaut) : sans la navigation sans rechargement, la page derriere un lien survole est prerendue (Speculation Rules, Chrome et Edge). Liens externes, `download`, `target`, adresses contenant `logout` et `data-no-prefetch` exclus.

### Tests

- Navigation sans rechargement : shell conserve avec son etat, contenu reconstruit (`<main>` ou autre element), bouton Precedent, liens laisses au navigateur, retour au chargement normal, annonce et focus, active par defaut et coupee par `localStorage`. Verifiee aussi dans Chromium (page d'essai avec les vrais composants) et dans Firefox sur Superviseur.
- Regles de prechargement et exclusions, transitions ajoutees seulement apres le montage, prechargement des composants pendant les temps morts (sans les `eager`, ni avec Save-Data, et apres l'ouverture d'une page prerendue), mesure du montage.

## 0.15.0 (2026-10-07)

### Ajouts

- **`@oremis/prisme/styles-scoped.css`** : la feuille de Prisme pour une page Bootstrap (ou autre). Aucune regle sur `html`, `body` ou les elements nus, et chaque classe utilitaire ne s'applique qu'aux elements Prisme et a leur contenu. `styles.css` definit des `.collapse`, `.container`, `.table`, `.border`... sans prefixe : `.collapse { visibility: collapse }` cachait la sidebar repliable de Bootstrap. Les composants s'ecrivent ensuite dans la page, sans shadow DOM (voir README).
- **`@oremis/prisme/fonts.css`** : Roboto auto-hebergee (`@fontsource/roboto`, desormais dependance de Prisme), en une ligne au lieu de quatre imports.
- **`PrButton` avec `href`** rend un vrai lien `<a>` style comme un bouton (desactive : sans `href`, `aria-disabled`).
- **`PrSelect` accepte une option vide** (`{ value: '' }`, « Aucun ») : reka-ui la refusait ; v-model et formulaire recoivent `''`.
- **`error` accepte le tableau de messages de Laravel** sur tous les champs (`string | string[]`, premier message affiche). Type `PrFieldError` exporte.
- `PrNavbar` : `hide-title-on-mobile` (garde seulement le logo sous 780 px). `PrNavbarUserMenu` : emplacement `header` pour des lignes supplementaires dans l'en-tete du menu.

### Corrections

- **`PrCheckbox` avec `default-checked` sans valeur** (usage Blade) restait decochee : le type importe de reka empechait Vue de reconnaitre un booleen.
- `PrPagination` change de page sans `v-model:page`.

### Tests

- Interactions de `PrCheckbox`, `PrSwitch`, `PrToggle`, `PrDatePicker` et `PrPagination`, avec et sans `v-model` ; option vide de `PrSelect` ; lien `PrButton` ; tableau d'erreurs.
- Tests unitaires de `usePrTheme` et de `getPrThemeInitScript` (le script avant Vue applique le meme theme), et de la transformation de `styles-scoped.css`.
- `TESTING.md` a jour.

## 0.14.0 (2026-10-07)

### Changements visibles

- **Les toasts `danger` restent affiches jusqu'a ce qu'on les ferme**, sauf `duration` explicite (5 s laissaient trop peu de temps pour lire une erreur, WCAG 2.2.1). Les autres variantes gardent 5 s par defaut.
- **Couleurs plus lisibles (WCAG AA).** Les apps verront ces teintes changer, sans rien a modifier :
  - texte secondaire (`--pr-color-text-muted`, `--pr-color-text-subtle`) plus fonce en clair et plus clair en sombre : 4,5:1 minimum, y compris sur les fonds gris et bleu clair (placeholders et sous-titres de la sidebar etaient a 2,5:1) ;
  - bordures des champs (`--pr-color-border-strong`) a 3:1 contre la surface (1,48:1 avant) ;
  - `--pr-color-success` et `--pr-color-danger` un cran plus fonces en clair, pour les badges et messages sur fond pale ;
  - badge `neutral` sur fond blanc ;
  - contour de focus bleu clair dans la navbar (2,35:1 avant).
- `PrSelect` accepte `aria-label` quand aucun libelle n'est affiche ; le choix du nombre de lignes de `PrDataTable` est nomme.

### Corrections

- **Types perdus depuis l'entree principale.** Depuis les premieres versions, TypeScript resolvait `./atoms/Button` vers le fichier `.js` sans declaration : les props importees depuis `@oremis/prisme` valaient `any` (erreur TS7016 sans `skipLibCheck`). Chaque entree de composant a maintenant sa declaration.
- `PrButton` en chargement garde son nom accessible (le texte etait retire pour les lecteurs d'ecran).
- `PrRichTextEditor` : le libelle, l'aide, l'erreur et l'etat obligatoire sont sur la zone editable elle-meme (la zone n'avait pas de nom).
- `PrFileUpload` : le champ fichier n'est plus imbrique dans la zone de depot ni dans l'ordre de tabulation ; la zone est nommee par le libelle.
- `PrCommand` sans resultat n'expose plus de `listbox` vide, et annonce le message.
- Accent retabli dans « ligne(s) sélectionnée(s) ».
- `aria-describedby` ne pointe plus vers l'aide quand l'erreur l'a remplacee (`PrInput`, `PrTextarea`, `PrSelect`, `PrCheckbox`, `PrSwitch`).
- `PrInput` et `PrTextarea` : sans `model-value`, un `value="{{ old('x') }}"` Blade remplit le champ (la valeur vide par defaut l'ecrasait).
- **Reflow** : `PrButton` passe a la ligne au lieu de deborder sur un ecran etroit ; pieds de `PrDialog`, `PrSheet` et `PrAlertDialog` qui passent a la ligne ; titres longs de dialog qui ne poussent plus la croix hors de l'ecran.
- **Animations reduites** : le reglage systeme s'applique a tous les elements Prisme (squelette, switch, onglets, sidebar...), et la barre de progression du toast est masquee.
- Cibles tactiles de 24 px pour les boutons de suppression de `PrTagInput`, `PrCombobox`, `PrFileUpload` et l'effacement de `PrCombobox`.
- `PrNavbar` est un `<header>` et le nom de l'app un paragraphe : plus de `<h1>` « OREMIS » sur chaque page ni de deux reperes « Navigation principale ».
- Sidebar : une entree desactivee ne navigue plus ; le bouton de repli n'annonce plus un etat « enfonce » contradictoire.
- `PrProgress` calcule le pourcentage par rapport a `max` et a un nom (`label` ou `aria-label`) ; les envois de `PrFileUpload` sont nommes.
- `PrStepper` : etapes de vrais boutons, chiffre lisible en theme sombre.
- `PrDataTable` : tri annonce (`aria-sort`), case de ligne nommee par la premiere colonne au lieu de l'identifiant, filtre nomme.
- `PrCommand` : champ de recherche nomme ; action de `PrToast` annoncee par son libelle.
- **`PrCalendar` accessible** : grille de dates ARIA (chaque jour nomme par sa date complete, jour choisi annonce et visible, aujourd'hui signale), navigation au clavier (fleches, Debut/Fin, Page precedente/suivante, Maj pour l'annee), un seul jour dans l'ordre de tabulation, focus visible.
- `PrToggleGroup` (choix unique) et `PrStepper` horizontal defilent sur un ecran etroit au lieu de deborder.
- Types publies de `PrNavbarUserMenu` simplifies (slot declare) : ils recopiaient tout le type de reka et echouaient selon la version de Vue/TypeScript de l'app.

### Ajouts

- **`registerPrisme`** (`@oremis/prisme/blade`) : enregistre sur une app Vue montee sur du Blade les composants passes en `eager`, et tous les autres a la demande (un petit fichier par composant), avec un squelette optionnel pendant le chargement. Remplace le script de generation et la liste « eager » que chaque app recopiait (forge, superviseur). Voir le README.
- `PrCalendar` accepte `default-value`.

### Performance et packaging

- **L'entree principale est enfin decoupable** : `import { PrButton } from '@oremis/prisme'` embarquait toute la librairie (413 kB), c'est 3 kB comme l'import par chemin.
- **Un seul build partage** (`preserveModules`) au lieu d'un build par composant : chaque module n'existe qu'une fois, l'etat partage aussi (AppShell et Sidebar, `usePrTheme`) quel que soit le chemin d'import. `reka-ui` et `@lucide/vue`, deja des dependances, ne sont plus recopies dans le paquet. Paquet : 590 kB a 112 kB.
- Dependances tiptap : versions en `^3.31.3` au lieu d'exactes, `@tiptap/core` declare.

### Tests

- Les tests Storybook echouent desormais sur toute violation d'accessibilite (axe, `a11y.test: 'error'`) : 163 stories passent.
- Un test calcule les contrastes des tokens, en clair et en sombre, pour qu'un changement de couleur ne puisse plus les degrader sans le voir.

## 0.13.1 (2026-10-07)

### Corrections

- **Champs utilises sans `v-model`** (formulaire Blade classique, avec seulement `name` et `default-value`) : `PrRadioGroup` restait fige sur sa valeur par defaut, `PrTagInput` n'affichait ni n'envoyait les tags, `PrCombobox` envoyait une valeur vide, les boutons +/- de `PrNumberInput` ne faisaient rien, l'element choisi de `PrToggleGroup` devenait invisible et `PrRichTextEditor` envoyait le texte d'origine au lieu du texte modifie. Chacun garde maintenant sa valeur en local, comme `PrSlider` ; un `v-model` reste prioritaire. `PrTagInput`, `PrCombobox`, `PrNumberInput`, `PrToggleGroup` et `PrFileUpload` acceptent un `default-value`.
- **`PrFileUpload` envoie enfin ses fichiers** dans un formulaire natif : les fichiers deposes ou ajoutes en plusieurs fois etaient perdus, et `required` bloquait l'envoi.
- `PrCombobox` en choix multiple avec `required` bloquait l'envoi une fois des options choisies.
- **`PrToast`** : la barre de progression s'arrete quand le toast est survole, a le focus ou que la fenetre est en arriere-plan, comme le minuteur de fermeture (avant, la barre se terminait et le toast restait affiche). La mise en page en 3 colonnes faisait passer la croix a la ligne avec une icone et une action, et repoussait un texte court vers la droite : elle est remplacee par un flex.
- `PrNumberInput` et `PrTagInput` (et leurs types) sont exportes par l'entree principale ; un test verifie desormais que tout composant enregistre l'est aussi.

### Accessibilite

- `PrRadioGroup` est nomme par son libelle (`aria-labelledby`) : un lecteur d'ecran annonce la question avant les options.
- Bouton `danger` en theme sombre : texte blanc sur rouge a 2,77:1, porte a 4,83:1 avec les nouveaux tokens `--pr-color-danger-solid` et `--pr-color-danger-solid-hover` (aussi utilises par les pastilles de la sidebar).
- `aria-describedby` ne pointe plus vers l'aide quand l'erreur l'a remplacee (`PrRadioGroup`, `PrTagInput`, `PrCombobox`, `PrNumberInput`, `PrToggleGroup`).
- Accents retablis dans les textes lus par les lecteurs d'ecran (« Page précédente », « Sélectionner », « Réduire la navigation », « Passer en thème sombre »...).

### Publication

- Merger `develop` dans `main` publie la version de `package.json` sur npm, puis cree le tag et la release GitHub (voir README, « Publier une version »). Les tests tournent sans droits, la publication dans un job a part.
- Nouveau workflow `ci.yml` : verification des types, tests et build sur chaque PR et sur `develop`.

## 0.13.0 (2026-09-30)

### Changements cassants

- **`PrRichTextEditor` quitte l'entree principale.** Il est desormais expose par `@oremis/prisme/editor`, avec le node tiptap `Callout` et un nouveau plugin `PrismeEditor`. En consequence :
  - `import { PrRichTextEditor } from '@oremis/prisme'` ne fonctionne plus ;
  - `app.use(Prisme)` n'enregistre plus `PrRichTextEditor` (`<pr-rich-text-editor>` en Blade) ;
  - `componentPaths` (`@oremis/prisme/registry`) ne liste plus `PrRichTextEditor`.

  Pourquoi : `dist/prisme.js` importait statiquement tiptap et lowlight, pourtant declares en `peerDependencies` optionnelles. Une app sans tiptap qui importait simplement `PrButton` depuis `@oremis/prisme` cassait au build et aux tests (`Cannot find package '@tiptap/extension-character-count'`). Un `import()` dynamique n'aurait pas suffi (les bundlers le resolvent aussi au build), et rendre tiptap obligatoire aurait impose ~20 paquets a toutes les apps. L'entree principale et `@oremis/prisme/registry` n'importent plus aucun paquet tiptap (verifie par `src/entries.test.ts`).

  Inchange : l'import par chemin `@oremis/prisme/components/molecules/RichTextEditor`, `@oremis/prisme/tiptap/callout`, `@oremis/prisme/styles/editor-content.css`, et les styles de l'editeur, toujours inclus dans `@oremis/prisme/styles.css`.

- **Styles de base sur `:host`.** Dans un shadow root, l'element hote recoit maintenant la police (`--pr-font-sans`), l'interligne et la couleur de texte de Prisme (comme `<html>`/`<body>` dans un document). Le texte des composants montes via `mountPrismeIsolated()` n'herite donc plus de la police/couleur de la page hote. Sans effet hors shadow DOM.

#### Migration

```diff
- import { PrRichTextEditor } from '@oremis/prisme'
+ import { PrRichTextEditor } from '@oremis/prisme/editor'
```

```diff
  import Prisme from '@oremis/prisme'
+ import { PrismeEditor } from '@oremis/prisme/editor'

- app.use(Prisme)
+ app.use(Prisme).use(PrismeEditor) // seulement si <pr-rich-text-editor> est utilise en Blade
```

### Corrections

- **`mountPrismeIsolated()` : les tokens s'appliquent dans le shadow root.** `tokens.css` et `themes.css` declaraient les tokens (`--pr-color-*`, `--pr-space-*`...) uniquement sur `:root`/`[data-pr-theme]`, qui ne correspondent a rien dans un shadow root : les composants montes n'avaient ni couleurs ni espacements (sauf s'ils les heritaient d'une page hote utilisant elle-meme Prisme). Ils sont maintenant aussi declares sur `:host`, `:host([data-pr-theme="dark"])` et `:host(:not([data-pr-theme]))` (theme systeme). Les contournements existants (`data-pr-theme` pose a la main, `replaceAll(':root', ':root,:host')`) restent compatibles mais deviennent inutiles.

### Ajouts

- `@oremis/prisme/editor` : `PrRichTextEditor`, `PrRichTextEditorProps`, `Callout`, `PrCalloutAttributes`, `PrCalloutVariant` et le plugin `PrismeEditor`.
- `mountPrismeIsolated()` : option `theme` (`'light'`, `'dark'` ou `'document'`), qui pose `data-pr-theme` sur l'element hote. `'document'` recopie `<html data-pr-theme>` et suit ses changements, le theme de `usePrTheme()` n'etant pas visible depuis le shadow root. Omise, l'attribut de l'hote n'est pas modifie (comportement actuel). Nouveau type `PrIsolatedTheme`.
- Story `Composables/mountPrismeIsolated`, dont les tests (Playwright) verifient que les tokens sont definis et appliques dans le shadow root, en clair et en sombre.

### Documentation

- README : Roboto auto-hebergee (`@fontsource/roboto`) au lieu de Google Fonts, qui transmet l'IP des visiteurs a Google (RGPD) ; police a charger dans le document hote avec `mountPrismeIsolated()`.
- README : `mountPrismeIsolated()`, option `theme`, surcharge de tokens dans le shadow root, et CSS des SFC du consommateur a passer via `styles` (non injecte dans le shadow root en build librairie).
