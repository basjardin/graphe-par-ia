// Projet ouvert : chargement, puis rechargement en direct quand un fichier change (Server-Sent Events).
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { prepare } from './project.js';

// [[useProject]]
// Renvoie { project, home, changed, reload } ; home = aucun projet ouvert (accueil).
export function useProject() {
  const [project, setProject] = useState(null);
  const [home, setHome] = useState(false);
  const [error, setError] = useState(null);
  const [changed, setChanged] = useState({ files: [], n: 0 });
  const busy = useRef(false);
  const queued = useRef(null);

  const reload = useCallback(async (files = []) => {
    // Un changement qui arrive pendant un chargement est mis de côté, jamais perdu.
    if (busy.current) { queued.current = [...(queued.current || []), ...files]; return; }
    busy.current = true;
    try {
      const data = await api.project();
      if (data.home) { setHome(true); setProject(null); }
      else { setHome(false); setProject(prepare(data)); setChanged(c => ({ files, n: c.n + 1 })); }
      setError(null);
    } catch (err) { setError(err.message); }
    finally {
      busy.current = false;
      const next = queued.current;
      queued.current = null;
      if (next) setTimeout(() => reload(next), 0);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Écoute des changements seulement quand un projet est ouvert ; plusieurs fichiers d'un coup = un rechargement.
  useEffect(() => {
    if (!project || typeof EventSource === 'undefined') return undefined;
    const source = new EventSource('/api/events');
    let timer = null, pending = new Set();
    source.addEventListener('change', e => {
      try { JSON.parse(e.data).files.forEach(f => pending.add(f)); } catch { /* message illisible */ }
      clearTimeout(timer);
      timer = setTimeout(() => { const files = [...pending]; pending = new Set(); reload(files); }, 150);
    });
    return () => { clearTimeout(timer); source.close(); };
  }, [project?.dir, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  return { project, home, error, changed, reload };
}
