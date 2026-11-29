// Configuration Vite du front React : Tailwind, alias « @ », accès à ../core, relais vers server.py en dev.
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Serveur Python pendant le développement (npm run dev) : DOCIA_API=http://127.0.0.1:5174
const api = process.env.DOCIA_API || 'http://127.0.0.1:5174';

// [[config]]
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@core': path.resolve(import.meta.dirname, '../core'),
    },
  },
  server: {
    fs: { allow: ['..'] },
    proxy: { '/api': api, '/code': api, '/list': api },
  },
  // ELK pèse lourd (moteur de mise en page complet) : avertissement de taille relevé.
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 3000 },
});
