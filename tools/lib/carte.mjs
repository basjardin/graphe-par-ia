// « docia carte » : Claude Code (sans fenêtre) construit la carte .docia du projet, tout seul.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fill, dociaCommand } from './init.mjs';
import { findClaude, spawnOptions } from './claude-bin.mjs';

const lockPath = dir => join(dir, '.docia', 'carte.lock');
const cfgPath = dir => join(dir, '.docia', 'docia.json');

// Vrai si la carte n'est encore que celle posée par « docia init » (repère « starter »,
// ou une seule vue sans aucun lien ni vue de détail : carte de départ d'une ancienne version).
export function isStarter(dir) {
  try {
    if (JSON.parse(readFileSync(cfgPath(dir), 'utf8')).starter) return true;
    const levels = readdirSync(join(dir, '.docia', 'levels')).filter(f => f.endsWith('.json'));
    if (levels.length !== 1) return false;
    const root = JSON.parse(readFileSync(join(dir, '.docia', 'levels', levels[0]), 'utf8'));
    return !(root.links || []).length && !(root.edges || []).length && !Object.values(root.nodes || {}).some(n => n.child);
  } catch { return false; }
}

// Vrai si une construction tourne déjà (verrou dont le processus est vivant).
export function isBuilding(dir) {
  try {
    const { pid } = JSON.parse(readFileSync(lockPath(dir), 'utf8'));
    process.kill(pid, 0);
    return true;
  } catch { return false; }
}

// Phrase courte pour chaque action de Claude (affichée dans la console et dans l'app).
function describe(tool) {
  const i = tool.input || {}, f = i.file_path || i.path || i.pattern || '';
  const name = f ? basename(String(f)) : '';
  if (tool.name === 'Read') return `lit ${name}`;
  if (tool.name === 'Write' || tool.name === 'Edit') return `écrit ${name}`;
  if (tool.name === 'Glob' || tool.name === 'Grep') return 'cherche dans les fichiers';
  if (tool.name === 'Bash') return /docia\.mjs"? check/.test(i.command || '') ? 'vérifie la carte' : `lance : ${String(i.command || '').slice(0, 60)}`;
  return tool.name;
}

// Lance Claude ; onStep(texte) à chaque étape. Renvoie true si la carte a été construite.
export function buildMap(dir, onStep = () => {}) {
  const prompt = fill('skill-carte.md', dociaCommand()).replace(/^---[\s\S]*?---\n/, '') +
    '\n\nTu travailles seul, sans poser de question. Dans le code du projet, ajoute seulement des commentaires [[id]], ne change rien d\'autre.\n';
  const log = join(dir, '.docia', 'carte.log');
  const step = text => {
    writeFileSync(lockPath(dir), JSON.stringify({ pid: process.pid, step: text, at: new Date().toISOString() }));
    appendFileSync(log, `${new Date().toLocaleTimeString('fr-FR')} ${text}\n`);
    onStep(text);
  };
  writeFileSync(log, '');
  step('démarre');

  return new Promise(resolve => {
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits',
      '--allowedTools', 'Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash(node:*)'];
    let proc;
    const bin = findClaude();
    if (!bin) return finish(false, 'Claude Code introuvable : installe-le, ou donne son chemin dans la variable CLAUDE_BIN');
    try { proc = spawn(bin.includes(' ') && /\.cmd$/i.test(bin) ? `"${bin}"` : bin, args, { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, DOCIA_NO_HOOK: '1' }, ...spawnOptions(bin) }); } catch (err) { return finish(false, err.message); }
    process.on('exit', () => proc.kill()); // docia arrêté : Claude aussi
    proc.on('error', err => finish(false, err.code === 'ENOENT' ? 'Claude Code introuvable (commande « claude »)' : err.message));
    proc.stdin.end(prompt);

    // Flux JSON ligne par ligne : une étape par outil utilisé, puis le résultat final.
    let buf = '', ok = false;
    proc.stdout.on('data', chunk => {
      buf += chunk;
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'assistant') for (const c of ev.message.content || []) if (c.type === 'tool_use') step(describe(c));
        if (ev.type === 'result') ok = ev.subtype === 'success' && !ev.is_error;
      }
    });
    proc.stderr.on('data', d => appendFileSync(log, String(d)));
    proc.on('exit', () => finish(ok, ok ? null : 'Claude s\'est arrêté avant la fin (voir .docia/carte.log)'));

    let done = false;
    function finish(success, error) {
      if (done) return;
      done = true;
      // Carte construite : elle n'est plus « de départ ».
      if (success) {
        try {
          const cfg = JSON.parse(readFileSync(cfgPath(dir), 'utf8'));
          delete cfg.starter;
          writeFileSync(cfgPath(dir), JSON.stringify(cfg, null, 2) + '\n', 'utf8');
        } catch { /* docia.json illisible : check le signalera */ }
      }
      appendFileSync(log, success ? 'Carte terminée.\n' : `Échec : ${error}\n`);
      onStep(success ? 'carte terminée' : 'échec : ' + error);
      if (existsSync(lockPath(dir))) rmSync(lockPath(dir), { force: true });
      resolve(success);
    }
  });
}
