import { describe, expect, it } from 'vitest';
import { checkProject } from './validate';

const node = (t: string) => ({ t, role: `Rôle de ${t}` });
const ok = () => ({
  config: { name: 'Test' },
  views: {
    root: {
      title: 'Vue d’ensemble', layout: 'graph',
      nodes: { a: { ...node('A'), child: 'detail' }, b: node('B') },
      links: [{ from: 'a', to: 'b', text: 'appelle' }],
      zones: [{ label: 'Étape 1', nodes: ['a', 'b'] }],
    },
    detail: { title: 'Détail', nodes: { c: node('C') } },
  },
});

describe('checkProject', () => {
  it('accepte une carte correcte', () => {
    const r = checkProject(ok());
    expect(r.errors).toEqual([]);
    expect(r.project.root).toBe('root');
    expect(Object.keys(r.project.views)).toEqual(['root', 'detail']);
  });

  it('dit quel champ manque, où', () => {
    const raw = ok();
    raw.views.root.nodes.b = { t: 'B' } as never;
    expect(checkProject(raw).errors).toEqual([expect.stringMatching(/^root\.json : nodes › b › role : /)]);
  });

  it('signale lien, zone et vue enfant inconnus', () => {
    const raw = ok();
    raw.views.root.links.push({ from: 'a', to: 'zz', text: '' });
    raw.views.root.zones.push({ label: 'Étape 2', nodes: ['b', 'yy'] });
    raw.views.root.nodes.b = { ...node('B'), child: 'nulle-part' } as never;
    expect(checkProject(raw).errors).toEqual([
      'root.json : lien n°2 cite un bloc inconnu « zz »',
      'root.json : bloc « b » dans deux zones',
      'root.json : zone « Étape 2 » cite un bloc inconnu « yy »',
      'root.json : bloc « b » ouvre une vue introuvable « nulle-part »',
    ]);
  });

  it('signale une boucle de vues et une vue de départ absente', () => {
    const raw = ok();
    raw.views.detail.nodes.c = { ...node('C'), child: 'root' } as never;
    const r = checkProject({ ...raw, config: { root: 'accueil' } });
    expect(r.errors).toContain('Vue de départ « accueil » introuvable dans .docia/levels/');
    expect(r.errors).toContain('Boucle entre vues : root → detail → root');
  });

  it('ignore une ancienne mise en page sans casser la carte', () => {
    const raw = ok();
    (raw.views as Record<string, unknown>).detail = { title: 'Vieux', layout: 'drakon', nodes: {} };
    const r = checkProject(raw);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual(['detail.json : mise en page « drakon » plus prise en charge, vue ignorée']);
    expect(r.project.views.root?.nodes.a?.child).toBeUndefined();
  });

  it('ignore un review.json cassé', () => {
    const r = checkProject({ ...ok(), review: { nodes: { 'root:a': { state: 'peut-être' } } } });
    expect(r.errors).toEqual([]);
    expect(r.warnings.at(-1)).toBe('review.json ignoré');
  });
});
