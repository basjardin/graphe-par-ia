---
name: docia-carte
description: Construit ou complète la carte .docia du projet (vues, blocs, liens) pour le lecteur de code. À utiliser quand l'utilisateur demande de créer, compléter ou refaire la carte du projet.
---

# Construire la carte .docia du projet

Un humain lit cette carte à la place du code, dans le lecteur (`node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" open`).
Elle doit lui faire comprendre le projet sans ouvrir les fichiers. Écris en français simple, sans jargon.
Format complet : `C:/Users/basja/Documents/code/doc ia/docs/format-docia.md`. Lis-le d'abord.

## Étapes

1. `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" map` : ce qui existe déjà. Garde ce qui est juste, ne recrée pas tout.
2. Explore le projet : point d'entrée, fichiers principaux, qui appelle qui.
3. Vue d'ensemble `.docia/levels/root.json` :
   - `"layout": "graph"`, 5 à 12 blocs. Un bloc = un fichier, un dossier ou un acteur externe (`"state": "ext"`).
   - `zones` : regroupe par moment ou par rôle (ex. « Au démarrage », « Pendant l'utilisation », « Préparé à l'avance »).
   - `links` : qui appelle / lit / produit quoi. `text` = un verbe (« lance », « lit »). `how` = une phrase sur comment ils communiquent.
   - `t` (titre) : 16 caractères max, un nom parlant (« Intercepteur », pas « SaplingBlockMixin.java »). Le nom du fichier s'affiche déjà dessous.
   - `role` de chaque bloc : une phrase qui dit à quoi il sert, pas comment.
4. Vues de détail : pour chaque fichier important (logique, décisions), un bloc avec `"child": "<id>"` et une vue `.docia/levels/<id>.json` :
   - déroulé avec des conditions : `drakon` ; liste de parties : `file` ; liste de déclarations : `table` ;
   - un ensemble de fichiers : une vue `graph` de plus.
   - Parties d'un fichier : commentaire `// [[id]]` (ou `# [[id]]`) au-dessus dans le code, et `"sections": ["id"]` sur le bloc. Commentaire seulement, ne change pas le code.
   - Dans une vue de détail, chaque bloc a `path` (son fichier) et `sections` : l'humain clique dessus pour voir ses lignes.
   - Chaque bloc a `t` (titre lisible) et, si utile, `s` (le code court : nom de fonction, condition).
   - `drakon` : `no` d'une condition = `exit`, un bloc posé à droite (hors `flow`), ou un bloc plus loin dans `flow`.
   - Un dossier de code : une vue `graph` avec un bloc par fichier, et des vues de détail pour les gros fichiers.
5. Tout est décrit, sans exception (« docia check » le vérifie) :
   - chaque fichier de code a son propre bloc (`path` ou `files`) avec un `role` ;
   - chaque fichier de code de 15 lignes ou plus a sa vue de détail (organigramme) ;
   - chaque dossier qui contient des fichiers a un bloc qui le décrit (`path`, ou `files` d'un bloc qui regroupe plusieurs dossiers proches) ;
     par exemple une vue `graph` pour un dossier de fichiers générés, avec un bloc par sous-dossier ;
   - chaque fichier à la racine est décrit, ou mis dans `ignore`.
   Chaque fichier doit aussi avoir sa place : `path` ou `files` d'un bloc, ou un dossier parent sur la carte. Les fichiers sans intérêt (build, cache) vont dans `ignore` de `.docia/docia.json`. Groupes de la liste de gauche : `groups` de `docia.json`.
6. Ne mets pas de `state` (sauf `ext`) : c'est le hook et l'humain qui gèrent la relecture.
7. `node "C:/Users/basja/Documents/code/doc ia/tools/docia.mjs" check` : corrige chaque erreur et chaque ligne « à compléter », puis relance.
   Continue jusqu'à « Carte .docia correcte et complète ». Ne t'arrête pas avant : une carte incomplète n'aide pas l'humain.
8. Résume à l'humain en 3 lignes : les vues créées et ce qu'il doit regarder en premier.
