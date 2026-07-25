import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend /api/* va /socket.io ni dev serverga proxy qiladi (agar backend ishlab tursa)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:4100', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:4100', ws: true, changeOrigin: true },
    },
  },
});
