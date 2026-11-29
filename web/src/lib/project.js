// Préparation d'un projet reçu du serveur : validation, mises en page, relecture, rattachement des fichiers.
// Réutilise les modules purs de core/ (les mêmes que l'outil docia et les tests).
import { state } from '@core/state.js';
import { linkParents, attachFiles } from '@core/files.js';
import { layoutLevel } from '@core/layout/index.js';
import { validateProject, findCycles } from '@core/validate.js';
import { applyReview } from '@core/review.js';

// [[prepare]]
// Remplit l'état partagé de core/ et renvoie ce que l'interface affiche.
export function prepare(data) {
  const errors = [...(data.errors || [])];
  state.CONFIG = data.config || {};
  state.PROJECT_DIR = data.dir;
  state.LEVELS = data.levels || {};
  // Erreurs de format signalées ; boucles de vues coupées (sinon l'app tournerait sans fin).
  errors.push(...validateProject(state.CONFIG, state.LEVELS));
  for (const c of findCycles(state.LEVELS)) delete state.LEVELS[c.level].nodes[c.node].child;
  linkParents();
  // Une vue qui ne se met pas en page est retirée et signalée, sans bloquer les autres.
  for (const [id, lvl] of Object.entries(state.LEVELS)) {
    // ELK a besoin des zones déclarées ; la mise en page de core les remplace par des cadres.
    lvl.zoneDefs = lvl.zones;
    try { layoutLevel(lvl); } catch (err) { errors.push(`${id}.json : ${err.message}`); delete state.LEVELS[id]; }
  }
  applyReview(state.LEVELS, data.review);
  state.RAW_FILES = data.files || [];
  state.FILES = attachFiles(state.RAW_FILES);
  return {
    name: state.CONFIG.name || 'Projet',
    root: state.CONFIG.root || 'root',
    dir: data.dir,
    levels: state.LEVELS,
    errors,
    building: data.building || null,
  };
}
