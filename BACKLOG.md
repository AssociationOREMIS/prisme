# Backlog

Ce qui reste à faire ou à décider sur Prisme. Voir `TESTING.md` pour la checklist de validation manuelle.

## Vers la 1.0.0 (2026-12-28)

29 versions candidates en onze semaines, parce que chacune apportait encore des composants : la phase de test ne se terminait jamais et les apps prenaient du retard. Dans l'ordre :

1. **Gel des nouveautés.** Jusqu'à la 1.0.0, seulement les corrections retenues de l'audit du 28 décembre 2026. Une idée de composant ou d'option va dans ce fichier, pour une 1.1.
2. **Dernière version candidate**, avec les lots de l'audit. Avant de la publier, faire les essais sur de vrais appareils de `TESTING.md` (« Audit du 28 décembre 2026 »).
3. **La monter dans les apps**, d'abord data et formation (celles qui utilisent le plus de composants), puis site, safir, ca, chat, superviseur-new et forge. Rien ne se fait tout seul : `^1.0.0-rc.x` accepte les versions suivantes, 1.0.0 comprise, mais le fichier de verrouillage garde la version installée. Il faut lancer `npm update @oremis/prisme` (pnpm pour chat) dans chacune, puis lire dans le changelog les « À vérifier dans les apps » de toutes les versions sautées, surtout pour forge et superviseur-new.
4. **Une à deux semaines sans correction bloquante** dans les apps. Une correction bloquante donne une nouvelle version candidate et relance ce délai.
5. **Publier la 1.0.0.** Elle prend toute seule le tag npm `latest` (aujourd'hui sur la 0.23.0). Dans le même commit, retirer `@next` des commandes d'installation du README et de l'introduction du Storybook : `src/readme.test.ts` échoue tant que ce n'est pas fait.
6. **Ensuite** : nouveautés en 1.x.0, corrections en 1.x.y, changements cassants gardés pour la 2.0.

Versions installées le 2026-12-28 : forge rc.3, superviseur-new rc.13, ca et chat rc.24, safir rc.26, site et formation rc.28, data rc.29.

Décidé le 2026-12-28 : les composants de chat sont « expérimentaux » dans la 1.0.0, et le fondu entre deux pages est coupé par défaut. Pour une 1.1 : compléter `PrChatComposer` (champ qui grandit, signal de frappe, place pour les émojis et les modèles) et `PrChatThread`, puis les essayer dans l'entraînement de l'Opérateur du chat, jamais dans la bulle, qui doit rester légère. Aussi pour une 1.1 : une confirmation de suppression simple à poser dans une page Blade.

À décider avant la 1.0.0 : les composants les plus récents (`@oremis/prisme/pdf`, `PrWorkspace`) sont-ils stables comme le reste, ou annoncés « expérimentaux » ? Le README promet aujourd'hui la stabilité de toute l'API, `./pdf` compris, et data utilise déjà l'entrée PDF.

## Audit du 28 décembre 2026 : ce que les lots 1 et 2 laissent ouvert

Le lot 1 (saisies perdues, formulaires bloqués) et le lot 2 (téléphone, petits écrans, texte agrandi) sont faits, voir `CHANGELOG.md`, « Non publie ». Laissé de côté volontairement :

- **Navigation** : envoyer un autre formulaire de la page (supprimer, par exemple) ne passe pas par `usePrUnsavedGuard`. Un message flash de Laravel peut encore se perdre quand la page d'arrivée doit être rechargée en entier.
- **`PrRichTextEditor`** : l'adresse d'un lien se demande toujours avec la fenêtre du navigateur (`window.prompt`). Une image copiée d'un site web garde l'adresse de ce site.
- **`PrDialog`** : la croix et Échap ferment sans demander, même après une saisie. L'ordre d'un `PrSortableList`, les zones de `PrImageAnnotator` et les champs de `PrPdfFieldEditor` ne comptent pas comme une modification.
- **`PrSheet`** : avec un texte à 200 % et une longue description, son contenu peut devenir très petit. `PrDialog` a déjà la bonne mise en page, à reprendre si le cas se présente.
- **`PrImageAnnotator` agrandi** sur un téléphone couché : l'image reste petite (`image-max-height`).
- **Seuils en pixels** : `PrContainer`, `PrSection`, `PrHero`, `PrBand`, `PrPanel`, `PrFooter`, `PrSplit`, `PrTabs`, `PrFab`, `PrReveal` et `PrEmbed` gardent `780px`. Avec un texte agrandi, leurs marges changent un peu avant ou après le menu.
- **`PrCarousel`** classique ne se fait pas glisser au doigt (seule la variante `testimonials`). Aucune app ne l'utilise.

## Rappel : l'enregistrement dans `registry.ts` est manuel et facile à oublier

`PrTagInput`/`PrNumberInput` avaient déjà été oubliés une fois (voir plus bas, § "Soumission de formulaire native") : buildés et exportables via `@oremis/prisme/components/...`, mais absents de `src/components/registry.ts`, donc invisibles à `app.use(Prisme)` et à `componentPaths`/`paths.generated.ts`. `PrRichTextEditor` (ajouté le 2026-09-12) a bien été enregistré dans `registry.ts` (+ `src/index.ts`) dès sa création — mais comme ce n'est vérifié par aucun test automatisé (rien n'échoue si un nouveau composant reste juste un dossier sous `src/components/`), tout futur nouveau composant reste exposé au même oubli. **Réglé le 2026-10-09** : `src/components/registry.test.ts` lit les `export { default as PrXxx }` de chaque dossier de composant et échoue si l'un d'eux manque à `componentRegistry` ou aux exports nommés de `src/index.ts` (`src/editor.ts` pour `PrRichTextEditor`).

