// Petits outils sans état : nom et type d'un chemin, échappement HTML.

// [[contenu]]
export function baseName(p) { return p.split('/').filter(Boolean).pop(); }
export function isDir(p) { return !/\.[A-Za-z0-9]+$/.test(p); }
export function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
