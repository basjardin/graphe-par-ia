// Accueil : projets récents, « Créer la carte d'un projet… », « Ouvrir un projet… ».
import { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Sparkles, X, Loader2, Network } from 'lucide-react';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button';

// [[ProjectCard]]
function ProjectCard({ p, onOpen, onBuild, onForget }) {
  const what = p.building ? <span className="flex items-center gap-1 text-primary"><Loader2 className="size-3 animate-spin" />Claude construit la carte…</span>
    : p.starter ? <span className="text-amber-600 dark:text-amber-400">Carte pas encore créée</span>
    : <span>{p.views} vue{p.views > 1 ? 's' : ''}</span>;
  return (
    <li className="pcard flex items-center gap-4 rounded-xl border bg-card p-4">
      <Network className="size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <strong className="block truncate font-medium">{p.name}</strong>
        <span className="block truncate font-mono text-xs text-muted-foreground">{p.dir}</span>
        <span className="text-xs text-muted-foreground">{what}</span>
      </div>
      <Button size="sm" data-open={p.dir} onClick={() => onOpen(p.dir)}>Ouvrir</Button>
      <Button size="sm" variant="outline" disabled={p.building} onClick={() => onBuild(p.dir)}>{p.starter ? 'Créer la carte' : 'Refaire la carte'}</Button>
      <Button size="icon" variant="ghost" aria-label="Retirer de la liste" onClick={() => onForget(p.dir)}><X /></Button>
    </li>
  );
}

// [[Home]]
export function Home({ onOpened }) {
  const [recent, setRecent] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => api.home().then(d => setRecent(d.recent || [])).catch(e => setError(e.message)), []);

  // L'état des projets (construction en cours) se met à jour tout seul.
  useEffect(() => { refresh(); const t = setInterval(refresh, 3000); return () => clearInterval(t); }, [refresh]);

  const open = async (dir, build) => {
    try { await api.open(dir, build); onOpened(); } catch (e) { setError(e.message); }
  };
  // Choix d'un dossier : fenêtre Windows ouverte par le serveur.
  const pick = async build => {
    setBusy(true);
    try { const { dir } = await api.pick(); if (dir) await open(dir, build); } catch (e) { setError(e.message); }
    setBusy(false);
  };

  return (
    <section id="home" className="h-full overflow-auto bg-background px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Lecteur de code</h1>
        <p className="mt-1 text-muted-foreground">Une carte de chaque projet, construite par Claude, pour suivre ce que l'IA code.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => pick(true)}><Sparkles />Créer la carte d'un projet…</Button>
          <Button variant="outline" disabled={busy} onClick={() => pick(false)}><FolderOpen />Ouvrir un projet…</Button>
        </div>
        {error && <p className="herr mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        {recent && (recent.length
          ? <><h2 className="mb-3 mt-10 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Projets récents</h2>
            <ul className="space-y-2">{recent.map(p => <ProjectCard key={p.dir} p={p} onOpen={d => open(d, false)} onBuild={d => open(d, true)}
              onForget={d => api.forget(d).then(refresh)} />)}</ul></>
          : <p className="hempty mt-10 text-muted-foreground">Aucun projet pour l'instant. Choisis le dossier d'un projet : Claude en fera la carte.</p>)}
      </div>
    </section>
  );
}
