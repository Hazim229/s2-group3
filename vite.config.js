// Feature: Base · Vite and the installable app (PWA)
// Owner: 2419247
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new deploy is picked up by itself the next time the app is opened.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'CampusEats',
        short_name: 'CampusEats',
        description: 'Order food from the mahallah cafes at IIUM.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#00685e',
        background_color: '#f7f8fa',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The whole app is saved on the device, so every page opens without internet.
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        navigateFallback: '/index.html',
        // Firebase's own pages (Google sign-in uses /__/auth) must always come from the internet.
        navigateFallbackDenylist: [/^\/__\//],
        cleanupOutdatedCaches: true,

        // Each member adds the route for their own feature in their own block.
        // Firestore data (shops, orders, favourites, chats...) does not pass through here:
        // it is kept on the device by persistentLocalCache in src/firebase.js.
        runtimeCaching: [
          // ── Base and Favourites · owner 2419247 ──
          // 2419247: photos of shops and menu items, kept for 30 days.
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },

          // ── Order Chat · owner 2410509 ──

          // ── Promotions · owner 2417219 ──

          // ── Ratings and Reviews · owner 2416443 ──

          // ── Opening Hours and Sold Out · owner 2410687 ──
        ],
      },
    }),
  ],
})
