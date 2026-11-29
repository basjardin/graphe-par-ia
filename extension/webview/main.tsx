// Démarrage du panneau Schéma.
import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './styles.css';
import { App } from './App';

const el = document.getElementById('root');
if (el) createRoot(el).render(<App />);
