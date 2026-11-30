import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildMap } from './build';

const EXT = resolve(__dirname, '../..');
const FAKE = resolve(__dirname, 'fixtures/fake-claude.mjs');

function smallProject(): string {
  const dir = mkdtempSync(join(tmpdir(), 'docia-build-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src', 'app.js'), 'console.log(1)\n');
  writeFileSync(join(dir, 'src', 'util.js'), 'export {}\n');
  return dir;
}

afterEach(() => { delete process.env.FAKE_FAIL; });

describe('buildMap : corriger / refaire', () => {
  it('refaire : efface l’ancienne carte avant de relancer Claude', async () => {
    const dir = smallProject();
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    writeFileSync(join(dir, '.docia', 'levels', 'vieux.json'), '{}');
    writeFileSync(join(dir, '.docia', 'review.json'), '{}');
    const r = await buildMap(EXT, { dir, bin: process.execPath, preArgs: [FAKE], onStep: () => {}, redo: true });
    expect(r.ok).toBe(true);
    expect(existsSync(join(dir, '.docia', 'levels', 'vieux.json'))).toBe(false);
    expect(existsSync(join(dir, '.docia', 'review.json'))).toBe(false);
  });

  it('corriger : la demande de l’utilisateur est donnée à Claude', async () => {
    const dir = smallProject();
    const r = await buildMap(EXT, { dir, bin: process.execPath, preArgs: [FAKE], onStep: () => {}, request: 'sépare la base de données' });
    expect(r.ok).toBe(true);
    expect(readFileSync(join(dir, '.docia', 'prompt-recu.txt'), 'utf8')).toContain('« sépare la base de données »');
  });
});

describe('buildMap : squelette', () => {
  it('désactivé par défaut, écrit si on le demande', async () => {
    const a = smallProject();
    await buildMap(EXT, { dir: a, bin: process.execPath, preArgs: [FAKE], onStep: () => {} });
    expect(existsSync(join(a, '.docia', 'squelette.md'))).toBe(false);
    const b = smallProject();
    await buildMap(EXT, { dir: b, bin: process.execPath, preArgs: [FAKE], onStep: () => {}, skeleton: true });
    expect(readFileSync(join(b, '.docia', 'squelette.md'), 'utf8')).toContain('2 fichiers');
  });
});

describe('buildMap', () => {
  it('construit la carte, relance tant qu’il manque un fichier', async () => {
    const dir = smallProject();
    const steps: string[] = [];
    const r = await buildMap(EXT, { dir, bin: process.execPath, preArgs: [FAKE], onStep: s => steps.push(s) });
    expect(r).toMatchObject({ ok: true, message: 'Schéma terminé.' });
    expect(steps).toContain('lit app.js');
    expect(steps).toContain('Tour 2 : 1 point(s) à compléter');
    expect(readFileSync(join(dir, 'CLAUDE.md'), 'utf8')).toContain('## Carte du projet (.docia)');
  });

  it('dit pourquoi Claude a échoué', async () => {
    process.env.FAKE_FAIL = '1';
    const r = await buildMap(EXT, { dir: smallProject(), bin: process.execPath, preArgs: [FAKE], onStep: () => {} });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/^Échec : Claude s'est arrêté avant la fin/);
  });

  it('s’arrête si on annule', async () => {
    const ctl = new AbortController();
    ctl.abort();
    const r = await buildMap(EXT, { dir: smallProject(), bin: process.execPath, preArgs: [FAKE], onStep: () => {}, signal: ctl.signal });
    expect(r.message).toBe('Construction annulée.');
  });
});
