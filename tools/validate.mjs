// Vérifie un projet .docia : node tools/validate.mjs <dossier du projet>
import { checkProject } from './lib/checks.mjs';

// [[contenu]]
const dir = process.argv[2] || '.';
const { errors, warnings } = checkProject(dir);
for (const w of warnings) console.log('attention : ' + w);
for (const e of errors) console.log('ERREUR : ' + e);
console.log(errors.length ? `${errors.length} erreur(s).` : 'Format .docia correct.');
process.exit(errors.length ? 1 : 0);
