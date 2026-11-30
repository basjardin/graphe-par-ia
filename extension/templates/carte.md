# Construire la carte `.docia` de ce projet

Un humain lit cette carte à la place du code. Elle doit lui faire comprendre le projet sans ouvrir les fichiers.
Écris en français simple, sans jargon. Format : `{{format}}`. Lis-le d'abord.

## Étapes

1. Regarde ce qui existe déjà dans `.docia/`. Garde ce qui est juste.
2. Explore le projet : point d'entrée, fichiers principaux, qui appelle qui.
3. Vue d'ensemble `.docia/levels/root.json` : `"layout": "graph"`, 5 à 12 blocs. Toute vue : 15 blocs au plus.
   - Un bloc = un fichier, un dossier ou un acteur externe (`"state": "ext"`).
   - `zones` : regroupe par moment ou par rôle (« ① Au démarrage », « ② Pendant l'utilisation »…), dans l'ordre de lecture.
   - `links` : qui lance / lit / produit quoi. `text` = un verbe. `how` = une phrase sur comment ils communiquent.
   - `role` : à quoi sert le bloc, pas comment il est codé.
   - 6 flèches au plus par bloc : seulement les liens qui aident à comprendre. Un bloc qui parle à tout le monde
     (point d'entrée, chef d'orchestre) : garde ses 3 ou 4 liens principaux, regroupe le reste dans des sous-vues.
   - Les flèches vont surtout de haut en bas : range les zones dans l'ordre où les choses se passent.
4. Un dossier de code important : un bloc avec `child` vers une vue `graph` qui a un bloc par fichier. Pas de vue par fichier.
5. Partie importante d'un fichier : commentaire `// [[id]]` (ou `# [[id]]`) au-dessus dans le code, et `"sections": ["id"]` sur un bloc. Commentaire seulement : ne change rien d'autre au code.
6. Tout fichier doit être couvert : par un bloc (`path`/`files`), par un dossier parent sur la carte, ou mis dans `ignore` de `.docia/docia.json`.
7. Lance `{{check}}` : corrige chaque ligne, relance, jusqu'à « Carte .docia correcte et complète ».

Tu travailles seul, sans poser de question.
