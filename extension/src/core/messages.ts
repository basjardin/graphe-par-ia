// Messages échangés entre l'extension et le panneau Schéma (webview).
import type { Project } from './format';

// Ce que montre le panneau.
export interface Snapshot {
  project: Project | null; // null : pas encore de carte
  errors: string[];
  warnings: string[];
  building: string | null; // texte d'avancement pendant que l'IA construit la carte
}

export type ToWebview =
  | { type: 'snapshot'; snapshot: Snapshot }
  | { type: 'focus'; file: string | null } // fichier ouvert dans l'éditeur (chemin relatif)
  | { type: 'reveal'; view: string; id: string };

export type FromWebview =
  | { type: 'ready' }
  | { type: 'open'; view: string; id: string }
  | { type: 'markRead'; view: string; id: string }
  | { type: 'ask'; view: string; id: string }
  | { type: 'runTests'; view?: string; id?: string }
  | { type: 'createTests'; view: string; id: string }
  | { type: 'createMap' }
  | { type: 'fixMap' };
