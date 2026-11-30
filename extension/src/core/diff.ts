// Différences ligne à ligne entre la version acceptée d'un fichier et la version actuelle (algorithme de Myers).
// Pur : aucun accès au disque ni à VS Code.

// Un morceau modifié : lignes [oldStart, oldStart+oldCount) remplacées par [newStart, newStart+newCount) (base 0).
export interface Hunk { oldStart: number; oldCount: number; newStart: number; newCount: number }

const MAX_EDITS = 2000; // au-delà : un seul gros morceau (fichier réécrit) ; mémoire ~ MAX_EDITS² entiers

export const splitLines = (text: string): string[] => (text === '' ? [] : text.replace(/\r\n/g, '\n').split('\n'));

// Chemin d'édition le plus court : liste de paires de lignes égales (indices ancien/nouveau), ou null si trop long.
function matches(a: string[], b: string[]): [number, number][] | null {
  const n = a.length, m = b.length, max = Math.min(n + m, MAX_EDITS);
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d++) {
    // Seule la bande utile [-d-1, d+1] est gardée pour la remontée.
    trace.push(v.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (v[off + k - 1] ?? 0) < (v[off + k + 1] ?? 0));
      let x = down ? (v[off + k + 1] ?? 0) : (v[off + k - 1] ?? 0) + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[off + k] = x;
      if (x >= n && y >= m) return backtrack(trace, n, m, d);
    }
  }
  return null;
}

// Remonte la trace pour retrouver les lignes égales.
function backtrack(trace: Int32Array[], n: number, m: number, last: number): [number, number][] {
  const out: [number, number][] = [];
  let x = n, y = m;
  for (let d = last; d > 0; d--) {
    const v = trace[d] ?? new Int32Array(0);
    const k = x - y;
    const at = (kk: number): number => v[kk + d + 1] ?? 0;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const pk = down ? k + 1 : k - 1;
    const px = at(pk), py = px - pk;
    // Lignes égales (diagonale) jusqu'au point de l'édition, puis l'édition elle-même.
    while (x > px && y > py) { x--; y--; out.push([x, y]); }
    x = px; y = py;
  }
  while (x > 0 && y > 0) { x--; y--; out.push([x, y]); }
  return out.reverse();
}

// Morceaux modifiés entre deux textes.
export function diffLines(before: string, after: string): Hunk[] {
  const a = splitLines(before), b = splitLines(after);
  const pairs = matches(a, b) ?? [];
  const hunks: Hunk[] = [];
  let i = 0, j = 0;
  for (const [x, y] of [...pairs, [a.length, b.length] as [number, number]]) {
    if (x > i || y > j) hunks.push({ oldStart: i, oldCount: x - i, newStart: j, newCount: y - j });
    i = x + 1; j = y + 1;
  }
  return hunks;
}

// Nouvelle version acceptée : l'ancienne avec ce seul morceau remplacé par les lignes actuelles.
export function acceptHunk(before: string, after: string, h: Hunk): string {
  const a = splitLines(before), b = splitLines(after);
  return [...a.slice(0, h.oldStart), ...b.slice(h.newStart, h.newStart + h.newCount), ...a.slice(h.oldStart + h.oldCount)].join('\n');
}
