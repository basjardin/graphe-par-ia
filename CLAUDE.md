# doc ia : lecteur de code pour suivre ce que l'IA code

App web locale : affiche la carte d'un projet (`.docia/`), les blocs à relire, le code de chaque bloc.
Se met à jour en direct pendant que l'IA code.
`exemples/wildgenes/` = copie figée d'un mod Minecraft, sert aux tests (le vrai mod est dans `../wildgenes`).
`docs/maquette/` = première maquette, archive, ne pas modifier.

## Utiliser sur un projet

- Une fois : `npm link` dans ce dossier -> commande `docia` partout ; `docia raccourci` -> icône « Lecteur de code » (bureau + menu Démarrer).
- L'app : `docia app` (ou l'icône) ouvre une fenêtre avec l'accueil : projets récents, « Créer la carte d'un projet… ».
- Dans le dossier du projet : `docia open`. Sans carte : prépare le projet (hook, consignes CLAUDE.md) et lance
  Claude Code sans fenêtre (`claude -p`) qui construit la carte ; l'app se remplit en direct (bandeau d'avancement).
- `docia carte` : refaire la carte ; `docia init` : préparer seulement.
- Seul `.docia/` va dans le projet ; l'app reste ici.

## Développer l'outil

- App sur l'exemple : `cd exemples/wildgenes` puis `docia open`
- Vérif complète : `node tools/check.mjs` (taille des fichiers, tests, format, rendu Chrome, bout-en-bout)
- Tests seuls : `npm test` ; format seul : `node tools/validate.mjs exemples/wildgenes`
- Outil : `docia` (open, carte, init, check, map, todo, touched, flag, hook)
- Captures des vues : `node tools/shots.mjs` (exemple par défaut, dans `shots/`)

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `app/server.py` | Entrée du serveur ; branche les routes ; `--dump` affiche le projet en JSON. |
| `app/backend/project.py` | Lecture du projet : réglages, vues, liste des fichiers. |
| `app/backend/web.py` | HTTP : fichiers de l'app, `/api/project`, `/code/`, `/list/`. |
| `app/backend/review.py` | `.docia/review.json` ; `POST /api/review` (« Marquer relu »). |
| `app/backend/live.py` | Surveille le projet ; `/api/events` (rechargement en direct). |
| `app/backend/session.py`, `hub.py` | Projet ouvert (changeable) + récents ; routes de l'accueil (ouvrir, choisir un dossier, créer la carte). |
| `app/js/main.js` | Démarrage et rechargement : charge, valide, met en page, applique review.json. |
| `app/js/state.js` | État partagé (vues, fichiers, sélection, caméra). |
| `app/js/model.js` | Règles des blocs : type, état, relecture. |
| `app/js/files.js` | Rattachement des fichiers aux blocs. |
| `app/js/sections.js` | Sections `[[id]]` du code, coloration. |
| `app/js/validate.js` | Validateur du format `.docia` (pur). |
| `app/js/advice.js` | Couverture : chaque fichier et dossier décrit (pur, « à compléter »). |
| `app/js/review.js` | États de review.json appliqués aux blocs, clés `vue:bloc`. |
| `app/js/layout/*.js` | Une mise en page par fichier (`graph` auto, `file`, `drakon`, `table`). |
| `app/js/render/*.js` | Dessin : schéma, liste, panneau, lecteur de code, fil d'Ariane. |
| `app/js/camera.js` | Zoom et déplacement. |
| `app/js/actions.js` | Navigation : afficher, rafraîchir, sélectionner, ouvrir. |
| `app/js/events.js` | Clics et touches. |
| `app/js/api.js`, `live.js` | Écriture vers le serveur ; écoute des changements. |
| `app/css/*.css` | Styles (ordre de chargement important : base, code, diagram). |
| `tools/docia.mjs` | Outil en ligne de commande pour l'IA ; logique dans `tools/lib/`. |
| `tools/check.mjs`, `render.mjs`, `browser.mjs` | Vérif complète ; Chrome sans fenêtre. |
| `tests/` | Tests `node --test`. |
| `docs/format-docia.md` | Format des fichiers `.docia`. |
| `tools/templates/*.md` | Consignes CLAUDE.md et commande `/docia-carte`, posées dans un projet par `docia init`. |

## Règles

- Lancer `node tools/check.mjs` avant de rendre un travail. Tout doit être vert.
- Aucun fichier de code de plus de 250 lignes : découper sinon.
- Modules purs (`state`, `model`, `files`, `sections`, `validate`, `review`, `layout/*`) : pas de DOM, testables sous Node.
- Une tâche = ses fichiers. Deux tâches en parallèle ne touchent jamais le même fichier.
- Nouveau champ du format `.docia` : l'ajouter dans `validate.js`, `docs/format-docia.md` et un test.
- Les tests qui écrivent (review.json, fichiers) travaillent sur une copie temporaire, jamais sur `exemples/wildgenes/`.
- Commentaires : une ligne, en français, sur les étapes importantes (pas sur chaque ligne).
- Ce projet a sa propre carte (`.docia/`) : l'humain y voit en direct ce que l'IA change.
  Modifier les fichiers avec les outils Edit/Write (le hook marque alors « à relire ») ; après une modif
  par script, lancer `docia touched <fichier>`. Nouveau fichier ou sens changé : mettre la carte à jour.
- Textes de l'interface en français simple.

## Carte du projet (.docia)

Un humain suit ton travail dans le lecteur de code (`node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" open`).
Il voit une carte du projet : des blocs, chacun relié à un fichier ou à une partie de fichier.
La carte se met à jour en direct. Garde-la juste : c'est ce qu'il lit à la place du code.

### Avant de coder

- `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" map` : la carte en texte (ids `vue:bloc`, fichiers, états).
- `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" todo` : ce que l'humain n'a pas encore relu.

### Pendant

- Fichier modifié : le hook marque tout seul « à relire » les blocs touchés. Ne pas écrire `state` à la main.
- Nouveau fichier : le rattacher à un bloc (`path` ou `files`), ou créer un bloc. Sinon il reste « pas encore sur la carte ».
- Nouvelle partie importante d'un fichier (fonction, étape) : commentaire `// [[id]]` au-dessus dans le code, et un bloc avec `"sections": ["id"]`.
- Sens d'un bloc changé : mettre à jour son `role` (une phrase simple, en français, sans jargon).
- Problème vu mais pas corrigé : `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" flag vue:bloc "raison courte"`.
- Seul l'humain marque « relu ».

### Vues

- Vue d'ensemble : `"layout": "graph"`, des `links` (`from`, `to`, `text`, `how`) et des `zones` (`label`, `nodes`). Aucune coordonnée.
- Détail d'un fichier : `file` (liste), `drakon` (déroulé avec conditions oui/non) ou `table` (déclarations).
- Format complet : `C:/Users/basja/Documents/code/doc ia/docs/format-docia.md`.

### Avant de rendre

- `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" check` doit afficher « Carte .docia correcte ».
