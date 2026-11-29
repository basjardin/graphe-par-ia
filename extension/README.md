# Doc IA

Une IA dessine le fonctionnement d'un projet ; tout le monde le comprend sans lire le code.

- **Doc IA : Créer le schéma (IA)** : Claude Code lit le projet et écrit la carte `.docia/`. Le schéma se remplit en direct.
- **Doc IA : Ouvrir le schéma** : blocs, flèches, zones. Clic = détail ; double-clic = ouvrir le code ou la vue du dossier.
- Fichier modifié hors de l'éditeur (agent, outil) : ses blocs passent **à relire** (pastille dans l'explorateur, liste « À relire »).
- Clic droit sur un bloc : **Demander à l'agent…** ouvre Claude Code avec le contexte du bloc.

Besoin : [Claude Code](https://claude.com/claude-code) installé (ou son chemin dans la variable `CLAUDE_BIN`).

## Développer

- `npm run check` : types, lint, tests, compilation, capture du schéma (Chrome), scénario dans VS Code, taille des fichiers.
- `npm run watch` puis F5 : VS Code de test avec l'extension.
- `node scripts/shot.mjs [projet]` : captures du schéma dans `shots/`.
- `npm run package` : fichier `.vsix` à installer.
