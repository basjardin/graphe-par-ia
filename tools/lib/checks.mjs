// Vérification complète d'un projet : format, fichiers sur le disque, sections [[id]], mises en page.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { state } from '../../app/js/state.js';
import { validateProject, findCycles } from '../../app/js/validate.js';
import { layoutLevel } from '../../app/js/layout/index.js';
import { linkParents, attachFiles } from '../../app/js/files.js';
import { parseSections } from '../../app/js/sections.js';
import { applyReview } from '../../app/js/review.js';
import { loadProject } from './project.mjs';
import { adviceFor } from './advice.mjs';

const clone = o => JSON.parse(JSON.stringify(o));

// [[prepare]]
// Charge le projet dans l'état partagé de l'app, comme le fait main.js.
export function prepare(data) {
  state.CONFIG = data.config || {};
  state.PROJECT_DIR = data.dir;
  state.LEVELS = clone(data.levels);
  for (const c of findCycles(state.LEVELS)) delete state.LEVELS[c.level].nodes[c.node].child;
  linkParents();
  const layoutErrors = [];
  for (const [id, lvl] of Object.entries(state.LEVELS)) {
    try { layoutLevel(lvl); } catch (err) { layoutErrors.push(`${id}.json : mise en page impossible (${err.message})`); delete state.LEVELS[id]; }
  }
  applyReview(state.LEVELS, data.review);
  state.FILES = attachFiles(data.files);
  return layoutErrors;
}

// [[checkProject]]
// Renvoie { errors, warnings, advice, data } ; errors vide = projet correct, advice vide = carte complète.
export function checkProject(projectDir) {
  const data = loadProject(projectDir);
  const errors = [...data.errors, ...validateProject(data.config, data.levels)];
  const warnings = [];
  errors.push(...prepare(data));

  // Positions : chaque bloc doit finir avec des coordonnées valides.
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (![n.x, n.y].every(Number.isFinite)) errors.push(`${lid}.json : bloc « ${id} » sans position après mise en page (absent de flow/head/... ?)`);
    }
  }

  // Chemins et sections : ce que la carte cite doit exister dans le code.
  const textCache = {};
  const text = p => (textCache[p] ??= readFileSync(join(projectDir, p), 'utf8').replace(/\r\n/g, '\n').split('\n'));
  for (const [lid, lvl] of Object.entries(data.levels)) {
    for (const [id, n] of Object.entries(lvl.nodes || {})) {
      if (!n || n.state === 'ext') continue;
      for (const p of [n.path, ...(n.files || [])].filter(Boolean)) {
        if (!existsSync(join(projectDir, p))) errors.push(`${lid}.json : bloc « ${id} » cite « ${p} », introuvable`);
      }
      if (!n.path || !n.sections || !n.sections.length) continue;
      const full = join(projectDir, n.path);
      if (!existsSync(full) || statSync(full).isDirectory()) continue;
      const found = parseSections(text(n.path));
      for (const s of n.sections) {
        if (!found[s]) errors.push(`${lid}.json : bloc « ${id} » : section [[${s}]] absente de ${n.path}`);
      }
    }
  }

  // review.json : un état enregistré pour un bloc qui n'existe plus est ignoré, on le signale.
  const stale = Object.keys((data.review && data.review.nodes) || {}).filter(k => {
    const [lid, id] = k.split(':');
    return !(state.LEVELS[lid] && state.LEVELS[lid].nodes[id]);
  });
  if (stale.length) warnings.push(`review.json : ${stale.length} bloc(s) disparu(s) de la carte : ${stale.join(', ')}`);

  // Avertissements : fichiers pas encore sur la carte.
  const lost = state.FILES.filter(f => !f.at);
  if (lost.length) warnings.push(`${lost.length} fichier(s) pas encore sur la carte : ${lost.map(f => f.p).join(', ')}`);
  return { errors, warnings, advice: adviceFor(projectDir, data.files), data };
}
