// Constantes partagées : tailles, libellés et icônes.

// [[contenu]]
export const NODE_W = 130;
export const NODE_H = 50;
export const GRID = 24;

export const LABELS = { ok: 'Relu', warn: 'Modifié, à relire', bad: 'Problème', ext: 'Externe' };
export const VERDICTS = { ok: 'Correct', watch: 'À surveiller' };
export const RANK = { ok: 0, warn: 1, bad: 2 };

export const ICONS = {
  file: '<path d="M1 .5h5.5L9.5 3.5v6H1z"/><path d="M6.5 .5v3h3"/>',
  folder: '<path d="M.5 2h3.5l1 1.2h5v5.8H.5z"/>',
  part: '<path d="M.5 1.5h9M.5 8.5h9" opacity=".45"/><path d="M.5 5h9" stroke-width="2.6"/>',
};
export const KIND_LABELS = { file: 'Fichier entier', folder: 'Dossier', part: "Partie d'un fichier", ext: 'Externe' };

// Groupe de la liste de gauche pour les fichiers rattachés à aucun bloc.
export const UNMAPPED = 'Pas encore sur la carte';
