import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { site } from './src/config/site';

const pwa = VitePWA({
  // A new version waits until the app is reopened, so a form being filled in is never reloaded.
  // API responses are never cached: prices, availability and orders always come from the server.
  registerType: 'prompt',
  injectRegister: 'script-defer',
  manifest: {
    name: `${site.name} Admin`,
    short_name: `${site.initials} Admin`,
    description: `Reservations and orders for ${site.name}.`,
    display: 'standalone',
    background_color: '#f5f7f4',
    theme_color: '#f5f7f4',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg}'],
    navigateFallbackDenylist: [/^\/api\//],
    clientsClaim: true,
    cleanupOutdatedCaches: true
  }
});

export default defineConfig({
  plugins: [react(), pwa],
  server: { host: true, allowedHosts: true, strictPort: false, port: 5174 },
  test: { environment: 'jsdom', globals: true }
});
