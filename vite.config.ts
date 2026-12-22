import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base ensures GitHub Pages subpath deployments work cleanly.
export default defineConfig({
  base: './',
  plugins: [react()],
});
