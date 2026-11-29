import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readProject } from './read';

const WILDGENES = resolve(__dirname, '../../../exemples/wildgenes');

describe('readProject', () => {
  it('lit et valide wildgenes', () => {
    const r = readProject(WILDGENES);
    expect(r?.errors).toEqual([]);
    expect(r?.project.config.name).toBe('Wildgenes');
    expect(Object.keys(r?.project.views ?? {}).sort()).toEqual(['files', 'gen', 'root']);
    expect(Object.keys(r?.project.views.root?.nodes ?? {})).toHaveLength(11);
  });

  it('renvoie null sans dossier .docia', () => {
    expect(readProject(mkdtempSync(join(tmpdir(), 'docia-')))).toBeNull();
  });

  it('dit quel fichier JSON est illisible', () => {
    const dir = mkdtempSync(join(tmpdir(), 'docia-'));
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    writeFileSync(join(dir, '.docia', 'levels', 'root.json'), '{ pas du json');
    const r = readProject(dir);
    expect(r?.errors[0]).toMatch(/^root\.json : JSON illisible/);
    expect(r?.errors).toHaveLength(1);
  });
});
