// « docia raccourci » : icône sur le bureau et dans le menu Démarrer (Windows) qui ouvre l'app sans terminal.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { HOME } from './app.mjs';
import { ROOT } from './project.mjs';

// [[iconPixels]]
// Icône 64×64 : carré bleu arrondi, trois blocs blancs reliés (une petite carte).
function iconPixels(S = 64) {
  const px = Buffer.alloc(S * S * 4);
  const set = (x, y, [r, g, b, a]) => { const i = (y * S + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a; };
  const blue = [24, 95, 165, 255], white = [255, 255, 255, 255];
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c); };
  // Fond arrondi (rayon 12).
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cx = Math.min(Math.max(x, 12), S - 13), cy = Math.min(Math.max(y, 12), S - 13);
    if ((x - cx) ** 2 + (y - cy) ** 2 <= 144) set(x, y, blue);
  }
  rect(10, 14, 18, 12, white); rect(36, 14, 18, 12, white); rect(23, 40, 18, 12, white);
  rect(28, 19, 8, 2, white); rect(31, 26, 2, 14, white);
  return px;
}

// [[png]]
// PNG minimal (RGBA, sans compression de filtre) puis ICO qui l'embarque.
function png(px, S = 64) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(S * (S * 4 + 1));
  for (let y = 0; y < S; y++) px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// [[ico]]
function ico(pngData, S = 64) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = S; head[7] = S; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(pngData.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, pngData]);
}

// [[makeShortcuts]]
export function makeShortcuts() {
  if (process.platform !== 'win32') throw new Error('raccourci : seulement sous Windows pour l\'instant (sinon : docia app)');
  mkdirSync(HOME, { recursive: true });
  const icon = join(HOME, 'docia.ico');
  writeFileSync(icon, ico(png(iconPixels())));
  // Lanceur caché : wscript lance node sans fenêtre de terminal.
  const vbs = join(HOME, 'docia-app.vbs');
  const cmd = `"${process.execPath}" "${join(ROOT, 'tools', 'docia.mjs')}" app`;
  writeFileSync(vbs, `CreateObject("WScript.Shell").Run "${cmd.replace(/"/g, '""')}", 0, False\r\n`, 'latin1');
  const ps = `
$s = New-Object -ComObject WScript.Shell
foreach ($dir in @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'))) {
  $l = $s.CreateShortcut((Join-Path $dir 'Lecteur de code.lnk'))
  $l.TargetPath = "$env:SystemRoot\\System32\\wscript.exe"
  $l.Arguments = '"${vbs}"'
  $l.IconLocation = '${icon}'
  $l.Description = 'Lecteur de code : cartes de projets construites par Claude'
  $l.Save()
  Write-Output $l.FullName
}`;
  const r = spawnSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr.trim() || 'création du raccourci impossible');
  return r.stdout.trim().split(/\r?\n/);
}