## Bug critique corrigé le 2026-09-09 (noté a posteriori vu la gravité)

**`PrCheckbox`, `PrSwitch` et `PrToggle` étaient totalement non-contrôlables** : leur wiring interne passait `:checked`/`:default-checked` (ou `:pressed`/`:default-pressed`) aux composants reka-ui sous-jacents (`CheckboxRoot`, `SwitchRoot`, `Toggle`), mais ces trois primitives reka-ui utilisent en réalité `modelValue`/`update:modelValue` (et `defaultValue`), pas `checked`/`pressed`. Résultat : `:checked`/`@update:checked` atterrissaient dans les `$attrs` de la primitive (silencieusement absorbés, aucune erreur), qui tournait alors en mode **non contrôlé** — un clic faisait bien visuellement basculer l'état (`data-state`), mais aucun `update:checked`/`update:pressed` n'était jamais émis vers le parent, et changer la prop `checked` depuis le parent n'avait aucun effet visuel. Un `v-model:checked`/`v-model:pressed` — le pattern documenté dans le README — ne fonctionnait donc jamais réellement.

Trouvé en branchant `PrCheckbox` dans un vrai scénario contrôlé (`PrDataTable` `selectable`, page de test `/dev/selectable-datatable-test`) : la sélection ne se répercutait jamais côté parent malgré un clic visuellement "réussi". Confirmé aussi sur `PrSwitch`/`PrToggle` (même schéma reka-ui `modelValue`).

**Corrigé** dans `src/components/atoms/Checkbox/PrCheckbox.vue`, `src/components/atoms/Switch/PrSwitch.vue`, `src/components/atoms/Toggle/PrToggle.vue` : binding changé vers `:model-value`/`:default-value`/`@update:model-value` en interne, l'API publique de ces trois composants (`checked`/`pressed`, `update:checked`/`update:pressed`) reste inchangée. Vérifié : `npm run type-check` + 177 tests passent, et en navigateur réel — un header "select all" de `PrDataTable` (jamais cliqué lui-même) reflète correctement l'état `checked`/`indeterminate` calculé par le parent, et cliquer ce header propage bien `checked` à toutes les lignes (jamais cliquées individuellement) : contrôle externe confirmé dans les deux sens, pas seulement au clic direct.

Ce bug touchait potentiellement **tout usage contrôlé** de ces trois composants dans `forge` ou tout futur projet — à surveiller si un comportement de case à cocher/switch/toggle semblait "figé" avant cette date.

