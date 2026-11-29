// « docia init » : prépare un projet existant (carte de départ, hook Claude Code, consignes dans CLAUDE.md).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ROOT } from './project.mjs';

const SKIP = new Set(['.git', '.docia', '.claude', 'node_modules', '__pycache__', 'build', 'dist', 'out', 'target', '.gradle', '.idea', '.vscode']);
const MARK = '## Carte du projet (.docia)';

// [[dociaCommand]]
// Commande qui lance l'outil, avec un chemin absolu : marche même sans « npm link ».
export function dociaCommand() {
  return `node "${join(ROOT, 'tools', 'docia.mjs').replace(/\\/g, '/')}"`;
}

// [[starterLevel]]
// Carte de départ : un bloc par dossier du haut, à compléter par l'IA.
function starterLevel(dir) {
  const nodes = {};
  for (const name of readdirSync(dir).sort()) {
    if (SKIP.has(name) || name.startsWith('.') || !statSync(join(dir, name)).isDirectory()) continue;
    nodes[name.replace(/[^\w]/g, '_')] = { t: name, path: name + '/', role: `Dossier ${name} : rôle à écrire par l'IA.` };
  }
  if (!Object.keys(nodes).length) nodes.projet = { t: basename(dir), role: 'Projet : carte à compléter par l\'IA.' };
  return { title: "Vue d'ensemble", layout: 'graph', nodes, links: [] };
}

// [[addHook]]
// Ajoute le hook PostToolUse sans toucher au reste de .claude/settings.json.
function addHook(dir, cmd) {
  const path = join(dir, '.claude', 'settings.json');
  let settings = {};
  if (existsSync(path)) settings = JSON.parse(readFileSync(path, 'utf8'));
  const list = ((settings.hooks ??= {}).PostToolUse ??= []);
  if (JSON.stringify(list).includes('docia.mjs')) return false;
  list.push({ matcher: 'Edit|MultiEdit|Write|NotebookEdit', hooks: [{ type: 'command', command: `${cmd} hook` }] });
  mkdirSync(join(dir, '.claude'), { recursive: true });
  writeFileSync(path, JSON.stringify(settings, null, 2) + '\n', 'utf8');
  return true;
}

// [[fill]]
// Modèle de tools/templates avec la commande docia et le chemin du format remplis.
export function fill(name, cmd) {
  return readFileSync(join(ROOT, 'tools', 'templates', name), 'utf8')
    .replaceAll('{{docia}}', cmd).replaceAll('{{format}}', join(ROOT, 'docs', 'format-docia.md').replace(/\\/g, '/'));
}

// [[addInstructions]]
// Ajoute les consignes à la fin de CLAUDE.md (une seule fois).
function addInstructions(dir, cmd) {
  const path = join(dir, 'CLAUDE.md');
  const old = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (old.includes(MARK)) return false;
  writeFileSync(path, (old ? old.trimEnd() + '\n\n' : '') + fill('claude-section.md', cmd), 'utf8');
  return true;
}

// [[addSkill]]
// Commande /docia-carte pour Claude Code (remise à jour si l'outil a changé).
function addSkill(dir, cmd) {
  const path = join(dir, '.claude', 'skills', 'docia-carte', 'SKILL.md');
  const text = fill('skill-carte.md', cmd);
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, 'utf8');
  return true;
}

// [[initProject]]
// Renvoie la liste de ce qui a été fait, pour l'afficher.
export function initProject(dir) {
  const done = [];
  const cmd = dociaCommand();
  if (!existsSync(join(dir, '.docia'))) {
    mkdirSync(join(dir, '.docia', 'levels'), { recursive: true });
    // « starter » : carte de départ, que « docia open » fera construire par Claude.
    const cfg = { name: basename(dir), root: 'root', ignore: ['CLAUDE.md'], groups: [], starter: true };
    writeFileSync(join(dir, '.docia', 'docia.json'), JSON.stringify(cfg, null, 2) + '\n', 'utf8');
    writeFileSync(join(dir, '.docia', 'levels', 'root.json'), JSON.stringify(starterLevel(dir), null, 2) + '\n', 'utf8');
    done.push('.docia/ créé (carte de départ : un bloc par dossier)');
  } else done.push('.docia/ existe déjà : gardé tel quel');
  done.push(addHook(dir, cmd) ? 'hook ajouté dans .claude/settings.json' : 'hook déjà présent');
  done.push(addInstructions(dir, cmd) ? 'consignes ajoutées à CLAUDE.md' : 'consignes déjà dans CLAUDE.md');
  done.push(addSkill(dir, cmd) ? 'commande /docia-carte ajoutée pour Claude Code' : 'commande /docia-carte déjà à jour');
  return done;
}
