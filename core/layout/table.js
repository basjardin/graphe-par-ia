// Mise en page « table » : un fichier de déclarations, une ligne par élément déclaré.
import { FLOW_H } from './sides.js';

export const ROW_H = 28, THEAD_H = 30;

const CLASS_INFO = {
  Block: 'Bloc plein.', PillarBlock: 'Bloc qui se tourne selon la face posée, comme une bûche.',
  FenceBlock: 'Barrière : se connecte à ses voisines.', LeavesBlock: "Feuilles : disparaissent s'il n'y a plus de bûche proche.",
  StairsBlock: 'Escalier.', SlabBlock: 'Dalle : demi-bloc.', FenceGateBlock: 'Portillon.',
  DoorBlock: "Porte : deux blocs de haut, s'ouvre.", TrapdoorBlock: "Trappe : s'ouvre.",
  ButtonBlock: 'Bouton : envoie un signal redstone.', PressurePlateBlock: 'Plaque de pression : signal quand on marche dessus.',
};

// [[layoutTable]]
export function layoutTable(lvl) {
  const N = lvl.nodes, path = N[lvl.above[0]].path;
  // Colonnes : x cumulés, largeur totale = celle du tableau.
  let x = 0;
  lvl.cols.forEach(c => { c.x = x; x += c.w; });
  const W = (lvl.tableW = x);
  // Blocs au-dessus du tableau.
  const aw = (W - 20) / 2;
  lvl.above.forEach((id, i) => Object.assign(N[id], { x: i * (aw + 20), y: 0, w: aw, h: FLOW_H }));
  // Une ligne = un bloc cliquable, avec son texte d'explication généré.
  const ty = (lvl.tableY = FLOW_H + 60);
  lvl.rows.forEach((r, i) => {
    N['r_' + r.name] = {
      row: r, odd: i % 2 === 1, t: r.name, s: r.cls, path, sections: [], ident: r.name,
      x: 0, y: ty + THEAD_H + i * ROW_H, w: W, h: ROW_H,
      role: `Bloc de type ${r.cls}, réglages copiés de Blocks.${r.copy}. ` +
        (r.fire ? `Brûle (${r.fire}). ` : 'Ne brûle pas. ') +
        (r.axe ? `Hache : devient ${r.axe}. ` : '') + `Onglet : ${r.tab}.` + (r.note ? ' ' + r.note : ''),
      uses: [[r.cls, CLASS_INFO[r.cls] || ''], [`Settings.copy(Blocks.${r.copy})`, 'Reprend dureté, son et résistance du bloc de chêne.']],
    };
  });
  // Blocs sous le tableau, partagent la largeur.
  const by = ty + THEAD_H + lvl.rows.length * ROW_H + 60;
  const bw = (W - 10 * (lvl.below.length - 1)) / lvl.below.length;
  lvl.below.forEach((id, i) => Object.assign(N[id], { x: i * (bw + 10), y: by, w: bw, h: FLOW_H }));
  lvl.edges = [];
  lvl.heads = [
    { x: 0, y: -14, label: 'Fonctions du fichier' },
    { x: 0, y: ty - 14, label: `Les ${lvl.rows.length} blocs : chaque ligne = un appel à register()` },
    { x: 0, y: by - 14, label: 'initialize() : règles appliquées au lancement (elles remplissent Brûle, Hache, Onglet)' },
  ];
}
