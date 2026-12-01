import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

// Two pages from one build:
//   /           club homepage (index.html)
//   /passport/  the Balkan Passport app (passport/index.html, hash routes)
// A relative base works on the custom domain and under a GitHub Pages
// repository subpath alike. Override with VITE_BASE if needed.
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'index.html'),
        passport: resolve(__dirname, 'passport/index.html'),
      },
    },
  },
});
