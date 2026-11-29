// Page d'aperçu du panneau hors de VS Code : variables de couleur du thème sombre par défaut.
import { pathToFileURL } from 'node:url';

const THEME = {
  'font-family': 'Segoe UI, sans-serif', 'font-size': '13px', 'editor-font-family': 'Consolas, monospace',
  foreground: '#cccccc', descriptionForeground: '#9d9d9d', 'editor-background': '#1f1f1f', 'sideBar-background': '#181818',
  'editorWidget-background': '#202020', 'panel-border': '#2b2b2b', focusBorder: '#0078d4', 'textLink-foreground': '#4daafc',
  'button-background': '#0078d4', 'button-foreground': '#ffffff', 'button-hoverBackground': '#026ec1',
  'button-secondaryBackground': '#313131', 'button-secondaryForeground': '#cccccc',
  'editorWarning-foreground': '#cca700', 'editorError-foreground': '#f85149',
};

export function previewHtml(dist) {
  const vars = Object.entries(THEME).map(([k, v]) => `--vscode-${k}: ${v};`).join(' ');
  const url = name => pathToFileURL(`${dist}/${name}`).href;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<style>:root { ${vars} }</style><link rel="stylesheet" href="${url('webview.css')}"></head>
<body><div id="root"></div><script src="${url('webview.js')}"></script></body></html>`;
}
