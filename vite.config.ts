import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 5173;
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  '';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envPrefix: ['VITE_', 'REACT_APP_', 'API_'],
  define: {
    __INJECTED_API_BASE_URL__: JSON.stringify(apiBaseUrl),
  },
  server: {
    host,
    port,
    strictPort: false,
  },
  preview: {
    host,
    port,
    strictPort: false,
  },
});
