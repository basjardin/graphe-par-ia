// Éléments de la page utilisés par l'app (voir index.html).
// [[contenu]]
const $ = id => document.getElementById(id);

export const stage = $('stage');
export const world = $('world');
export const zonesG = $('zones');
export const edgesG = $('edges');
export const nodesG = $('nodes');
export const labelsG = $('labels'); // textes et pastilles des flèches, au-dessus des blocs
export const panel = $('panel');
export const codeEl = $('code');
export const crumbs = $('crumbs');
export const count = $('count');
export const zpct = $('zpct');
export const treeEl = $('tree');
export const keyEl = $('key');
export const errorsEl = $('errors');
export const buildingEl = $('building');
