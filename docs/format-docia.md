# Format `.docia`

Dossier `.docia/` à la racine du projet documenté. Vérifié par `app/js/validate.js` (format) et `tools/validate.mjs` (format + disque).

```
.docia/
  docia.json        réglages du projet
  levels/<id>.json  une vue par fichier ; <id> = nom du fichier sans .json
  review.json       états de relecture (écrit par l'app et l'outil docia, pas à la main)
```

Toujours ignorés dans la liste des fichiers : `.git`, `.docia`, `.claude`, `node_modules`, `__pycache__`.

## docia.json

| Champ | Type | Rôle |
|---|---|---|
| `name` | texte | Nom affiché dans l'onglet. |
| `root` | id de vue | Vue de départ (défaut `root`). |
| `ignore` | liste de chemins | Fichiers/dossiers exclus de la liste (`build/`). |
| `groups` | liste de `[nom, préfixe]` | Groupes de la liste de gauche ; premier préfixe qui correspond gagne. |

## Une vue (`levels/<id>.json`)

| Champ | Type | Rôle |
|---|---|---|
| `title` | texte | Titre dans le fil d'Ariane. **Requis.** |
| `nodes` | objet `id -> bloc` | Les blocs. **Requis, au moins un.** |
| `layout` | `graph`, `file`, `drakon`, `table` ou absent | `graph` conseillé pour les vues d'ensemble. Absent : positions écrites à la main (`x`, `y`). |
| `links` | liste de liens | Vue `graph` : `{ from, to, text?, how? }`. |
| `edges` | liste de flèches | Vue sans `layout` seulement. |
| `zones` | liste | Vue `graph` : `{ label, nodes: [ids] }`, bandes de haut en bas. Sans `layout` : `{ x, y, w, h, label }`. |

### Bloc

| Champ | Type | Rôle |
|---|---|---|
| `t` | texte | Titre. **Requis.** |
| `role` | texte | Une phrase : à quoi sert le bloc. **Requis.** |
| `s` | texte | Sous-titre (code, nom technique). |
| `x`, `y` | nombre | Position, requise sans `layout`. |
| `col` | entier ≥ 0 | Vue `graph` : force la colonne (ex. bloc externe à droite). Ne pousse pas les autres blocs. |
| `path` | chemin | Fichier ou dossier (`/` final) du bloc. |
| `files` | liste de chemins | Autres fichiers rattachés à ce bloc. |
| `sections` | liste d'ids | Parties du fichier, marquées `// [[id]]` dans le code. `imports` existe toujours. |
| `child` | id de vue | Double-clic : ouvre cette vue. |
| `state` | `ok`, `warn`, `bad`, `ext` | Relu / modifié à relire / problème / externe. Défaut `ok`. |
| `shape` | `cond`, `start`, `end` | Forme (vue `drakon`). |
| `no` | id de bloc | Condition : où va la réponse « non ». |
| `side` + `usedBy` | booléen + ids | Bloc « utilisé plusieurs fois », relié à ses utilisateurs. |
| `uses` | liste `[nom, explication]` | Outils utilisés. |
| `names` | liste de textes | Noms dans le code. |
| `review` | `{ verdict: ok\|watch, good: [], watch: [] }` | Avis de relecture. |
| `sends`, `gets` | texte | Bloc externe : ce qu'il envoie / attend. |

Un fichier du projet est rattaché au bloc dont `path`/`files` est exactement son chemin (la vue la plus profonde gagne), sinon au bloc du dossier parent le plus proche. Les blocs `sections`, `side` ou `ext` ne prennent pas de fichiers.

### Flèche (vue sans `layout`)

`{ x1, y1, x2, y2 }` requis. Option : `text`, `lx`, `ly` (position du texte), `left`, `from` + `to` (ids de blocs), `how` (explication, demande `from` et `to`).

### Mises en page

- `graph` : tout est calculé. Chaque lien place sa cible une colonne plus à droite (même colonne permise entre deux zones). Les lignes s'alignent sur les voisins. Zone qu'aucun lien ne touche : grille de 4 par ligne. Pas d'`edges`, pas de `x`/`y`.
- `file` : `flowW`, `sideW`, `flow` (ids, de haut en bas).
- `drakon` : `flowW`, `sideW`, `head` (ids d'en-tête), `flow`, `exit` (bloc de sortie). Chaque `cond` du `flow` a un `no`.
- `table` : `above` (ids, le premier a `path`), `below` (ids), `cols` (`{ k, label, w, mono? }`), `rows` (`{ name, ... }`, une ligne par élément).

## review.json

```json
{ "nodes": { "mix:c3": { "state": "warn", "at": "2026-11-29T14:23:16+01:00", "why": "modifié par l'IA (Edit)",
                        "files": ["src/Arbre.java"] } } }
```

- Clé `vue:bloc` ; `state` : `ok` (relu), `warn` (à relire), `bad` (problème). Prime sur le `state` écrit dans la vue.
- `warn` : écrit par le hook (`docia hook`) ou `docia touched`. `bad` : `docia flag`. `ok` : bouton « Marquer relu ».
- Un groupe (bloc avec `child`) prend le pire état entre le sien et ceux de ses blocs.
- `files` : fichiers modifiés qui ont valu cet état. Utile quand le bloc en couvre plusieurs (dossier, groupe) : l'app dit alors lesquels relire, au lieu de colorer tout le dossier.

## Erreurs

L'app affiche les erreurs dans un bandeau rouge sans planter. Une boucle de vues (`child` qui revient en arrière) est coupée et signalée.

## Carte complète (« docia check » : lignes « à compléter »)

Règles de couverture, dans `app/js/advice.js` (aussi affichées en bas de la liste de fichiers de l'app) :

- chaque fichier de code a son propre bloc (`path` ou `files`) avec un `role` non vide ;
- chaque fichier de code de 15 lignes ou plus a sa vue de détail (`child` du bloc, ou bloc dans une vue de détail) ;
- chaque dossier qui contient des fichiers est le `path` ou dans les `files` d'un bloc (ou tous ses fichiers sont décrits) ;
- chaque fichier à la racine est décrit, ou dans `ignore` ;
- dans une vue de détail, chaque bloc a `path` et `sections`.

`docia carte` relance Claude (3 tours max) tant que ces règles ne sont pas toutes respectées.
