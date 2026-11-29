// Outil pour l'IA : « node check.js [dossier] » affiche les erreurs de la carte et ce qui reste à compléter.
import { checkAll } from '../project/checkAll';

const dir = process.argv[2] ?? process.cwd();
const r = checkAll(dir);
for (const e of r.errors) console.log(`ERREUR ${e}`);
for (const a of r.advice) console.log(a);
if (!r.errors.length && !r.advice.length) console.log('Carte .docia correcte et complète');
process.exit(r.errors.length || r.advice.length ? 1 : 0);
