import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

const adminIndex = (): Plugin => ({
  name: 'admin-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const path = (req.url || '/').split('?')[0];
      if (path === '/' || path === '/index.html' || path === '/admin' || path.startsWith('/admin/')) {
        req.url = '/admin.html';
      }
      next();
    });
  }
});

export default defineConfig({
  plugins: [react(), adminIndex()],
  base: './',
  build: {
    outDir: 'dist-admin',
    rollupOptions: {
      input: resolve(__dirname, 'admin.html')
    }
  },
  server: {
    port: 3001,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
});
