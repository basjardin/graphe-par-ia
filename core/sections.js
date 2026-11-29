// Lecture du code source : sections [[id]], lignes d'un bloc, coloration.
import { state } from './state.js';
import { hasChild } from './model.js';
import { esc } from './util.js';

// [[fixMojibake]]
// Répare un texte UTF-8 lu comme Latin-1 (« Ã© » -> « é »).
export function fixMojibake(t) {
  return t.replace(/[Â-ô][\u0080-¿]+/g, m => {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(m, c => c.charCodeAt(0)));
    } catch (e) { return m; }
  });
}

// Sections du fichier : chaque commentaire [[id]] ouvre une section jusqu'à la suivante.
// [[parseSections]]
export function parseSections(lines) {
  const marks = [];
  lines.forEach((l, i) => {
    const m = l.match(/\[\[(\w+)\]\]/);
    if (!m) return;
    const start = i > 0 && /^\s*\/\/\s*={5,}/.test(lines[i - 1]) ? i - 1 : i;
    marks.push({ id: m[1], start });
  });
  const ranges = {};
  // Section implicite « imports » : de la première à la dernière ligne import.
  const imp = lines.map((l, i) => (/^import\s/.test(l) ? i : -1)).filter(i => i >= 0);
  if (imp.length) ranges.imports = [[imp[0], imp[imp.length - 1]]];
  // Fin de section : avant la marque suivante, sans lignes vides ni accolades fermantes du parent.
  marks.forEach((m, idx) => {
    let end = (idx + 1 < marks.length ? marks[idx + 1].start : lines.length) - 1;
    const indent = lines[m.start].length - lines[m.start].trimStart().length;
    const closesOuter = l => /^\s*}\s*$/.test(l) && l.length - l.trimStart().length < indent;
    while (end > m.start && (lines[end].trim() === '' || closesOuter(lines[end]))) end--;
    (ranges[m.id] = ranges[m.id] || []).push([m.start, end]);
  });
  return ranges;
}

// [[nodeRanges]]
// Lignes d'un bloc : ses sections + chaque ligne qui cite son identifiant.
export function nodeRanges(n, sections, lines) {
  const out = [];
  for (const id of n.sections || []) for (const r of sections[id] || []) out.push(r);
  if (n.ident && lines) {
    const re = new RegExp('\\b' + n.ident + '\\b');
    lines.forEach((l, i) => { if (re.test(l)) out.push([i, i]); });
  }
  return out;
}

// [[changedRanges]]
// Lignes à relire dans un fichier : celles des blocs « warn » ou « bad » de ce fichier.
export function changedRanges(path, sections, lines) {
  const out = [];
  for (const lvl of Object.values(state.LEVELS)) {
    for (const n of Object.values(lvl.nodes)) {
      if (n.state === 'ext' || hasChild(n) || n.path !== path || !n.sections) continue;
      if (n.state === 'warn' || n.state === 'bad') out.push(...nodeRanges(n, sections, lines));
    }
  }
  return out;
}

const TOKEN = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(@\w+)|\b(package|import|public|private|protected|static|final|class|interface|extends|implements|void|new|return|if|else|null|true|false|this|super|int|boolean|String|throws|try|catch)\b|(\b\d+\b)/g;

// [[highlight]]
// Coloration simple d'une ligne Java : commentaire, texte, annotation, mot-clé, nombre.
export function highlight(line) {
  let out = '', last = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    out += esc(line.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'a' : m[4] ? 'k' : 'n';
    let text = esc(m[0]);
    if (m[1]) text = text.replace(/\[\[(\w+)\]\]/g, '<span class="tag">$1</span>');
    out += `<span class="${cls}">${text}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}

export function inRanges(i, ranges) { return ranges.some(([a, b]) => i >= a && i <= b); }
