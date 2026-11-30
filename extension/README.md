# Doc IA

Une IA dessine le fonctionnement d'un projet ; tout le monde le comprend sans lire le code.

- **Créer le schéma** : Claude Code lit le projet et écrit la carte `.docia/`. Le schéma se remplit en direct.
- Squelette (option `skeleton`, désactivée : sur CodeIgniter il a coûté 0,42 $ contre 0,30 $ sans) : un script lit tous les fichiers (imports, déclarations, liens entre dossiers) et écrit `.docia/squelette.md`. `node scripts/squelette.mjs <projet>` le mesure ; `DOCIA_AVEC_SQUELETTE=1 node scripts/carte.mjs <projet>` compare.
- **Créer des tests** : l'IA écrit des tests de fiabilité liés aux blocs et les déclare dans `.docia/tests.json`. L'extension les lance elle-même (après confirmation des commandes) et note vert / rouge dans `.docia/results.json` ; le schéma affiche ✓ ✗ ○ sur chaque bloc. Un défaut trouvé dans le code reste rouge, son titre commence par « BUG : ».
- **Essayer l'extension** : `npm run essai` ouvre un VS Code de test avec l'extension sur une copie de wildgenes ; `npm run essai -- <dossier>` l'ouvre sur votre projet.
- **Corriger le schéma** : on dit ce qui ne va pas (l'IA ne change que ça) ; réponse vide = tout refaire.
- Boutons sans palette : barre d'état (en bas à gauche), liste « À relire » de l'explorateur, barre du haut du schéma.
- **Doc IA : Ouvrir le schéma** : blocs, flèches, zones. Clic = détail ; double-clic = ouvrir le code ou la vue du dossier.
- Fichier modifié hors de l'éditeur (agent, outil) : ses blocs passent **à relire** (pastille dans l'explorateur, liste « À relire »).
- Dans l'éditeur, les lignes changées par l'IA sont surlignées : **Accepter** par morceau, **Tout accepter**, **Avant / après**.
  Référence : la dernière version acceptée, sinon le dernier commit git.
- Clic droit sur un bloc : **Demander à l'agent…** ouvre Claude Code avec le contexte du bloc.

Besoin : [Claude Code](https://claude.com/claude-code) installé (ou son chemin dans la variable `CLAUDE_BIN`).

## Développer

- `npm run check` : types, lint, tests, compilation, capture du schéma (Chrome), scénario dans VS Code, taille des fichiers.
- `npm run watch` puis F5 : VS Code de test avec l'extension.
- `node scripts/shot.mjs [projet]` : captures du schéma dans `shots/`.
- `npm run package` : fichier `.vsix` à installer.
