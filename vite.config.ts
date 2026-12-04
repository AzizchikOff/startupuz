import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/vite';

const backend = 'http://127.0.0.1:8000';
export default defineConfig({
  plugins: [tailwind()],
  server: { host: '127.0.0.1', proxy: { '/api': backend } },
  preview: { host: '127.0.0.1', proxy: { '/api': backend } },
});
