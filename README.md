# Doc IA

Une IA (Claude Code) dessine le fonctionnement de votre projet en schéma, dans VS Code. Vous relisez le schéma au lieu de chaque ligne de code.

- **Schéma** : un bloc par fichier ou dossier, des flèches qui disent qui fait quoi.
- **À relire** : ce que l'IA modifie est surligné dans le code ; vous le vérifiez puis vous l'acceptez.
- **Tests** : l'IA écrit des tests liés aux blocs ; vert / rouge directement sur le schéma.
- **Corriger le schéma** : un bouton pour demander à l'IA de le corriger ou de le refaire.

## Installer

1. Prérequis : [VS Code](https://code.visualstudio.com/) et [Claude Code](https://claude.com/claude-code) installé et connecté (`claude` doit marcher dans un terminal).
2. Dans la page **Releases** de ce dépôt, télécharger `docia.vsix`.
3. Dans VS Code : panneau Extensions → menu `⋯` → **Installer depuis un VSIX…** → choisir `docia.vsix`.
4. Ouvrir le dossier d'un projet : en bas à gauche, **Créer le schéma**.

## Développer

Tout est dans `extension/` (voir `CLAUDE.md` et `extension/README.md`).

```
cd extension
npm install
npm run check     # types, lint, tests, schéma dans Chrome, scénario dans un vrai VS Code
npm run essai     # ouvre un VS Code de test avec l'extension
npm run package   # construit docia.vsix
```

## Publier une version

```
git tag v0.1.0
git push origin v0.1.0
```

Une action GitHub construit `docia.vsix` et le met dans **Releases**.
