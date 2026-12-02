import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' 讓同一份 build 能放在 GitHub Pages 子路徑，也能被 Capacitor 包進 App。
export default defineConfig({
  base: './',
  plugins: [react()],
});
