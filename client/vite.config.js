import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const adminBuild = mode === 'admin';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true
        },
        '/health': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true
        }
      }
    },
    build: {
      outDir: adminBuild ? 'dist-admin' : 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: resolve(projectDir, adminBuild ? 'admin.html' : 'index.html')
      }
    }
  };
});
