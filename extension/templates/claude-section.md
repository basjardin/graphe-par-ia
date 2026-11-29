## Carte du projet (.docia)

Un humain suit ce projet dans VS Code (extension Doc IA) : il lit la carte `.docia/` à la place du code.
Garde-la juste. Format : `{{format}}`.

- Fichier modifié : l'extension le marque « à relire » toute seule. N'écris jamais `state` (sauf `ext`).
- Nouveau fichier : rattache-le à un bloc (`path` ou `files`) ou crée un bloc.
- Sens d'un bloc changé : mets à jour son `role` (une phrase simple, en français).
- Nouvelle partie importante d'un fichier : commentaire `// [[id]]` au-dessus, et un bloc avec `"sections": ["id"]`.
- Avant de rendre : `{{check}}` doit afficher « Carte .docia correcte et complète ».
