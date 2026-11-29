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

- App sur l'exemple : `cd exemples/wildgenes` puis `docia open` (construit `web/dist` au premier lancement)
- Front en développement : `cd web && npm run dev` (serveur Python sur 5174 : `DOCIA_API=...`) ; recompiler : `npm run build` dans `web/`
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
| `core/*.js` | Règles pures (sans écran, testées sous Node) : `state`, `model`, `files`, `sections`, `validate`, `advice`, `review`, `explorer`, `util`, `constants`. |
| `core/layout/*.js` | Une mise en page par fichier (`graph` auto, `file`, `drakon`, `table`) ; `labels.js` place les textes des flèches. |
| `web/` | Front React (Vite + Tailwind + shadcn/ui). `npm run build` -> `web/dist`, que `server.py` envoie. |
| `web/src/lib/` | Chargement (`useProject`, `api`), préparation du projet (`project.js`), aides (`view.js`). |
| `web/src/components/` | Écran façon VS Code : `Workspace` (explorateur, onglets, détails), `Explorer`, `Details`, `CodeView`, `TopBar`, `Home`. |
| `web/src/graph/` | Schéma React Flow ; `elkLayout.js` (ELK : zones, flèches à angles droits, textes), `buildFlow.js`, `nodes.jsx`, `ElkEdge.jsx`, `Canvas.jsx`. |
| `tools/docia.mjs` | Outil en ligne de commande pour l'IA ; logique dans `tools/lib/`. |
| `tools/check.mjs`, `render.mjs`, `browser.mjs` | Vérif complète ; Chrome sans fenêtre. |
| `tests/` | Tests `node --test`. |
| `docs/format-docia.md` | Format des fichiers `.docia`. |
| `tools/templates/*.md` | Consignes CLAUDE.md et commande `/docia-carte`, posées dans un projet par `docia init`. |

## Règles

- Lancer `node tools/check.mjs` avant de rendre un travail. Tout doit être vert.
- Aucun fichier de code de plus de 250 lignes : découper sinon.
- Modules purs (`core/*`) : pas de DOM, testables sous Node.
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
- Pas de vue par fichier : une liste des fonctions d'un fichier ne dit rien de plus que ses commentaires.
  Un dossier de code = une vue `graph` avec un bloc par fichier.
- Format complet : `C:/Users/basja/Documents/code/doc ia/docs/format-docia.md`.

### Avant de rendre

- `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" check` doit afficher « Carte .docia correcte ».
