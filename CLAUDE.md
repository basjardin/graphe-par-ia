# doc ia : extension VS Code qui dessine le fonctionnement d'un projet

Une IA (Claude Code) écrit la carte `.docia/` d'un projet ; l'extension l'affiche en schéma dans VS Code,
marque « à relire » ce que l'agent change, et lance l'agent sur un bloc.
Tout le code est dans `extension/` (TypeScript strict).
`exemples/wildgenes/` = copie figée d'un mod Minecraft, sert aux tests. `docs/maquette/` = archive, ne pas modifier.

## Développer (dans `extension/`)

- `npm run check` : types, lint, tests, compilation, capture du schéma (Chrome), scénario dans un vrai VS Code, taille des fichiers. Tout doit être vert avant de rendre.
- `npm test` : tests seuls (vitest).
- `node scripts/shot.mjs [projet]` : captures du schéma dans `shots/<projet>/` + contrôles (chevauchements bloquants, flèches tordues en avertissement).
- `node scripts/carte.mjs <projet>` : construit la carte d'un projet avec le vrai Claude Code (sans VS Code).
- `npm run watch` puis F5 : VS Code de test avec l'extension.
- `npm run package` : `docia.vsix`.

## Carte des fichiers

| Dossier | Rôle |
|---|---|
| `src/extension.ts` | Branche tout : projet, surveillance, panneau, liste « À relire », commandes. |
| `src/core/` | Règles pures (sans VS Code) : format zod, validation, états, fichier ↔ bloc, messages, différences ligne à ligne (`diff.ts`), squelette du projet fait par script (`outline*.ts`, `links.ts`, `skeleton.ts`). |
| `src/project/` | Lecture de `.docia/`, `ProjectStore`, surveillance des fichiers, vérif complète ; `baseline.ts` : version acceptée de chaque fichier ; `skeleton.ts` : écrit `.docia/squelette.md` (lu par l'IA à la place des fichiers). |
| `src/tests/` | « Créer des tests » : Claude écrit et déclare les tests, l'extension les lance (`project/runTests.ts`), 3 tours. |
| `src/carte/` | « Créer / Corriger le schéma » : lance `claude -p`, vérifie, relance (3 tours). |
| `src/agent/` | « Demander à l'agent » : consigne du bloc, Claude Code dans un terminal. |
| `src/cli/check.ts` | `node dist/check.js` : vérif de la carte pour l'IA. |
| `src/ui/` | Panneau webview, pastilles de l'explorateur, liste « À relire », boutons de la barre d'état (`statusBar.ts`), ouvrir le code ; `changes.ts` : lignes de l'IA surlignées, « Accepter », avant/après. |
| `webview/` | Schéma React + React Flow + ELK : `graph/layout.ts` (zones = partitions ELK), `labels.ts` (textes des flèches), `spread.ts` (écart entre zones). |
| `templates/` | Consignes données à Claude (format, carte, demande, section CLAUDE.md). |
| `scripts/` | Compilation, vérif, captures Chrome, tests dans VS Code (`integration/`). |

## Règles

- TypeScript strict, aucun `any`, aucun `!` (non-null).
- Aucun fichier de code de plus de 250 lignes : découper sinon.
- `src/core/` : pas de VS Code, pas de disque, testable seul.
- Nouveau champ du format : `src/core/format.ts`, `templates/format.md` et un test.
- Les tests qui écrivent travaillent sur une copie temporaire, jamais sur `exemples/wildgenes/`.
- Commentaires : une ligne, en français, sur les étapes importantes.
- Textes de l'interface en français simple.
- Ce dépôt a sa carte (`.docia/`) : nouveau fichier ou sens changé -> mettre la carte à jour ;
  `node extension/dist/check.js .` doit afficher « Carte .docia correcte et complète ».
