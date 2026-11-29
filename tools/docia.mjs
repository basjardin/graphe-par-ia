#!/usr/bin/env node
// Outil en ligne de commande pour une IA (ou un humain) qui code dans un projet documenté par .docia/.
// Usage : docia <commande> [options]   (après « npm link » dans le dossier de l'outil ; voir HELP)
import { dirname } from 'node:path';
import { checkProject, prepare } from './lib/checks.mjs';
import { loadProject } from './lib/project.mjs';
import { mapText, todoText } from './lib/report.mjs';
import { setStates, findProject } from './lib/review.mjs';
import { relPath, linesOf, blocksFor } from './lib/touched.mjs';
import { openApp } from './lib/open.mjs';
import { initProject } from './lib/init.mjs';
import { buildMap, isBuilding } from './lib/carte.mjs';
import { runApp } from './lib/app.mjs';
import { makeShortcuts } from './lib/shortcut.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { state } from '../core/state.js';

const HELP = `docia : garder la carte .docia à jour pendant qu'on code. À lancer depuis le dossier du projet.

  app [dossier]              ouvre l'app dans sa fenêtre : accueil, projets récents, créer une carte
  raccourci                  met l'app sur le bureau et dans le menu Démarrer (Windows)
  open [--port 5174]         ouvre le lecteur de code ; dossier sans carte : la prépare et la fait construire par Claude
  carte                      fait (re)construire la carte par Claude Code, sans fenêtre
  init                       prépare seulement : .docia/ de départ, hook Claude Code, consignes CLAUDE.md, /docia-carte
  check                      vérifie le format, les chemins et les sections [[id]]
  map                        affiche la carte : vues, blocs (vue:bloc), fichiers, états
  todo                       liste les blocs à relire ou à problème, avec leurs lignes
  touched <fichier> [--lines 10-20,31]   marque « à relire » les blocs de ce fichier
  flag <vue:bloc> <raison>   signale un problème sur un bloc
  hook                       pour Claude Code (PostToolUse) : lit l'appel d'outil sur l'entrée standard

  --project <dossier>        projet (sinon : le dossier parent le plus proche qui contient .docia/)`;

// [[parse]]
// Options : --project, --lines ; le reste = arguments.
function parse(argv) {
  const opts = { args: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--project') opts.project = argv[++i];
    else if (argv[i] === '--lines') opts.lines = argv[++i];
    else if (argv[i] === '--port') opts.port = +argv[++i];
    else if (argv[i] === '--no-browser') opts.noBrowser = true;
    else if (argv[i] === '--no-claude') opts.noClaude = true;
    else opts.args.push(argv[i]);
  }
  return opts;
}

// [[projectOr]]
function projectOr(opts, start = process.cwd()) {
  const dir = opts.project || findProject(start);
  if (!dir) throw new Error('aucun dossier .docia/ trouvé (option --project)');
  return dir;
}

// [[load]]
// Charge le projet dans l'état partagé (mise en page + états de relecture).
function load(dir) { prepare(loadProject(dir)); return dir; }

// [[touch]]
// Marque les blocs d'un fichier ; renvoie { keys, rel } (keys vide si le fichier n'est pas sur la carte).
function touch(dir, file, ranges, why) {
  const rel = relPath(dir, file);
  if (!rel) return { keys: [], rel: null };
  load(dir);
  const keys = blocksFor(dir, rel, ranges);
  if (keys.length) setStates(dir, Object.fromEntries(keys.map(k => [k, 'warn'])), why, [rel]);
  return { keys, rel };
}

// [[hook]]
// Hook PostToolUse : déduit le fichier et les lignes modifiées de l'appel d'outil.
function hook(input) {
  const ti = input.tool_input || {};
  const file = ti.file_path || ti.notebook_path;
  if (!file) return null;
  const dir = findProject(dirname(file));
  if (!dir || !existsSync(file)) return null;
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const inserted = input.tool_name === 'Edit' ? [ti.new_string] : input.tool_name === 'MultiEdit' ? (ti.edits || []).map(e => e.new_string) : null;
  const ranges = inserted ? linesOf(text, inserted.map(s => (s || '').replace(/\r\n/g, '\n'))) : null;
  const { keys, rel } = touch(dir, file, ranges, `modifié par l'IA (${input.tool_name})`);
  if (!rel) return null;
  // Message renvoyé à l'IA : quoi relire, ou fichier à ajouter à la carte.
  const msg = keys.length
    ? `docia : ${rel} modifié, blocs marqués à relire : ${keys.join(', ')}. Mets à jour leur « role » dans .docia/levels/ si le sens a changé.`
    : `docia : ${rel} n'est sur aucun bloc de la carte .docia. Ajoute-le (path ou files d'un bloc), puis vérifie avec « docia check » (commande dans CLAUDE.md).`;
  return { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: msg } };
}

