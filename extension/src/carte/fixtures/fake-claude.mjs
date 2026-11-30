// Imite « claude -p » pour les tests : lit la consigne, écrit une petite carte, émet le flux JSON.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

let prompt = '';
process.stdin.on('data', d => { prompt += d; });
process.stdin.on('end', () => {
  const say = ev => process.stdout.write(`${JSON.stringify(ev)}\n`);
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'src/app.js' } }] } });
  if (process.env.FAKE_FAIL) { say({ type: 'result', subtype: 'error', is_error: true }); return; }
  mkdirSync('.docia/levels', { recursive: true });
  // Premier tour : oublie un fichier ; tour suivant (consigne « pas finie ») : le rattache.
  if (!existsSync('.docia/prompt-recu.txt')) writeFileSync('.docia/prompt-recu.txt', prompt); // 1er tour : garde la consigne reçue
  const second = prompt.includes('pas finie');
  const nodes = { app: { t: 'Appli', role: 'Démarre tout.', path: 'src/app.js' } };
  if (second) nodes.util = { t: 'Outils', role: 'Petites aides.', path: 'src/util.js' };
  writeFileSync('.docia/levels/root.json', JSON.stringify({ title: 'Vue d’ensemble', layout: 'graph', nodes }));
  say({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: '.docia/levels/root.json' } }] } });
  say({ type: 'result', subtype: 'success', is_error: false });
});
