// Imite « claude -p » pour « Créer des tests » : tour 1 déclare un bon test et un test mal écrit, tour 2 le corrige.
// FAKE_BUG=1 : au tour 2, le test qui échoue est marqué « BUG » au lieu d'être corrigé.
import { mkdirSync, writeFileSync } from 'node:fs';

let prompt = '';
process.stdin.on('data', d => { prompt += d; });
process.stdin.on('end', () => {
  const say = ev => process.stdout.write(`${JSON.stringify(ev)}\n`);
  mkdirSync('.docia', { recursive: true });
  const second = prompt.includes('Il reste des problèmes');
  const def = (id, title, run) => ({ id, block: 'root:app', kind: 'fiabilite', title, run });
  const wrongRun = second && !process.env.FAKE_BUG ? 'node -e "process.exit(0)"' : 'node -e "process.exit(2)"';
  const wrongTitle = second && process.env.FAKE_BUG ? 'BUG : refuse une entrée vide' : 'Refuse une entrée vide';
  writeFileSync('.docia/tests.json', JSON.stringify({ tests: [def('bon', 'Cas normal', 'node -e "process.exit(0)"'), def('mauvais', wrongTitle, wrongRun)] }));
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: '.docia/tests.json' } }] } });
  say({ type: 'result', subtype: 'success', is_error: false });
});
