// Scénario dans VS Code : panneau Schéma, ouvrir le code d'un bloc, fichier modifié hors éditeur -> « à relire », relu.
const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const { join } = require('node:path');
const vscode = require('vscode');

const MIXIN = 'src/main/java/fr/commandbrine/wildgenes/wildgenes/mixin/SaplingBlockMixin.java';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Attend qu'une condition devienne vraie ; renvoie le temps mis.
async function waitFor(what, test, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (test()) return Date.now() - start;
    await sleep(50);
  }
  throw new Error(`délai dépassé : ${what}`);
}

async function step(name, fn) {
  try { await fn(); console.log(`OK  ${name}`); } catch (e) { console.log(`ÉCHEC ${name} : ${e.message}`); throw e; }
}

exports.run = async function run() {
  const dir = vscode.workspace.workspaceFolders[0].uri.fsPath;
  const review = () => { try { return JSON.parse(readFileSync(join(dir, '.docia', 'review.json'), 'utf8')); } catch { return { nodes: {} }; } };
  const ext = vscode.extensions.all.find(e => e.packageJSON.name === 'docia');
  assert.ok(ext, 'extension absente');
  await ext.activate();

  await step('commandes des boutons : créer, corriger, ouvrir', async () => {
    const all = await vscode.commands.getCommands(true);
    for (const c of ['docia.createMap', 'docia.fixMap', 'docia.openSchema', 'docia.runTests', 'docia.createTests']) assert.ok(all.includes(c), c);
  });

  await step('commande « Ouvrir le schéma » ouvre le panneau', async () => {
    await vscode.commands.executeCommand('docia.openSchema');
    await waitFor('onglet Schéma', () => vscode.window.tabGroups.all.some(g => g.tabs.some(t => t.label === 'Schéma')));
  });

  await step('« Voir le code » ouvre le fichier du bloc', async () => {
    await vscode.commands.executeCommand('docia.openCode', { view: 'root', id: 'mix' });
    await waitFor('éditeur du fichier', () => vscode.window.activeTextEditor?.document.uri.fsPath.replaceAll('\\', '/').endsWith(MIXIN));
  });

  await step('fichier modifié hors éditeur -> bloc « à relire » (< 1 s)', async () => {
    await sleep(300); // laisse le temps à la surveillance de démarrer
    appendFileSync(join(dir, MIXIN), '\n// modifié par un agent\n');
    const ms = await waitFor('review.json « warn »', () => review().nodes['root:mix']?.state === 'warn', 3000);
    assert.ok(ms < 1000, `trop lent : ${ms} ms`);
    assert.deepEqual(review().nodes['root:mix'].files, [MIXIN]);
  });

  await step('enregistré à la main dans VS Code -> pas marqué', async () => {
    await vscode.commands.executeCommand('docia.markRead', { view: 'root', id: 'mix' });
    // On rouvre le fichier : si le schéma a le focus, il n'y a pas d'éditeur actif.
    const editor = await vscode.window.showTextDocument(vscode.Uri.file(join(dir, MIXIN)));
    const doc = editor.document;
    await editor.edit(e => e.insert(new vscode.Position(0, 0), '// à la main\n'));
    await doc.save();
    await sleep(800);
    assert.equal(review().nodes['root:mix']?.state, 'ok');
  });

  await step('carte modifiée sur disque -> rechargée', async () => {
    const path = join(dir, '.docia', 'levels', 'root.json');
    const root = JSON.parse(readFileSync(path, 'utf8'));
    root.nodes.mix.role = 'Rôle changé par le test.';
    writeFileSync(path, JSON.stringify(root));
    await sleep(600);
    // Le panneau suit le même projet : la commande « Marquer relu » doit toujours marcher sur la carte rechargée.
    await vscode.commands.executeCommand('docia.markRead', { view: 'root', id: 'tree' });
    assert.equal(review().nodes['root:tree']?.state, 'ok');
  });

  await exports.runTests(dir, ext.exports);
  await exports.runChanges(dir, review);
};

