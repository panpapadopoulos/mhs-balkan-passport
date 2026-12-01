import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The app uses hash-based navigation (#/passport/greek), so a relative base
// works under any GitHub Pages repository subpath (https://<user>.github.io/<repo>/)
// without knowing the repository name. Override with VITE_BASE if needed.
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
