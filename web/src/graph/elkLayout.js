// Mise en page des vues d'ensemble (« graph ») avec ELK : blocs en colonnes, zones en groupes,
// flèches à angles droits qui contournent les blocs, textes de flèches placés sans chevauchement.
import ELK from 'elkjs/lib/elk.bundled.js';

const elk = new ELK();
export const BLOCK_W = 168, BLOCK_H = 58;
const CHAR_W = 6.6;

const OPTIONS = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.layered.spacing.nodeNodeBetweenLayers': '70',
  'elk.spacing.nodeNode': '28',
  'elk.spacing.edgeNode': '18',
  'elk.spacing.edgeEdge': '12',
  'elk.spacing.edgeLabel': '4',
  'elk.edgeLabels.inline': 'false',
  'elk.layered.edgeLabels.sideSelection': 'SMART_UP',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.padding': '[top=40,left=20,bottom=20,right=20]',
  // Coordonnées absolues partout : plus simple à dessiner.
  'elk.json.shapeCoords': 'ROOT',
  'elk.json.edgeCoords': 'ROOT',
};

// [[toElk]]
// Vue .docia -> graphe ELK : zones = nœuds parents, blocs = nœuds, liens = arêtes avec leur texte.
function toElk(lvl) {
  const zonesIn = lvl.zoneDefs || lvl.zones || [];
  const inZone = new Map();
  zonesIn.forEach((z, i) => (z.nodes || []).forEach(id => inZone.set(id, 'zone' + i)));
  const block = id => ({ id, width: BLOCK_W, height: BLOCK_H });
  const children = zonesIn.map((z, i) => ({
    id: 'zone' + i, labels: [{ text: z.label }],
    layoutOptions: { 'elk.padding': '[top=42,left=18,bottom=18,right=18]' },
    children: Object.keys(lvl.nodes).filter(id => inZone.get(id) === 'zone' + i).map(block),
  }));
  for (const id of Object.keys(lvl.nodes)) if (!inZone.has(id)) children.push(block(id));
  const edges = (lvl.links || []).filter(l => lvl.nodes[l.from] && lvl.nodes[l.to]).map((l, i) => ({
    id: 'e' + i, sources: [l.from], targets: [l.to],
    labels: l.text || l.how ? [{ text: l.text || '', width: (l.text ? l.text.length * CHAR_W + 10 : 0) + (l.how ? 22 : 0), height: 18 }] : [],
  }));
  return { id: 'root', layoutOptions: OPTIONS, children, edges };
}

// [[layoutGraphElk]]
// Renvoie { blocks, zones, edges } avec positions absolues (promesse : ELK travaille en arrière-plan).
export async function layoutGraphElk(lvl) {
  const res = await elk.layout(toElk(lvl));
  const blocks = [], zones = [];
  // Parcours : les zones sont des parents, leurs enfants sont les blocs.
  for (const c of res.children || []) {
    if (c.children && c.id.startsWith('zone')) {
      zones.push({ id: c.id, label: c.labels?.[0]?.text || '', x: c.x, y: c.y, w: c.width, h: c.height });
      for (const b of c.children) blocks.push({ id: b.id, x: b.x, y: b.y, w: b.width, h: b.height });
    } else blocks.push({ id: c.id, x: c.x, y: c.y, w: c.width, h: c.height });
  }
  const links = (lvl.links || []).filter(l => lvl.nodes[l.from] && lvl.nodes[l.to]);
  const edges = (res.edges || []).map((e, i) => {
    const s = e.sections?.[0];
    const points = s ? [s.startPoint, ...(s.bendPoints || []), s.endPoint] : [];
    const label = e.labels?.[0];
    return { id: e.id, index: i, from: links[i].from, to: links[i].to, text: links[i].text || '', how: links[i].how || '',
      points, label: label ? { x: label.x, y: label.y, w: label.width, h: label.height } : null };
  });
  return { blocks, zones, edges };
}
