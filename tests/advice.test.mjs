// Tests des conseils « à compléter » de docia check (carte incomplète).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkProject } from '../tools/lib/checks.mjs';

// [[t1]]
test('aucune vue de détail exigée par taille ; bloc de vue de détail sans path : signalé', () => {
  const dir = mkdtempSync(join(tmpdir(), 'docia-advice-'));
  try {
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    writeFileSync(join(dir, 'gros.py'), 'x = 1\n'.repeat(80));
    writeFileSync(join(dir, 'petit.py'), 'x = 1\n');
    writeFileSync(join(dir, '.docia', 'docia.json'), '{"root": "root"}');
    writeFileSync(join(dir, '.docia', 'levels', 'root.json'), JSON.stringify({ title: 'R', layout: 'graph', nodes: {
      gros: { t: 'Gros', role: 'r', path: 'gros.py' }, petit: { t: 'Petit', role: 'r', path: 'petit.py', child: 'd' } } }));
    writeFileSync(join(dir, '.docia', 'levels', 'd.json'), JSON.stringify({ title: 'D', layout: 'file', flowW: 200, sideW: 100,
      flow: ['a'], nodes: { a: { t: 'A', role: 'r' } } }));
    const { errors, advice } = checkProject(dir);
    assert.deepEqual(errors, []);
    // La carte n'a plus d'étage par fichier : la taille d'un fichier ne réclame plus de vue.
    assert.doesNotMatch(advice.join('\n'), /vue de détail/);
    assert.equal(advice.length, 1);
    assert.match(advice.join('\n'), /d:a « A » : pas de « path »/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// [[t2]]
test('couverture : chaque dossier et fichier à la racine décrits, description vide signalée', () => {
  const dir = mkdtempSync(join(tmpdir(), 'docia-cover-'));
  try {
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    mkdirSync(join(dir, 'gen', 'a'), { recursive: true });
    mkdirSync(join(dir, 'gen', 'b'), { recursive: true });
    writeFileSync(join(dir, 'gen', 'a', '1.json'), '{}');
    writeFileSync(join(dir, 'gen', 'b', '2.json'), '{}');
    writeFileSync(join(dir, 'README.md'), 'x');
    writeFileSync(join(dir, '.docia', 'docia.json'), '{"root": "root"}');
    const root = { title: 'R', layout: 'graph', nodes: {
      gen: { t: 'Générés', role: 'Fichiers générés.', path: 'gen/', files: ['gen/a/'] },
      vide: { t: 'Vide', role: 'rôle à écrire' } } };
    writeFileSync(join(dir, '.docia', 'levels', 'root.json'), JSON.stringify(root));
    const text = checkProject(dir).advice.join('\n');
    assert.match(text, /root:vide « Vide » : description \(role\) vide ou à écrire/);
    assert.match(text, /dossiers sans bloc .*\(1\) : gen\/b\//, 'gen/a décrit par files, gen/b non');
    assert.match(text, /racine non décrits .*README\.md/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
