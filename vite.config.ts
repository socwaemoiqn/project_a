import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Dùng URL tương đối để dist/ chạy được cả trong WebView2 (virtual host) và Capacitor.
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', chunkSizeWarningLimit: 1000 },
});
