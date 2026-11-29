// Pont vers l'extension : messages typés dans les deux sens.
import type { FromWebview, ToWebview } from '../src/core/messages';

interface VsCodeApi { postMessage(msg: FromWebview): void }
declare function acquireVsCodeApi(): VsCodeApi;

// Hors de VS Code (aperçu dans Chrome), les messages sont simplement gardés pour les tests.
const sent: FromWebview[] = [];
const api: VsCodeApi = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : { postMessage: m => { sent.push(m); } };
(window as unknown as { __sent: FromWebview[] }).__sent = sent;

export const post = (msg: FromWebview): void => api.postMessage(msg);

export function onMessage(handler: (msg: ToWebview) => void): () => void {
  const listener = (e: MessageEvent<ToWebview>): void => handler(e.data);
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}
