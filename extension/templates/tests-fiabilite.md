# Créer des tests de fiabilité

Un humain relit tes tests à la place du code : un test vert est une preuve, un test rouge est une alerte.
La carte du projet est dans `.docia/levels/`. Format de `.docia/tests.json` : `{{format}}`, section « Tests ». Lis-la d'abord.

{{focus}}

## Étapes

1. Repère comment ce projet lance ses tests : `package.json` (`scripts.test`, vitest, jest), `pytest`, `phpunit`, `cargo test`, `go test`, `mvn`/`gradle`…
   Il y a déjà des tests : garde le même outil et le même style. Il n'y en a pas : prends l'outil livré avec le langage (`node:test`, `unittest`…), n'installe rien de lourd.
2. Pour chaque bloc important de la carte qui contient du code (un fichier, un dossier), écris 1 à 4 tests :
   - un cas normal ;
   - un cas limite (vide, très grand, valeur inattendue) ;
   - une erreur qui doit être refusée proprement.
3. Règles des tests :
   - Teste ce que le bloc fait (entrée -> sortie), pas comment il est codé.
   - Un test = une vérification, avec un nom clair en français simple.
   - Un commentaire d'une ligne en français au-dessus de chaque étape du test.
   - Ne modifie jamais le code du projet pour faire passer un test.
4. Déclare chaque test dans `.docia/tests.json` : `id`, `block` (`vue:bloc`), `kind` = `fiabilite`, `title` (ce qui est vérifié), `file`, `run`.
   - `run` lance **ce test seulement**, depuis la racine du projet. Code de sortie 0 = réussi.
   - Garde les tests déjà déclarés : ajoute les nouveaux à la suite.
5. Tu n'as pas de shell pour lancer les tests : l'extension les lance après toi et te renvoie les erreurs.
   Si un test échoue parce que le **code a un vrai défaut**, laisse-le échouer et écris `BUG : ` au début de son `title`.
6. Lance `{{check}}` jusqu'à « Carte .docia correcte et complète » (il vérifie aussi `tests.json`).

Tu travailles seul, sans poser de question.
