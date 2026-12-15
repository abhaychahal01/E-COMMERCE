import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: frontendDir,
  envDir: path.resolve(frontendDir, '..'),
  publicDir: path.join(frontendDir, 'public'),
  build: { outDir: path.resolve(frontendDir, '..', 'dist'), emptyOutDir: true },
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/mcp': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
    },
  },
});
