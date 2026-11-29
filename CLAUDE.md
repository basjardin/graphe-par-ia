# doc ia : lecteur de code pour suivre ce que l'IA code

App web locale : affiche la carte d'un projet (`.docia/`), les blocs à relire, le code de chaque bloc.
Projet exemple : `wildgenes/` (mod Minecraft). `maquette/` = ancienne maquette, référence seulement, ne pas modifier.

## Lancer

- App : `python app/server.py wildgenes 5174` puis http://localhost:5174
- Vérif complète : `node tools/check.mjs` (taille des fichiers, tests, format, rendu Chrome)
- Tests seuls : `npm test` ; format seul : `node tools/validate.mjs wildgenes`
- Captures des vues : `node tools/shots.mjs wildgenes shots`

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `app/server.py` | Entrée du serveur ; `--dump` affiche le projet en JSON. |
| `app/backend/project.py` | Lecture du projet : réglages, vues, liste des fichiers. |
| `app/backend/web.py` | HTTP : fichiers de l'app, `/api/project`, `/code/`, `/list/`. |
| `app/js/main.js` | Démarrage : charge le projet, valide, met en page. |
| `app/js/state.js` | État partagé (vues, fichiers, sélection, caméra). |
| `app/js/model.js` | Règles des blocs : type, état, relecture. |
| `app/js/files.js` | Rattachement des fichiers aux blocs. |
| `app/js/sections.js` | Sections `[[id]]` du code, coloration. |
| `app/js/validate.js` | Validateur du format `.docia` (pur). |
| `app/js/layout/*.js` | Une mise en page par fichier (`graph` auto, `file`, `drakon`, `table`). |
| `app/js/render/*.js` | Dessin : schéma, liste, panneau, lecteur de code, fil d'Ariane. |
| `app/js/camera.js` | Zoom et déplacement. |
| `app/js/actions.js` | Navigation : afficher, sélectionner, ouvrir. |
| `app/js/events.js` | Clics et touches. |
| `app/css/*.css` | Styles (ordre de chargement important : base, code, diagram). |
| `tools/` | Outils Node : vérif, rendu Chrome, captures. |
| `tests/` | Tests `node --test` des modules purs. |
| `docs/format-docia.md` | Format des fichiers `.docia`. |

## Règles

- Lancer `node tools/check.mjs` avant de rendre un travail. Tout doit être vert.
- Aucun fichier de code de plus de 250 lignes : découper sinon.
- Modules purs (`state`, `model`, `files`, `sections`, `validate`, `layout/*`) : pas de DOM, testables sous Node.
- Une tâche = ses fichiers. Deux tâches en parallèle ne touchent jamais le même fichier.
- Nouveau champ du format `.docia` : l'ajouter dans `validate.js`, `docs/format-docia.md` et un test.
- Commentaires : une ligne, en français, sur les étapes importantes (pas sur chaque ligne).
- Textes de l'interface en français simple.
