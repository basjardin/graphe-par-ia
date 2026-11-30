import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runTests } from '../project/runTests';
import { createTests } from './create';

const EXT = resolve(__dirname, '../..');
const FAKE = resolve(__dirname, '../carte/fixtures/fake-claude-tests.mjs');

// Projet avec une carte déjà faite (un bloc « app »).
function mapped(): string {
  const dir = mkdtempSync(join(tmpdir(), 'docia-tests-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src', 'app.js'), 'export {}\n');
  mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
  writeFileSync(join(dir, '.docia', 'levels', 'root.json'), JSON.stringify({ title: 'R', nodes: { app: { t: 'App', role: 'Démarre.', path: 'src/app.js' } } }));
  return dir;
}
const base = (dir: string, steps: string[] = []) => ({ dir, bin: process.execPath, preArgs: [FAKE], onStep: (s: string) => steps.push(s), run: (d: Parameters<typeof runTests>[1]) => runTests(dir, d) });

afterEach(() => { delete process.env.FAKE_BUG; });

describe('createTests', () => {
  it('lance les tests, renvoie l’erreur à l’IA, qui corrige au tour 2', async () => {
    const dir = mapped();
    const steps: string[] = [];
    const r = await createTests(EXT, base(dir, steps));
    expect(r).toMatchObject({ ok: true, message: '2 test(s) : 2 réussi(s), 0 défaut(s) trouvé(s) dans le code.' });
    expect(steps).toContain('Tour 2 : 1 test(s) à corriger');
    expect(JSON.parse(readFileSync(join(dir, '.docia', 'results.json'), 'utf8')).results.mauvais.state).toBe('pass');
  });

  it('un vrai défaut marqué « BUG » reste rouge et ne bloque pas', async () => {
    process.env.FAKE_BUG = '1';
    const dir = mapped();
    const r = await createTests(EXT, base(dir));
    expect(r.message).toBe('2 test(s) : 1 réussi(s), 1 défaut(s) trouvé(s) dans le code.');
    expect(JSON.parse(readFileSync(join(dir, '.docia', 'results.json'), 'utf8')).results.mauvais.state).toBe('fail');
  });

  it('refus de lancer les commandes : rien n’est lancé', async () => {
    const dir = mapped();
    const r = await createTests(EXT, { ...base(dir), run: () => Promise.resolve(null) });
    expect(r).toMatchObject({ ok: false, message: '2 test(s) écrit(s), pas lancés (refus).' });
  });
});
