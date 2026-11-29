// Appels au serveur Python (app/server.py).

// [[call]]
// GET sans corps, POST avec corps JSON ; erreur lisible si le serveur refuse.
async function call(path, body) {
  const r = await fetch(path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 409) return { home: true };
  if (!r.ok) throw new Error(data.error || 'réponse ' + r.status);
  return data;
}

export const api = {
  project: () => call('/api/project'),
  home: () => call('/api/home'),
  pick: () => call('/api/pick', {}),
  open: (dir, build = false) => call('/api/open', { dir, build }),
  close: () => call('/api/close', {}),
  forget: dir => call('/api/forget', { dir }),
  review: (keys, value) => call('/api/review', { set: Object.fromEntries(keys.map(k => [k, value])) }),
  list: async path => (await fetch('/list/' + encodeURI(path))).json(),
};

// [[loadText]]
// Texte d'un fichier du projet (réparé s'il a été lu avec le mauvais encodage).
export async function loadText(path) {
  const r = await fetch('/code/' + encodeURI(path));
  if (!r.ok) throw new Error('fichier introuvable');
  return r.text();
}
