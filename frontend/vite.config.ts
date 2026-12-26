import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envDir: '..',
  plugins: [react()],
  server: { host: true, allowedHosts: true, strictPort: false, port: 5173 },
  test: { environment: 'jsdom', globals: true }
});
