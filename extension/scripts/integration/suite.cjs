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
    const doc = vscode.window.activeTextEditor.document;
    await vscode.window.activeTextEditor.edit(e => e.insert(new vscode.Position(0, 0), '// à la main\n'));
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
};
