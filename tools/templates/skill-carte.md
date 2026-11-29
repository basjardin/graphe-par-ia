---
name: docia-carte
description: Construit ou complète la carte .docia du projet (vues, blocs, liens) pour le lecteur de code. À utiliser quand l'utilisateur demande de créer, compléter ou refaire la carte du projet.
---

# Construire la carte .docia du projet

Un humain lit cette carte à la place du code, dans le lecteur (`{{docia}} open`).
Elle doit lui faire comprendre le projet sans ouvrir les fichiers. Écris en français simple, sans jargon.
Format complet : `{{format}}`. Lis-le d'abord.

## Étapes

1. `{{docia}} map` : ce qui existe déjà. Garde ce qui est juste, ne recrée pas tout.
2. Explore le projet : point d'entrée, fichiers principaux, qui appelle qui.
3. Vue d'ensemble `.docia/levels/root.json` :
   - `"layout": "graph"`, 5 à 12 blocs. Un bloc = un fichier, un dossier ou un acteur externe (`"state": "ext"`).
   - `zones` : regroupe par moment ou par rôle (ex. « Au démarrage », « Pendant l'utilisation », « Préparé à l'avance »).
   - `links` : qui appelle / lit / produit quoi. `text` = un verbe (« lance », « lit »). `how` = une phrase sur comment ils communiquent.
   - `t` (titre) : 16 caractères max, un nom parlant (« Intercepteur », pas « SaplingBlockMixin.java »). Le nom du fichier s'affiche déjà dessous.
   - `role` de chaque bloc : une phrase qui dit à quoi il sert, pas comment.
4. **Pas de vue par fichier.** Une liste des fonctions d'un fichier ne dit rien de plus que ses commentaires : ne la crée pas.
   - Un dossier de code : une vue `graph` avec un bloc par fichier, et c'est tout.
   - Parties d'un fichier : commentaire `// [[id]]` (ou `# [[id]]`) au-dessus dans le code, et `"sections": ["id"]` sur le bloc qui porte le fichier. Commentaire seulement, ne change pas le code.
5. Tout est décrit, sans exception (« docia check » le vérifie) :
   - chaque fichier de code a son propre bloc (`path` ou `files`) avec un `role` ;
   - chaque dossier qui contient des fichiers a un bloc qui le décrit (`path`, ou `files` d'un bloc qui regroupe plusieurs dossiers proches) ;
     par exemple une vue `graph` pour un dossier de fichiers générés, avec un bloc par sous-dossier ;
   - chaque fichier à la racine est décrit, ou mis dans `ignore`.
   Chaque fichier doit aussi avoir sa place : `path` ou `files` d'un bloc, ou un dossier parent sur la carte. Les fichiers sans intérêt (build, cache) vont dans `ignore` de `.docia/docia.json`. Groupes de la liste de gauche : `groups` de `docia.json`.
6. Ne mets pas de `state` (sauf `ext`) : c'est le hook et l'humain qui gèrent la relecture.
7. `{{docia}} check` : corrige chaque erreur et chaque ligne « à compléter », puis relance.
   Continue jusqu'à « Carte .docia correcte et complète ». Ne t'arrête pas avant : une carte incomplète n'aide pas l'humain.
8. Résume à l'humain en 3 lignes : les vues créées et ce qu'il doit regarder en premier.
