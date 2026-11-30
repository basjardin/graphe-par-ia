# Format `.docia` (version 1)

Dossier `.docia/` à la racine du projet. Un humain le lit dans VS Code (extension Doc IA) à la place du code.

```
.docia/
  docia.json        réglages
  levels/<id>.json  une vue par fichier ; <id> = nom du fichier sans .json ; la vue de départ est root.json
  review.json       relecture (écrit par l'extension, jamais à la main)
  tests.json        tests liés aux blocs (écrit par l'IA)
  results.json      résultats des tests (écrit par l'extension, jamais à la main)
```

## docia.json

| Champ | Rôle |
|---|---|
| `name` | Nom du projet. |
| `root` | Vue de départ (défaut `root`). |
| `ignore` | Chemins exclus (`build/`, `CLAUDE.md`). |

## Une vue (`levels/<id>.json`)

| Champ | Rôle |
|---|---|
| `title` | Titre (fil d'Ariane). **Requis.** |
| `layout` | Toujours `"graph"` (tout est placé automatiquement, aucune coordonnée). |
| `nodes` | Objet `id -> bloc`. **Au moins un.** |
| `links` | `[{ "from": id, "to": id, "text": "verbe court", "how": "comment ils communiquent, une phrase" }]` |
| `zones` | `[{ "label": "① Au démarrage", "nodes": [ids] }]` : bandes affichées de haut en bas dans cet ordre. Un bloc dans une seule zone. |

## Bloc

| Champ | Rôle |
|---|---|
| `t` | Titre parlant, 16 caractères max (« Intercepteur », pas « SaplingBlockMixin.java »). **Requis.** |
| `role` | Une phrase simple : à quoi sert le bloc. **Requis.** |
| `s` | Sous-titre (nom technique). Défaut : nom du fichier. |
| `path` | Fichier ou dossier (`/` final) du bloc. |
| `files` | Autres fichiers ou dossiers rattachés. |
| `sections` | Parties du fichier `path`, repérées par un commentaire `// [[id]]` dans le code. |
| `child` | Id d'une vue : le bloc s'ouvre sur cette vue (détail d'un dossier). |
| `state` | Seulement `"ext"` : acteur externe (bibliothèque, service, jeu). Ne jamais écrire d'autre état. |
| `sends`, `gets` | Bloc externe : ce qu'il envoie / attend. |
| `uses` | `[["Outil", "à quoi il sert ici"]]`. |
| `review` | Avis : `{ "verdict": "ok" ou "watch", "good": [...], "watch": [...] }`. |

Un fichier appartient au bloc dont `path`/`files` est son chemin exact, sinon au bloc de son dossier parent le plus proche (la vue la plus profonde gagne).

## Tests (`tests.json`)

```json
{ "tests": [ { "id": "http-en-tetes", "block": "root:http", "kind": "fiabilite",
  "title": "Lit les en-têtes d'une requête", "file": "tests/system/HTTP/RequestTest.php",
  "run": "vendor/bin/phpunit tests/system/HTTP/RequestTest.php" } ] }
```

| Champ | Rôle |
|---|---|
| `id` | Nom unique du test (lettres, chiffres, tirets). |
| `block` | Bloc testé : `vue:bloc` (comme dans `review.json`). Le bloc doit exister. |
| `kind` | `fiabilite`, `securite`, `accessibilite` ou `performance`. |
| `title` | Ce que le test vérifie, en français simple. |
| `file` | Fichier de test dans le projet (facultatif). |
| `run` | Commande qui lance le test depuis la racine du projet. Code de sortie 0 = réussi. |
