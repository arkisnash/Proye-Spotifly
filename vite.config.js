import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// base './' permite desplegar en cualquier carpeta; la app usa rutas con hash (#/explorar)
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  // [IA] inicio ia/2026-12-18_arkisnash_integracion-backend-reproductor.md
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  // [IA] fin
});
