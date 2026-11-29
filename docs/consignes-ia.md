# Consignes pour une IA qui code dans un projet documenté par `.docia/`

À copier dans le `CLAUDE.md` du projet. Remplacer `<docia>` par le chemin du dossier de l'outil (celui qui contient `tools/docia.mjs`).

## Pourquoi

Un humain suit ton travail dans le lecteur de code (`python <docia>/app/server.py <projet>`).
Il voit une carte du projet : des blocs, chacun relié à un fichier ou à une partie de fichier.
La carte se met à jour en direct. Garde-la juste : c'est ce qu'il lit à la place du code.

## Avant de coder

- `node <docia>/tools/docia.mjs map` : la carte en texte (ids `vue:bloc`, fichiers, états).
- `node <docia>/tools/docia.mjs todo` : ce que l'humain n'a pas encore relu.

## Pendant

- Fichier modifié : le hook marque tout seul « à relire » les blocs touchés. Ne pas écrire `state` à la main.
- Nouveau fichier : le rattacher à un bloc (`path` ou `files`), ou créer un bloc. Sinon il reste « pas encore sur la carte ».
- Nouvelle partie importante d'un fichier (fonction, étape) : commentaire `// [[id]]` au-dessus dans le code, et un bloc avec `"sections": ["id"]`.
- Sens d'un bloc changé : mettre à jour son `role` (une phrase simple, en français, sans jargon).
- Problème vu mais pas corrigé : `node <docia>/tools/docia.mjs flag vue:bloc "raison courte"`.
- Seul l'humain marque « relu ».

## Vues

- Vue d'ensemble : `"layout": "graph"`, des `links` (`from`, `to`, `text`, `how`) et des `zones` (`label`, `nodes`). Aucune coordonnée.
- Détail d'un fichier : `file` (liste), `drakon` (déroulé avec conditions oui/non) ou `table` (déclarations).
- Format complet : `<docia>/docs/format-docia.md`.

## Avant de rendre

- `node <docia>/tools/docia.mjs check` doit afficher « Carte .docia correcte ».

## Hook Claude Code (`.claude/settings.json` du projet)

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|MultiEdit|Write|NotebookEdit",
        "hooks": [{ "type": "command", "command": "node \"<docia>/tools/docia.mjs\" hook" }]
      }
    ]
  }
}
```
