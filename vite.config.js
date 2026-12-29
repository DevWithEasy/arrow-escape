import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  // React must be a singleton. If two copies end up in one page the renderer
  // comes from one and the hooks read the dispatcher of the other, which is
  // null - the player sees "Cannot read properties of null (reading 'useRef')"
  // and nothing in the console explains why. Deduping makes that impossible
  // even when a transitive dependency asks for its own copy.
  resolve: {
    dedupe: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifestFilename: 'manifest.json',
      includeAssets: ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Arrow Escape — Puzzle Escape',
        short_name: 'Arrow Escape',
        description: 'Untangle the maze and free every arrow.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        // Keep in sync with src/styles/tokens.css (--surface-canvas / --accent).
        background_color: '#f8fafc',
        theme_color: '#4338ca',
        categories: ['games', 'puzzle'],
        icons: [
          { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: `${base}icons/icon.svg`, sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{js,css,html,json,png,svg,webmanifest}'],
        // Social preview assets are for crawlers, not players. Precaching a
        // 220 kB Open Graph image would more than double the offline payload.
        globIgnores: ['social/**'],
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    // Vite already sends `no-cache`, but an intermediate cache that ignores it
    // can serve one stale module next to a fresh one. Because every source file
    // is its own request in development, that splits the React module graph in
    // two and the player sees "Cannot read properties of null (reading
    // 'useState')". `no-store` makes a mixed graph impossible.
    headers: { 'Cache-Control': 'no-store' },
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
})
