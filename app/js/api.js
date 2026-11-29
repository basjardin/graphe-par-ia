// Appels au serveur qui modifient le projet.
import { errorsEl } from './render/dom.js';

// [[saveReview]]
// Enregistre des états de relecture dans .docia/review.json ; affiche l'erreur dans le bandeau si ça échoue.
export async function saveReview(keys, value) {
  try {
    const r = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ set: Object.fromEntries(keys.map(k => [k, value])) }),
    });
    if (!r.ok) throw new Error((await r.json()).error || 'réponse ' + r.status);
  } catch (err) {
    errorsEl.hidden = false;
    errorsEl.textContent = 'Relecture non enregistrée : ' + err.message;
  }
}
