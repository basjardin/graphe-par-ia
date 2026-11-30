// Retrouve, parmi les fichiers du projet, celui que vise un import (sans disque : liste de chemins seulement).
export interface FileIndex { suffix: Map<string, string[]> }

const TECH = /(^|\/)(tests?|spec|__tests__|docs?|examples?)\//i;
const dirOf = (p: string): string => p.slice(0, Math.max(0, p.lastIndexOf('/')));
const noExt = (p: string): string => p.replace(/\.[A-Za-z0-9]+$/, '').toLowerCase();

// Chaque fin de chemin (sans extension) mène aux fichiers qui la portent : « http/request » -> system/HTTP/Request.php.
export function indexFiles(files: string[]): FileIndex {
  const suffix = new Map<string, string[]>();
  for (const f of files) {
    const parts = noExt(f).split('/');
    for (let k = 0; k < parts.length; k++) {
      const key = parts.slice(k).join('/');
      suffix.set(key, [...(suffix.get(key) ?? []), f]);
    }
  }
  return { suffix };
}

// « a/b/../c » -> « a/c » ; null si on sort du projet.
function normalize(path: string): string | null {
  const out: string[] = [];
  for (const s of path.split('/')) {
    if (s === '..') { if (!out.length) return null; out.pop(); } else if (s && s !== '.') out.push(s);
  }
  return out.join('/');
}

// Un seul fichier possible ; si plusieurs : on écarte les tests et on préfère le même dossier racine que l'importeur.
function pick(from: string, found: string[] | undefined): string | null {
  if (!found?.length) return null;
  let c = found.filter(f => f !== from);
  if (c.length > 1) c = c.filter(f => !TECH.test(f)).length ? c.filter(f => !TECH.test(f)) : c;
  if (c.length > 1) { const top = from.split('/')[0]; c = c.filter(f => f.split('/')[0] === top); }
  return c.length === 1 ? (c[0] ?? null) : null;
}

const lookup = (ix: FileIndex, from: string, key: string): string | null =>
  pick(from, ix.suffix.get(key)) ?? pick(from, ix.suffix.get(`${key}/index`)) ?? pick(from, ix.suffix.get(`${key}/__init__`));

export function resolveImport(from: string, spec: string, ix: FileIndex, classPerFile: boolean): string | null {
  const dots = /^(\.+)([\w.]*)$/.exec(spec); // import relatif de Python : « ..outils.x »
  if (dots) {
    const up = (dots[1] ?? '').length - 1;
    let base = dirOf(from);
    for (let i = 0; i < up; i++) base = dirOf(base);
    const rel = (dots[2] ?? '').split('.').filter(Boolean).join('/');
    return lookup(ix, from, noExt(normalize(`${base}/${rel}`) ?? ''));
  }
  if (spec.startsWith('.') || spec.includes('.h')) {
    const abs = normalize(`${dirOf(from)}/${spec}`);
    const hit = abs ? lookup(ix, from, noExt(abs)) : null;
    if (hit) return hit;
  }
  // Nom qualifié (A\B\C, a.b.C, crate::a::b) : on retire les débuts de chemin jusqu'à trouver.
  const segs = spec.replace(/\.(php|js|jsx|ts|tsx|py|rb|h|hpp)$/, '').split(/[\\/.:]+/).filter(s => s && !['crate', 'self', 'super'].includes(s));
  const min = classPerFile ? 1 : 2;
  for (let k = 0; segs.length - k >= min; k++) {
    const hit = lookup(ix, from, segs.slice(k).join('/').toLowerCase());
    if (hit) return hit;
  }
  return null;
}
