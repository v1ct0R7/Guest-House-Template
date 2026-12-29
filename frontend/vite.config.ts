import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { site } from './src/config/site';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const pwa = VitePWA({
  // A new version waits until the app is reopened, so a form being filled in is never reloaded.
  // API responses are never cached: prices, availability and orders always come from the server.
  registerType: 'prompt',
  injectRegister: 'script-defer',
  manifest: {
    id: '/',
    name: site.name,
    short_name: site.name,
    description: `Book your stay at ${site.name}.`,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0d1b2e',
    theme_color: '#0d1b2e',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg}', 'assets/*-latin-*.woff2'],
    navigateFallbackDenylist: [/^\/admin(\/|$)/, /^\/api\//],
    clientsClaim: true,
    cleanupOutdatedCaches: true,
    runtimeCaching: [{
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/Picture/'),
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'photos', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 } }
    }]
  }
});

export default defineConfig({
  envDir: '..',
  plugins: [react(), tailwindcss(), pwa],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: true, allowedHosts: true, strictPort: false, port: 5173 },
  test: { environment: 'jsdom', globals: true }
});
