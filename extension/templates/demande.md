# Demande de l'humain

{{request}}

## Bloc concerné

- Vue : {{view}} · bloc : {{id}}
- Titre : {{title}}
- Rôle : {{role}}
- Fichiers : {{files}}

Le bloc est une partie de la carte `.docia/` du projet (format : `{{format}}`).

## Règles

- Fais ce qui est demandé, en restant dans ces fichiers si possible.
- Un commentaire d'une seule ligne, en français simple, au-dessus de chaque étape du code que tu écris ou modifies :
  il dit ce que fait l'étape. L'humain vérifie tes modifications (surlignées par l'extension) grâce à eux.
- Si le sens d'un bloc change, mets à jour son `role` ; nouveau fichier : rattache-le à un bloc.
- N'écris jamais `state` dans la carte (sauf `ext`) : l'extension gère la relecture.
- À la fin, lance `{{check}}` et corrige la carte si besoin. Puis résume en 3 lignes ce que tu as changé.