// [[commandes]]
const opts = parse(process.argv.slice(2));
const [cmd, ...rest] = opts.args;
try {
  if (cmd === 'init') {
    const dir = opts.project || process.cwd();
    for (const line of initProject(dir)) console.log('- ' + line);
    console.log('Ensuite : « docia open » (Claude construira la carte tout seul).');
  } else if (cmd === 'open') {
    // Dossier sans carte : c'est lui le projet (open le prépare).
    const dir = opts.project || findProject(process.cwd()) || process.cwd();
    await openApp(dir, { port: opts.port || 5174, browser: !opts.noBrowser, claude: !opts.noClaude });
  } else if (cmd === 'app') {
    await runApp(rest[0] || null);
  } else if (cmd === 'raccourci') {
    for (const l of makeShortcuts()) console.log('Raccourci créé : ' + l);
  } else if (cmd === 'carte') {
    const dir = projectOr(opts);
    if (isBuilding(dir)) throw new Error('Claude construit déjà la carte de ce projet');
    console.log('Claude construit la carte :');
    process.exitCode = (await buildMap(dir, s => console.log('  ' + s))) ? 0 : 1;
  } else if (cmd === 'check') {
    const { errors, warnings, advice } = checkProject(projectOr(opts));
    for (const w of warnings) console.log('attention : ' + w);
    for (const a of advice) console.log('à compléter : ' + a);
    for (const e of errors) console.log('ERREUR : ' + e);
    console.log(errors.length ? `${errors.length} erreur(s).` : advice.length ? `Format correct, mais ${advice.length} point(s) à compléter.` : 'Carte .docia correcte et complète.');
    process.exitCode = errors.length ? 1 : 0;
  } else if (cmd === 'map') {
    load(projectOr(opts));
    console.log(mapText());
  } else if (cmd === 'todo') {
    const dir = load(projectOr(opts));
    console.log(todoText(dir));
  } else if (cmd === 'touched' && rest[0]) {
    const ranges = opts.lines ? opts.lines.split(',').map(r => r.split('-').map(n => +n - 1)).map(([a, b]) => [a, b ?? a]) : null;
    const { keys, rel } = touch(projectOr(opts, dirname(rest[0])), rest[0], ranges);
    console.log(!rel ? 'Fichier hors projet : rien à faire.' : keys.length ? `À relire : ${keys.join(', ')}` : `${rel} n'est sur aucun bloc de la carte.`);
  } else if (cmd === 'flag' && rest.length >= 2) {
    const dir = load(projectOr(opts));
    const [lid, id] = rest[0].split(':');
    if (!state.LEVELS[lid] || !state.LEVELS[lid].nodes[id]) throw new Error(`bloc inconnu : ${rest[0]} (voir « docia map »)`);
    setStates(dir, { [rest[0]]: 'bad' }, rest.slice(1).join(' '));
    console.log(`Problème signalé sur ${rest[0]}.`);
  } else if (cmd === 'hook' && process.env.DOCIA_NO_HOOK) {
    // Claude construit la carte (docia carte) : ses commentaires [[id]] ne sont pas des modifs à relire.
  } else if (cmd === 'hook') {
    // Jamais d'échec bloquant : le hook ne doit pas gêner l'IA.
    try {
      const out = hook(JSON.parse(readFileSync(0, 'utf8') || '{}'));
      if (out) console.log(JSON.stringify(out));
    } catch (err) { console.error('docia hook : ' + err.message); }
  } else {
    console.log(HELP);
    process.exitCode = cmd ? 1 : 0;
  }
} catch (err) {
  console.error('docia : ' + err.message);
  process.exitCode = 1;
}
