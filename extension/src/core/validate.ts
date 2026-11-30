// Valide un projet .docia brut (JSON lu sur disque) et renvoie le projet propre + erreurs lisibles.
// Pur : aucun accès au disque ni à VS Code.
import { z } from 'zod';
import { describe } from './describe';
import { checkTests } from './testsCheck';
import { configSchema, reviewSchema, viewSchema, type Config, type Project, type Review, type View } from './format';

// Messages zod en français.
z.config(z.locales.fr());

export interface RawProject {
  config: unknown;
  views: Record<string, unknown>;
  review?: unknown;
  tests?: unknown;   // contenu brut de tests.json
  results?: unknown; // contenu brut de results.json
  broken?: string[]; // vues dont le fichier est illisible (erreur déjà signalée)
}

export interface Checked {
  project: Project;
  errors: string[];   // carte cassée : à corriger
  warnings: string[]; // ignoré sans casser
}

// Liens entre blocs, zones et vues enfants d'une vue.
function checkRefs(id: string, view: View, known: Set<string>, err: (m: string) => void): void {
  const has = (n: string): boolean => n in view.nodes;
  if (!Object.keys(view.nodes).length) err(`${id}.json : « nodes » doit contenir au moins un bloc`);
  (view.links ?? []).forEach((l, i) => {
    for (const end of [l.from, l.to]) if (!has(end)) err(`${id}.json : lien n°${i + 1} cite un bloc inconnu « ${end} »`);
    if (l.from === l.to) err(`${id}.json : lien n°${i + 1} : un bloc ne peut pas pointer sur lui-même`);
  });
  const seen = new Set<string>();
  for (const z of view.zones ?? []) {
    for (const n of z.nodes) {
      if (!has(n)) err(`${id}.json : zone « ${z.label} » cite un bloc inconnu « ${n} »`);
      if (seen.has(n)) err(`${id}.json : bloc « ${n} » dans deux zones`);
      seen.add(n);
    }
  }
  for (const [nid, n] of Object.entries(view.nodes)) {
    if (n.child && !known.has(n.child)) err(`${id}.json : bloc « ${nid} » ouvre une vue introuvable « ${n.child} »`);
  }
}

// Boucles de vues (« child » qui revient en arrière) : signalées et coupées.
export function findCycles(views: Record<string, View>): string[][] {
  const found: string[][] = [];
  const done = new Set<string>();
  const walk = (id: string, stack: string[]): void => {
    if (done.has(id)) return;
    done.add(id);
    for (const n of Object.values(views[id]?.nodes ?? {})) {
      if (!n.child) continue;
      if ([...stack, id].includes(n.child)) found.push([...stack, id, n.child]);
      else walk(n.child, [...stack, id]);
    }
  };
  for (const id of Object.keys(views)) walk(id, []);
  return found;
}

export function checkProject(raw: RawProject): Checked {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string): void => { errors.push(m); };

  // Réglages.
  const cfg = configSchema.safeParse(raw.config ?? {});
  if (!cfg.success) errors.push(...describe('docia.json', cfg.error));
  const config: Config = cfg.success ? cfg.data : {};

  // Vues : les anciennes mises en page (drakon, table, file…) sont ignorées.
  const views: Record<string, View> = {};
  for (const [id, v] of Object.entries(raw.views)) {
    const layout = (v as { layout?: unknown } | null)?.layout;
    if (layout !== undefined && layout !== 'graph') {
      warnings.push(`${id}.json : mise en page « ${String(layout)} » plus prise en charge, vue ignorée`);
      continue;
    }
    const parsed = viewSchema.safeParse(v);
    if (parsed.success) views[id] = parsed.data;
    else errors.push(...describe(`${id}.json`, parsed.error));
  }

  // Blocs qui ouvrent une vue ignorée : le lien est retiré sans erreur.
  const ignored = new Set(warnings.length ? Object.keys(raw.views).filter(id => !(id in views)) : []);
  for (const view of Object.values(views)) {
    for (const n of Object.values(view.nodes)) if (n.child && ignored.has(n.child)) delete n.child;
  }

  // Une vue présente mais cassée n'entraîne pas d'erreur en cascade.
  const known = new Set([...Object.keys(raw.views).filter(id => !ignored.has(id)), ...(raw.broken ?? [])]);
  for (const [id, view] of Object.entries(views)) checkRefs(id, view, known, err);
  const root = config.root ?? 'root';
  if (!known.has(root)) err(`Vue de départ « ${root} » introuvable dans .docia/levels/`);
  for (const c of findCycles(views)) err(`Boucle entre vues : ${c.join(' → ')}`);

  // Relecture : un review.json cassé n'empêche pas d'afficher la carte.
  let review: Review = { nodes: {} };
  if (raw.review !== undefined) {
    const r = reviewSchema.safeParse(raw.review);
    if (r.success) review = r.data;
    else warnings.push(...describe('review.json', r.error), 'review.json ignoré');
  }

  // Tests : une erreur dans tests.json est signalée (l'IA doit la corriger) mais la carte s'affiche quand même.
  const t = checkTests(raw.tests, raw.results, views);
  errors.push(...t.errors);
  warnings.push(...t.warnings);

  return { project: { config, root, views, review, tests: t.tests, results: t.results }, errors, warnings };
}
