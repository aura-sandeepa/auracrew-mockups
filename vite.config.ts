import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages serves the site from /<repo name>/. Everywhere else it is '/'.
  base: process.env.BASE_PATH ?? '/',
  // Pages has no rewrites: its 404 page is the app, so a link to any screen still opens.
  plugins: [react(), tailwindcss(), { name: 'spa-404', closeBundle() { copyFileSync('dist/index.html', 'dist/404.html'); } }],
  server: { port: 5177, strictPort: true },
});
