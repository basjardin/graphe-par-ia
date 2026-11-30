import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { TestDef } from '../core/format';
import { readResults, runCommand, runTests } from './runTests';

const node = (code: string): string => `"${process.execPath}" -e "${code}"`;
const def = (id: string, run: string): TestDef => ({ id, block: 'root:a', kind: 'fiabilite', title: id, run });

describe('runCommand', () => {
  const dir = mkdtempSync(join(tmpdir(), 'docia-run-'));
  it('code 0 : réussi', async () => {
    expect((await runCommand(dir, node('console.log(1)'))).state).toBe('pass');
  });
  it('autre code : échec, avec la sortie', async () => {
    const r = await runCommand(dir, node('console.error(\\"boum\\");process.exit(3)'));
    expect(r.state).toBe('fail');
    expect(r.output).toContain('boum');
  });
  it('commande introuvable : échec avec le message du shell', async () => {
    expect((await runCommand(dir, 'commande-qui-nexiste-pas-docia')).state).toBe('fail');
  });
  it('trop long : erreur, processus arrêté', async () => {
    const r = await runCommand(dir, node('setTimeout(()=>{},60000)'), 700);
    expect(r.state).toBe('error');
    expect(r.output).toContain('Trop long');
  }, 15000);
});

describe('runTests', () => {
  it('note chaque résultat dans results.json', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'docia-run-'));
    const seen: string[] = [];
    await runTests(dir, [def('ok', node('0')), def('ko', node('process.exit(1)'))], { onStart: (t, i, n) => seen.push(`${i + 1}/${n} ${t.id}`) });
    expect(seen).toEqual(['1/2 ok', '2/2 ko']);
    const r = readResults(dir).results;
    expect([r.ok?.state, r.ko?.state]).toEqual(['pass', 'fail']);
    expect(JSON.parse(readFileSync(join(dir, '.docia', 'results.json'), 'utf8')).results.ok.at).toMatch(/^\d{4}-/);
  });
  it('annulé : les suivants ne partent pas', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'docia-run-'));
    const ctl = new AbortController();
    ctl.abort();
    expect(await runTests(dir, [def('a', node('0'))], { signal: ctl.signal })).toEqual({});
  });
});