## `PrScrollArea` : le contenu débordant était coupé sans scroll possible

Trouvé le 2026-09-09 par l'utilisateur sur `/dev/components-smoke-test` ("semble pas fonctionner"). `ScrollAreaRoot` ne reçoit qu'un `max-height` (il grandit avec le contenu jusqu'à ce plafond, ce n'est pas une hauteur fixe) — `ScrollAreaViewport` était en `height: 100%`, un pourcentage de hauteur dans un parent dont la hauteur reste "auto" ne fait rien en CSS. Le viewport ne se limitait donc jamais vraiment, et une fois le contenu plus haut que `max-height`, c'est l'`overflow-hidden` du conteneur externe qui coupait la fin du contenu — sans aucun moyen de scroller pour la voir.

Corrigé (`src/components/molecules/ScrollArea/PrScrollArea.vue`) avec le pattern déjà utilisé par `PrDialog` pour le même problème : `flex flex-col` sur `ScrollAreaRoot`, `flex-1 min-h-0` sur `ScrollAreaViewport` (au lieu de `size-full`), et les scrollbars repositionnées en overlay `absolute` plutôt qu'en flux normal.

## `PrSidebar` : badges de notification + réalignement visuel sur `data`/`formation` (2026-09-13)

Ajouté `badge-count`/`badge-max`/`badge-dot` sur `PrSidebarItem` et `PrSidebarSubItem` (rendu par `PrSidebarIcon`) : pastille rouge ancrée sur l'icône (visible en sidebar réduite comme étendue), avec ou sans chiffre (plafonné à `badge-max`, `99+` par défaut au-delà). Demande initiale : reproduire le compteur de `pending-changes` de `data` (`resources/views/partials/sidebar.blade.php`, alimenté par un `View::composer` dans `AppServiceProvider.php`), mais en générique/réutilisable plutôt que couplé à une route précise.

En creusant `data`/`formation` (`resources/sass/_base.scss`) pour ce ticket, l'utilisateur a demandé au passage de rapprocher visuellement `PrSidebar` de ces deux apps ("je trouve celle de data et formation colle plus à nos designs actuels"). Comparaison des valeurs hex codées en dur dans `_base.scss` avec `src/styles/tokens.css` : correspondances exactes déjà en place (`--sidebar-icon-bg: #f1f5f9` = `--pr-neutral-100`, `--sidebar-border: #e2e8f0` = `--pr-neutral-200`, `--navbar-bg: #0d2c99` = `--pr-blue-900`), mais trois écarts réels :
- Le fond de la sidebar (`--sidebar-bg: #f8fafc` = `--pr-neutral-100`... en fait `--pr-color-background`, pas `--pr-color-surface` qu'utilisait `PrSidebar.vue` — la sidebar Prisme était blanc pur, `data`/`formation` légèrement gris).
- La boîte d'icône avait une bordure (`border-[var(--pr-color-border)]`) et un survol teinté bleu (`primary-soft`/`primary-border`/`primary`) ; `data`/`formation` n'ont aucune bordure sur `.nav-icon` et un survol neutre (gris plus foncé, jamais de bleu en aperçu avant l'état actif).
- L'icône active passait en bleu (`--pr-color-primary`, cohérent avec la navbar) ; `data`/`formation` utilisent un vert dédié (`--sidebar-active-bg: #31c48d`, à l'origine une teinte Flowbite) pour contraster avec la navbar bleu foncé. Mappé d'abord sur `--pr-color-success` (token sémantique le plus proche) — **puis sur demande explicite ("utilise au le même vert que data stp") remplacé par un token dédié `--pr-color-sidebar-active: #31c48d`** (`src/styles/themes.css`, défini identique en clair/sombre faute d'équivalent sombre chez `data`/`formation`) : `--pr-color-success` reste inchangé pour tout le reste de la librairie (badges, toasts...), seul l'accent actif de la sidebar utilise la teinte exacte de `data`/`formation`.

