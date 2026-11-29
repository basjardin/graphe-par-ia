// App : accueil si aucun projet n'est ouvert, sinon l'espace de travail du projet.
import { TooltipProvider } from '@/components/ui/tooltip';
import { api } from '@/lib/api.js';
import { useProject } from '@/lib/useProject.js';
import { Home } from '@/components/Home.jsx';
import { Workspace } from '@/components/Workspace.jsx';

// [[App]]
export default function App() {
  const { project, home, error, changed, reload } = useProject();
  let body;
  if (error && !project) body = <p className="p-6 text-sm text-destructive">Impossible de charger le projet : {error}</p>;
  else if (home) body = <Home onOpened={() => reload()} />;
  else if (project) body = <Workspace key={project.dir} project={project} changed={changed} reload={reload}
    onHome={() => api.close().then(() => reload())} />;
  else body = <p className="p-6 text-sm text-muted-foreground">Chargement…</p>;
  return <TooltipProvider><div className="h-screen w-screen overflow-hidden bg-background text-foreground">{body}</div></TooltipProvider>;
}
