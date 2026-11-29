// État partagé de l'app : données du projet + ce qui est affiché ou sélectionné.

// [[contenu]]
export const state = {
  LEVELS: {},         // vues du projet (.docia/levels/*.json), par id
  FILES: [],          // fichiers du projet, rattachés à un bloc (voir files.js)
  RAW_FILES: [],      // tous les fichiers tels que listés par le serveur ({ p, n })
  CONFIG: {},         // contenu de .docia/docia.json
  PROJECT_DIR: '',    // chemin absolu du projet, avec / final
  LOAD_ERRORS: [],    // erreurs affichées dans le bandeau rouge
  PARENT: {},         // id de vue -> [vue parente, bloc qui l'ouvre]
  trail: ['root'],    // vues ouvertes, de la racine à la vue affichée
  selected: null,     // id du bloc sélectionné
  selectedEdge: null, // index de la flèche sélectionnée
  viewer: null,       // lecteur de code ouvert : { node, path, from }
  view: { x: 0, y: 0, k: 1 }, // caméra : décalage + zoom
};

export function currentId() { return state.trail[state.trail.length - 1]; }
export function current() { return state.LEVELS[currentId()]; }
