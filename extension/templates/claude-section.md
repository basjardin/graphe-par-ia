## Carte du projet (.docia)

Un humain suit ce projet dans VS Code (extension Doc IA) : il lit la carte `.docia/` et vérifie ce que tu changes,
sans lire chaque ligne. Aide-le. Format de la carte : `{{format}}`.

### Dans le code que tu écris ou modifies

- Un commentaire au-dessus de chaque étape : une seule ligne, en français simple, qui dit ce que fait l'étape
  (« Vérifie que l'utilisateur est connecté », pas « appelle checkAuth »). Pas de commentaire sur chaque ligne.
- Garde les commentaires justes : étape modifiée, commentaire mis à jour.
- L'extension surligne tes modifications ; l'humain les vérifie puis les accepte. Fais des changements nets et groupés.

### Dans la carte

- Fichier modifié : l'extension le marque « à relire » toute seule. N'écris jamais `state` (sauf `ext`).
- Nouveau fichier : rattache-le à un bloc (`path` ou `files`) ou crée un bloc.
- Sens d'un bloc changé : mets à jour son `role` (une phrase simple, en français).
- Nouvelle partie importante d'un fichier : commentaire `// [[id]]` au-dessus, et un bloc avec `"sections": ["id"]`.
- Tests : `.docia/tests.json` liste les tests liés aux blocs (format : section « Tests » de `{{format}}`). Code d'un bloc modifié : mets ses tests à jour, ou écris-en de nouveaux.
- Avant de rendre : `{{check}}` doit afficher « Carte .docia correcte et complète ».
