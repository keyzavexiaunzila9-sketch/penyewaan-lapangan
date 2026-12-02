import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Semua request /api dan /uploads diteruskan ke Express (port 3000).
// Karena satu origin, cookie session langsung bekerja tanpa setting CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
});