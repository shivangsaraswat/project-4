import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from "path"

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
      include: ['fabric']
    },
    define: {
      global: 'globalThis',
    },
    build: {
      commonjsOptions: {
        include: [/fabric/, /node_modules/]
      }
    },
    server: {
      proxy: {
        '/api': 'http://localhost:5050'
      }
    }
});