// Tests de l'IA : confirmation avant de lancer une commande nouvelle, résultats notés, plus de question ensuite.
exports.runTests = async function runTests(dir, api) {
  const results = () => { try { return JSON.parse(readFileSync(join(dir, '.docia', 'results.json'), 'utf8')).results; } catch { return {}; } };
  const def = (id, run) => ({ id, block: 'root:mix', kind: 'fiabilite', title: id, run });
  const ask = [];
  const confirm = async cmds => { ask.push(...cmds); return true; };

  await step('tests : refus -> rien n’est lancé', async () => {
    writeFileSync(join(dir, '.docia', 'tests.json'), JSON.stringify({ tests: [def('ok', 'node -e "process.exit(0)"'), def('ko', 'node -e "process.exit(1)"')] }));
    await sleep(700); // la surveillance recharge la carte
    assert.equal(await api.runTests(undefined, async () => false), null);
    assert.deepEqual(results(), {});
  });

  await step('tests : accepté -> réussi et échec notés', async () => {
    const r = await api.runTests(undefined, confirm);
    assert.deepEqual(r, { pass: 1, bad: 1 });
    assert.equal(ask.length, 2);
    assert.deepEqual([results().ok?.state, results().ko?.state], ['pass', 'fail']);
  });

  await step('tests : même commandes -> plus de question', async () => {
    const before = ask.length;
    await api.runTests({ view: 'root', id: 'mix' }, confirm);
    assert.equal(ask.length, before);
  });
};

// Modifications de l'IA : boutons au-dessus du code, accepter un morceau puis le reste.
exports.runChanges = async function runChanges(dir, review) {
  const rel = 'src/main/java/fr/commandbrine/wildgenes/wildgenes/world/ModConfiguredFeatures.java';
  const path = join(dir, rel);
  const uri = vscode.Uri.file(path);
  const lenses = async () => (await vscode.commands.executeCommand('vscode.executeCodeLensProvider', uri)) || [];
  const titles = async () => (await lenses()).map(l => l.command?.title || '');

  await step('lignes de l’IA : boutons « Accepter » par morceau', async () => {
    const text = readFileSync(path, 'utf8').split('\n');
    text.splice(5, 0, '// ajouté par l’agent');
    text.push('// aussi ajouté à la fin');
    writeFileSync(path, text.join('\n'));
    await waitFor('bloc « à relire »', () => review().nodes['root:tree']?.state === 'warn', 3000);
    await vscode.window.showTextDocument(uri);
    let t = [];
    for (let i = 0; i < 40 && !t.some(x => x.includes('2 modification(s)')); i++) { t = await titles(); await sleep(100); }
    assert.ok(t.some(x => x.includes('2 modification(s) de l\'IA à vérifier')), t.join(' | '));
    assert.equal(t.filter(x => x.includes('Accepter (1 ligne(s) ajoutée(s))')).length, 2, t.join(' | '));
  });

  await step('accepter un morceau, puis tout : bloc relu', async () => {
    const one = (await lenses()).find(l => l.command?.command === 'docia.acceptHunk');
    await vscode.commands.executeCommand('docia.acceptHunk', ...one.command.arguments);
    const t = await titles();
    assert.ok(t.some(x => x.includes('1 modification(s)')), t.join(' | '));
    assert.equal(review().nodes['root:tree']?.state, 'warn');
    await vscode.commands.executeCommand('docia.acceptFile', rel);
    // La surveillance des fichiers arrive en différé : on attend que l'état se stabilise.
    await waitFor('bloc relu', () => review().nodes['root:tree']?.state === 'ok', 3000);
    let left = await titles();
    for (let i = 0; i < 30 && left.length; i++) { await sleep(100); left = await titles(); }
    assert.deepEqual(left, []);
  });
};
