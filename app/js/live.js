// Rechargement en direct : écoute /api/events et relance le chargement quand un fichier du projet change.

// [[initLive]]
// onChange(files) est appelé avec la liste des chemins modifiés (regroupés sur 150 ms).
export function initLive(onChange) {
  if (typeof EventSource === 'undefined') return;
  let timer = null, pending = new Set();
  const source = new EventSource('/api/events');
  source.addEventListener('change', e => {
    try { JSON.parse(e.data).files.forEach(f => pending.add(f)); } catch { /* message illisible : on recharge quand même */ }
    clearTimeout(timer);
    // Plusieurs fichiers écrits d'un coup -> un seul rechargement.
    timer = setTimeout(() => { const files = [...pending]; pending = new Set(); onChange(files); }, 150);
  });
  // EventSource se reconnecte tout seul si le serveur redémarre.
}
