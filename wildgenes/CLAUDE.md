# Wildgenes

Mod Minecraft (Fabric) : le chêne du désert. Documenté par `.docia/` (carte lue par le lecteur de code).
L'outil docia est dans le dossier parent : `../tools/docia.mjs`.

## Carte du projet (.docia)

Un humain suit ton travail dans le lecteur de code (`python ../app/server.py . 5174`).
Il voit une carte : des blocs, chacun relié à un fichier ou à une partie de fichier. Garde-la juste.

### Avant de coder

- `node ../tools/docia.mjs map` : la carte en texte (ids `vue:bloc`, fichiers, états).
- `node ../tools/docia.mjs todo` : ce que l'humain n'a pas encore relu.

### Pendant

- Fichier modifié : le hook marque tout seul « à relire » les blocs touchés. Ne pas écrire `state` à la main.
- Nouveau fichier : le rattacher à un bloc (`path` ou `files`), ou créer un bloc.
- Nouvelle partie importante d'un fichier : commentaire `// [[id]]` au-dessus, et un bloc avec `"sections": ["id"]`.
- Sens d'un bloc changé : mettre à jour son `role` (une phrase simple, en français).
- Problème vu mais pas corrigé : `node ../tools/docia.mjs flag vue:bloc "raison courte"`.
- Seul l'humain marque « relu ».

### Vues

- Vue d'ensemble : `"layout": "graph"`, des `links` et des `zones`. Aucune coordonnée.
- Détail d'un fichier : `file`, `drakon` ou `table`.
- Format complet : `../docs/format-docia.md`.

### Avant de rendre

- `node ../tools/docia.mjs check` doit afficher « Carte .docia correcte ».
