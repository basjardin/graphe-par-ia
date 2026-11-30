// Format .docia (version 1) : schémas zod + types TypeScript qui en découlent.
// Seule la mise en page « graph » existe : tout est placé automatiquement, aucune coordonnée.
import { z } from 'zod';

export const NODE_STATES = ['ok', 'warn', 'bad', 'ext'] as const;
export const REVIEW_STATES = ['ok', 'warn', 'bad'] as const;

const text = z.string();
const paths = z.array(text);

// Réglages du projet : .docia/docia.json
export const configSchema = z.object({
  name: text.optional(),
  root: text.optional(),
  ignore: paths.optional(),
  groups: z.array(z.tuple([text, text])).optional(),
});

// Avis de relecture écrit par l'IA sur un bloc.
export const opinionSchema = z.object({
  verdict: z.enum(['ok', 'watch']),
  good: z.array(text).optional(),
  watch: z.array(text).optional(),
});

// Un bloc du schéma.
export const nodeSchema = z.object({
  t: text,
  role: text,
  s: text.optional(),
  path: text.optional(),
  files: paths.optional(),
  sections: z.array(text).optional(),
  child: text.optional(),
  state: z.enum(NODE_STATES).optional(),
  col: z.int().nonnegative().optional(),
  sends: text.optional(),
  gets: text.optional(),
  uses: z.array(z.tuple([text, text])).optional(),
  names: z.array(text).optional(),
  review: opinionSchema.optional(),
});

// Flèche entre deux blocs : texte court + explication facultative.
export const linkSchema = z.object({ from: text, to: text, text: text.optional(), how: text.optional() });

// Bande horizontale qui regroupe des blocs (étapes, moments).
export const zoneSchema = z.object({ label: text, nodes: z.array(text) });

// Une vue : .docia/levels/<id>.json
export const viewSchema = z.object({
  title: text,
  layout: z.literal('graph').optional(),
  nodes: z.record(text, nodeSchema),
  links: z.array(linkSchema).optional(),
  zones: z.array(zoneSchema).optional(),
});

// États de relecture : .docia/review.json (clé « vue:bloc »).
export const reviewEntrySchema = z.object({
  state: z.enum(REVIEW_STATES),
  at: text.optional(),
  why: text.optional(),
  files: paths.optional(),
});
export const reviewSchema = z.object({ nodes: z.record(text, reviewEntrySchema) });

// Tests liés aux blocs : .docia/tests.json (écrit par l'IA) ; résultats : .docia/results.json (écrit par l'extension).
export const TEST_KINDS = ['fiabilite', 'securite', 'accessibilite', 'performance'] as const;
export const RESULT_STATES = ['pass', 'fail', 'error'] as const;
export const testSchema = z.object({
  id: text, block: text, kind: z.enum(TEST_KINDS), title: text, file: text.optional(), run: text,
});
export const testsSchema = z.object({ tests: z.array(testSchema) });
export const resultSchema = z.object({ state: z.enum(RESULT_STATES), at: text, ms: z.int().nonnegative(), output: text.optional() });
export const resultsSchema = z.object({ results: z.record(text, resultSchema) });

export type Config = z.infer<typeof configSchema>;
export type DocNode = z.infer<typeof nodeSchema>;
export type Link = z.infer<typeof linkSchema>;
export type Zone = z.infer<typeof zoneSchema>;
export type View = z.infer<typeof viewSchema>;
export type ReviewEntry = z.infer<typeof reviewEntrySchema>;
export type Review = z.infer<typeof reviewSchema>;
export type TestDef = z.infer<typeof testSchema>;
export type TestResult = z.infer<typeof resultSchema>;
export type Results = z.infer<typeof resultsSchema>;
export type TestKind = TestDef['kind'];
export type NodeState = DocNode['state'] & string;

// Projet chargé et validé.
export interface Project {
  config: Config;
  root: string;
  views: Record<string, View>;
  review: Review;
  tests: TestDef[];
  results: Results;
}