Corrigé dans `sidebarIconStyles.ts` (bordure supprimée, survol et état actif recolorés) et `PrSidebar.vue` (fond `--pr-color-background`). Vérifié visuellement (Playwright, `Complete example` story) en clair, en sombre, au survol et avec les nouveaux badges — pas de régression sur les 198 tests. Le bouton "Réduire la navigation" (`PrSidebarCollapseButton`) garde volontairement son fond `--pr-color-surface` (blanc) : il doit rester visible comme un bouton posé sur le nouveau fond gris de la sidebar, pas se fondre dedans.

**Deuxième passe (même jour)** : la simple correspondance de couleurs ne suffisait pas ("tu peux utiliser vraiment le même design... c'est pas possible ?") — l'espacement/la densité restaient ceux, plus spacieux, d'origine Prisme. Repris `_base.scss` pour les métriques exactes et mappé sur les tokens Prisme correspondants :
- `.nav-item-card` : `padding: 0` + `gap: 1rem` (16px) → `sidebarItemLinkBaseClass` passe de `p-[var(--pr-space-2)]`/`gap-[var(--pr-space-3)]`/`min-h-[3.25rem]` à `p-0`/`gap-[var(--pr-space-4)]`, hauteur de ligne désormais purement intrinsèque (l'icône de 36px la contraint déjà).
- `.nav-icon` : `border-radius: 0.5rem` (8px, = `--pr-radius-lg`) alors que l'icône Prisme était en `--pr-radius-md` (6px).
- `.nav-title` : `font-size: 0.9375rem` = `--pr-font-size-md` (Prisme utilisait `--pr-font-size-sm`, 14px au lieu de 15px). `.nav-subtitle` : `0.8125rem` (13px, pas de token exact → valeur arbitraire), couleur alignée sur `--pr-color-text-subtle` (= `--pr-neutral-400`, la vraie correspondance hex du `--sidebar-text-muted` de `data`/`formation`, pas `--pr-color-text-muted`/neutral-500 utilisé jusque-là).
- `.sidebar-nav { padding: 1.25rem 1rem }` → le conteneur scroll passe de `px-[var(--pr-space-3)] pt-5 pb-4` (asymétrique, 12px horizontal) à `px-[var(--pr-space-4)] py-[var(--pr-space-5)]` (16px/20px symétrique).
- Les overrides de padding collapsed/mobile dans `PrSidebar.vue` (qui restauraient l'ancien `p-2` de base) nettoyés en cohérence (`py-0` en collapsed, comme `data`/`formation` ; plus de ré-ajout de padding en flyout mobile).

Non repris (périmètre jugé trop profond pour ce ticket, à discuter si besoin) : les sous-items de `.nav-submenu` chez `data`/`formation` ont une icône plus petite (32px vs 36px) et un padding propre (0.5rem/0.75rem) — `PrSidebarItem` imbriqué (utilisé pour les sous-menus) garde la même taille d'icône qu'au premier niveau, et `PrSidebarItemSubItems` garde son propre style Prisme (ligne verticale de guidage `border-l`) plutôt que le simple retrait `padding-left: 1.5rem` de `data`/`formation`. Revérifié visuellement (clair/sombre/survol/collapsed/badges) + 198 tests toujours au vert après cette deuxième passe.

**Troisième passe (même jour)** : l'utilisateur a demandé une analyse explicite ("pourquoi pas les mêmes icônes/dimensions/le même réduire la navigation ? dis-moi ce qui t'empêche"). Réponse après vérification :
- Dimensions (`--pr-sidebar-width`/`--pr-sidebar-collapsed-width`/`--pr-navbar-height`) : déjà identiques à `--sidebar-width`/`--sidebar-collapsed-width`/`--navbar-height` (280px/70px/60px) — rien à faire, correspondance déjà exacte.
- Bouton "Réduire la navigation" : aucune contrainte réelle, c'était juste un choix de style par défaut. Refait à l'identique de `.sidebar-close-btn` dans `PrSidebarCollapseButton.vue` : pleine largeur, fond plat (`--pr-color-surface-subtle`), séparateur `border-t` uniquement (plus de pilule blanche bordée/arrondie). `PrSidebar.vue` restructuré en conséquence (le bouton sort du wrapper `footer` paddé/bordé, qui ne sert plus qu'au slot `#footer` custom).
- Icônes : seul vrai point d'architecture (pas un blocage). `data`/`formation` utilisent Font Awesome (classes CSS) ; **tout** Prisme (pas que la sidebar) attend un composant Vue dimensionné via `:size`/`:stroke-width`, l'API de Lucide — la seule bibliothèque d'icônes de la librairie. Faisable via un adaptateur, mais introduirait la première icône non-Lucide de Prisme (rupture de cohérence visuelle avec le reste de la librairie). Laissé en l'état, décision à prendre séparément si besoin.

Au passage, l'utilisateur a noté que l'animation du chevron de sous-menu différait : Prisme utilisait `ChevronDown` (pointant déjà vers le bas, pivotant à 180° = vers le haut une fois ouvert) alors que `data`/`formation` utilisent `fa-chevron-right` (pointant à droite, pivotant à 90° = vers le bas une fois ouvert, `transition: transform 0.2s ease`). Corrigé dans `PrSidebarItem.vue` : `ChevronRight` + `rotate-90`, durée alignée sur 200ms (reste sur l'easing standard de Prisme, différence jugée imperceptible).

Puis l'utilisateur a demandé la teinte de vert exacte plutôt que le token `--pr-color-success` mappé en passe 1 (voir plus haut, remplacé par `--pr-color-sidebar-active: #31c48d`).

**Quatrième passe (même jour)** : trois demandes complémentaires, au-delà de la seule sidebar —
- **Logo navbar** : `PrNavbar.vue` retombait sur `/oremis-logo.svg` (un chemin local que l'app consommatrice doit fournir elle-même). Changé en `https://static.oremis.fr/img/logos/oremis-logo-white.svg` (vérifié accessible, `image/svg+xml`, 19 Ko) — le vrai logo OREMIS s'affiche par défaut sans qu'aucune app n'ait à déposer de fichier local. `logoSrc` reste disponible pour surcharger.
- **Police** : `data`/`formation` chargent `Roboto` (Google Fonts, `app.blade.php`) ; `--pr-font-sans` de Prisme listait `Inter` en premier — mais Prisme ne chargeait déjà aucune police lui-même (`preview-head.html` de Storybook était vide, donc même les captures précédentes de cette session rendaient en fallback système, pas en Inter). Changé pour `Roboto` en tête de pile (même charge que `data`/`formation` : c'est à l'app consommatrice de charger la police, documenté dans `README.md` § Typographie) + ajouté le lien Google Fonts dans `preview-head.html` pour que Storybook reflète le rendu réel.
- **Fond gris de l'app** : `.main-wrapper` de `data`/`formation` est en `#f1f5f9` (= `--pr-neutral-100`/`--pr-color-surface-subtle`), *plus gris* que leur sidebar (`#f8fafc`/neutral-50, déjà traité passe 1). `PrAppShell.vue` utilisait `--pr-color-background` (neutral-50) pour tout le shell, donc sidebar et contenu avaient la même teinte — changé le fond racine du shell en `--pr-color-surface-subtle` pour retrouver la même hiérarchie à deux teintes (contenu légèrement plus gris que la sidebar).

Revérifié visuellement (Playwright) + 198 tests toujours au vert après ces deux dernières passes.

**Cinquième passe (même jour)** : titre de démo illisible + nouveau composant `PrNavbarUserMenu`.
- **`.nav-story-title` blanc sur la page Docs** : signalé par l'utilisateur ("non lisible car blanc"). Reproduit uniquement en vue Docs (autodocs), pas en vue Story isolée — `.nav-story-title` (le `<h1>` "Contenu applicatif" des démos) n'avait pas de couleur explicite et héritait normalement de `--pr-color-text`, mais la page Docs (thème sombre du manager Storybook) impose sa propre couleur de titre par défaut qui gagnait par héritage direct dans le même document. Corrigé en ajoutant `color: var(--pr-color-text)` explicite à `.nav-story-title` (`navigation.stories.css`) — un bug de story de démo, pas de `PrSidebar`/`PrAppShell` eux-mêmes.
- **`PrNavbarUserMenu`** (nouveau, `src/components/layouts/Navbar/PrNavbarUserMenu.vue`) : demande explicite de reproduire "le même système déroulant que Data" pour le menu utilisateur (nom, identifiant entre parenthèses, dropdown). Construit sur `PrDropdownMenu` existant plutôt qu'en composant monolithique : trigger (icône `CircleUser` + nom + `identifier` optionnel entre parenthèses + chevron qui pivote à l'ouverture), en-tête du menu généré depuis les props (`name`/`identifier`/`email`/`roles` joints par " | ", `rolesFallback`), puis un slot par défaut (mêmes render-props que `PrDropdownMenu` : `item`/`separator`/`itemClass`/`dangerItemClass`/`separatorClass`) pour que l'app consommatrice ajoute ses propres entrées ("Mes demandes", "Déconnexion" en rouge...), exactement la structure du `<ul class="dropdown-menu">` de `data`/`formation` mais en Vue/Reka UI plutôt qu'en Bootstrap. Enregistré dans `registry.ts`/`src/index.ts`/`Navbar/index.ts` (cf. rappel en tête de ce fichier sur l'oubli facile de cette étape). Stories ajoutées (`Default`, `WithExtraItem`, `WithoutIdentifier`).
- **Bug trouvé au passage (préexistant, pas lié à `PrNavbarUserMenu`)** : dans `PrDropdownMenu.vue`, `dangerItemClass` concatenait `itemClass` (qui contient déjà `text-[color:var(--pr-color-text)]`) puis `text-[color:var(--pr-color-danger)]` — même propriété CSS, même spécificité : c'est l'ordre d'insertion dans la feuille de style généré (pas l'ordre des classes dans le HTML) qui décidait, et le texte "normal" gagnait silencieusement. Concrètement, tout item "danger" de `PrDropdownMenu` dans toute la librairie (y compris les actions de ligne `PrDataTable`) s'affichait en texte normal au lieu de rouge. Corrigé avec `!` (déjà le pattern maison pour ce genre de conflit, vu dans `PrRichTextEditor`) : `text-[color:var(--pr-color-danger)]!`. Vérifié (couleur calculée `rgb(220, 38, 38)` après coup, contre `rgb(15, 23, 42)` avant).

Vérifié visuellement (Playwright) + type-check + 201 tests (198 + 3 nouvelles stories `PrNavbarUserMenu`) au vert.

## Couverture de tests d'interaction

Le pattern `play` function (Storybook + `storybook/test`) a été introduit sur `PrDialog`, `PrSheet`, `PrTabs`, `PrCarousel` et `PrRichTextEditor` (`Interaction` story, 2026-09-12 : frappe réelle dans le contenteditable + clic toolbar, exécutée en navigateur réel via Playwright). Jusqu'ici aucune story n'en avait, la suite ne faisait que vérifier l'absence d'erreur au rendu. **Fait le 2026-12-14** : tous les composants interactifs ont maintenant une story avec `play` (les derniers : `PrTooltip`, `PrHoverCard`, `PrDatePicker`, `PrCommand`, `PrThemeToggle`, `PrSlider`, `PrNumberInput`, `PrTagInput`, `PrTextarea`, `PrToggle`, `PrRadioGroup`, `PrStepper`, `PrFileUpload`). Ils ont trouvé trois bogues, corrigés : `PrSlider` désactivé sans `aria-disabled`, l'état « Étape 2 sur 4 » de `PrStepper` masqué à tous, et le style des étapes à venir jamais appliqué. Les composants sans interaction (`PrBadge`, `PrAlert`, `PrSkeleton`...) n'en ont pas besoin. `PrNumberInput` gère depuis le clavier comme un « spinbutton » (flèches, Page haut/bas, Début/Fin).

## Retours d'intégration OREMIS Chat (2026-09-30, version 0.13.0)

Voir `CHANGELOG.md` § 0.13.0 pour le détail. En bref :
- `PrRichTextEditor` sorti de l'entrée principale vers `@oremis/prisme/editor` (plus aucun import tiptap dans `dist/prisme.js`/`dist/registry.js`, garanti par `src/entries.test.ts`). Changement cassant. Corrigé le 2026-10-07 : **formation l'importe depuis l'entrée principale** (`editors/lesson-editor.js`, sur 0.12) et cassera en passant à 0.13+ ; data l'importe par chemin.
- Tokens déclarés aussi sur `:host` et option `theme` de `mountPrismeIsolated()` (story `Composables/mountPrismeIsolated`).
- README : Roboto auto-hébergée (`@fontsource/roboto`) au lieu de Google Fonts (RGPD).

Fait le 2026-12-14 :
- Portails dans `mountPrismeIsolated()` : un `ConfigProvider` de reka-ui enveloppe le composant et téléporte les parties flottantes (`PrDialog`, `PrPopover`, `PrTooltip`, `PrSelect`, `PrDropdownMenu`...) dans un conteneur du shadow root (`portalTarget`), où les styles de Prisme s'appliquent. Test unitaire avec un `PrPopover` ouvert.
- Polices : déjà fournies par `@oremis/prisme/fonts.css` (Nunito Sans et Poppins auto-hébergées, `@fontsource`).

Reste ouvert (dans les apps, après publication) : retirer les contournements côté data (`replaceAll(':root', ':root,:host')`, `dataset.prTheme = 'light'`), chat (`data-pr-theme="light"` dans `ChatLauncher.vue`, imports par chemin) et ca (imports par chemin, optionnel).

## Accessibilité : reste de l'audit de la 1.0.0-rc.7 (2026-10-27)

Tout est fait le 2026-12-14 (voir `CHANGELOG.md`, « Non publie ») :

- **`PrRichTextEditor`** : légende des tableaux (`<caption>`, attribut texte du nœud `AccessibleTable` plutôt qu'un nœud enfant, pour que prosemirror-tables ne voie toujours que des lignes) et largeur des colonnes au clavier, dans un panneau « Légende et colonnes du tableau » ; palette fermée de six couleurs contrastées en clair et en sombre à la place de `<input type="color">` ; légende d'image (`<figure>`/`<figcaption>`) ; vérificateur étendu aux titres qui sautent un niveau et aux tableaux sans en-tête.
- **`@tiptap/pm`** : déjà en `peerDependencies` (optionnelle).
- **`PrSiteFooter`** : pas de composant en plus, `PrFooter` porte les liens légaux et gagne `accessibility` (« Accessibilité : partiellement conforme », lié à la déclaration).
- **Sidebar en rail** : `PrTooltip` au survol et au focus clavier à la place du `title`.
- **`PrNavbarUserMenu`** : axe vérifie l'ARIA du menu ouvert (enfants requis, rôles et attributs permis) dans la story `Default`, sans erreur : l'en-tête décrit le menu sans en être un élément.
- **`PrErrorSummary`** : liens vers les champs en erreur (par id, puis par `name`), accepte le sac d'erreurs de Laravel, `focus-on-show`.
- **Filtre de `PrDataTable`** : `filter-label` donne une étiquette visible.
- **`PrCheckboxGroup`** : nouveau composant (`fieldset`/`legend`, `name` pour `roles[]`).

## HTML lisible sans JavaScript en Blade (`PrCrawlable`, 2026-12-09)

`<pr-crawlable>` porte la copie HTML de ce que les composants dessinent à partir de leurs props, pour les robots sans JavaScript (assistants IA) et les visiteurs sans JavaScript ; le balisage de chaque composant est dans le README. Reste ouvert, volontairement :

- **Pas de vues Blade fournies par Prisme.** Les partiels générés existants (`getPrSkeletonStyles()`, `getPrThemeInitScript()`) sont du CSS et du JS sans logique ; une vue de copie serait du Blade (boucles, échappement, `v-pre`) que Prisme ne peut ni exécuter ni tester (pas de PHP dans le dépôt), et ses tableaux ont les champs de chaque site. Le README donne le balisage à recopier. À revoir si un deuxième site le recopie à l'identique.
- **La copie peut diverger du composant** (un lien ajouté au menu mais pas à la copie) : rien ne le vérifie. Un test côté site (le HTML d'une page contient un `h1` et les liens du menu) est la seule garde.
- **Sans JavaScript, les balises `pr-*` montrent leur texte brut** : le libellé d'un `pr-button` apparaît aussi à côté du lien de sa copie. Les cacher (`pr-button:not(:defined)` dans un style `<noscript>`) supposerait que chaque bouton à lien a sa copie : non retenu.
- **Pas d'avertissement pour une copie sans `v-pre`** : Vue compile la copie avec la page, un `{{ }}` saisi y serait évalué au rendu s'il était rendu (il ne l'est jamais, mais une erreur de syntaxe dans l'expression casse la compilation de toute la page). `delimiters` reste le filet de sécurité.

## Formulaires : champs de hauteurs inégales sur une même ligne (2026-12-14)

Corrigé le même jour : `PrCombobox` sans tag garde la hauteur d'un `PrInput` (padding et retour à la ligne seulement avec des tags), et `PrInput`, `PrSelect` et `PrCombobox` ont un slot `append` qui pose un bouton sur la ligne du contrôle (story `SameHeightInARow`). Reste, après publication : retirer le contournement de data (`resources/css/app.css`, commit `5b54503`) et passer le formulaire des pièces jointes de ca au slot `append`.

Le constat d'origine :

- **`PrCombobox` à valeur unique plus haut qu'un `PrSelect` ou un `PrInput` voisin.** `.pr-combobox__anchor` a son propre padding vertical (`py-[var(--pr-space-1)]`, `min-h-[2.375rem]`) en plus de celui de l'input, et `flex-wrap` : dans une colonne étroite, la flèche passe sous l'input. Une rangée de filtres (data, listes des établissements, villes, départements, régions) n'est donc pas alignée. Contournement dans data, `resources/css/app.css` (commit `5b54503` du 2026-12-13) : sans tag, l'ancre passe en `flex-wrap: nowrap` et `padding-block: 0`, et l'input en `width: 0`. À corriger dans `PrCombobox.vue` (padding et retour à la ligne seulement en mode multiple, quand il y a des tags), puis retirer le contournement de data.
- **Un bouton à côté d'un champ qui a un `hint` ou une erreur n'est pas aligné sur le champ.** Le texte sous le champ agrandit le composant : avec `items-end`, le bouton s'aligne sur le bas du texte d'aide, pas sur celui de la boîte de saisie (ca, formulaire des pièces jointes d'une réunion). Avec `items-start`, il s'aligne sur le libellé. Pistes : un slot `append` (ou `actions`) sur `PrInput`, `PrSelect` et `PrCombobox`, rendu sur la ligne du contrôle, ou une rangée de champs documentée qui aligne les boutons sur les contrôles (grille dont le libellé, le contrôle et l'aide sont trois lignes). En attendant, l'app sort le texte d'aide de la rangée.

## `PrImageAnnotator` : tracer dans le zoom de `PrImageViewer` (2026-12-18)

`PrImageAnnotator` s'agrandit dans sa propre fenetre plein ecran (`PrDialog` `size="full"`, bouton « Agrandir »), sans zoom ni deplacement de l'image. Pour tracer sur une image zoomee de `PrImageViewer`, il faudrait que la visionneuse accepte un calque (slot `overlay`) place dans la meme transformation que l'image (`translate` + `scale`), et que l'annotateur convertisse le pointeur avec le rectangle transforme (les pourcentages restent justes) ; les gestes de la visionneuse (balayage, deplacement, pincement) devront alors ceder la place au mode trace. Pas fait dans le lot 1 pour ne pas toucher a `PrImageViewer`.

## PDF a signer (2026-12-24)

- **CA et PIO ont chacun leur visionneuse de pieces d'identite** (`IdCheckDocumentViewer.vue`, `idcheck-viewer.ts`), avec filigrane dans les pixels et telechargement empeche. `PrPdfViewer` ne fait ni l'un ni l'autre : ne pas les remplacer sans ajouter ces deux points.
- **Paraphe sur toutes les pages** : un champ se duplique, mais page par page. Un bouton « Sur toutes les pages » serait utile pour les longues conventions.
