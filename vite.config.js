import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Served from a GitHub Pages *project* site: https://<user>.github.io/macrobuddy/
// So production assets live under /macrobuddy/. Dev/preview stays at root '/'
// (keeps the local server and tooling simple).
export default defineConfig(({ command }) => {
  const base = command === 'build' ? '/macrobuddy/' : '/'

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'MacroBuddy',
          short_name: 'MacroBuddy',
          description: 'Fast, on-device calorie & macro logging.',
          theme_color: '#16a34a',
          background_color: '#0b1220',
          display: 'standalone',
          orientation: 'portrait',
          // start_url/scope must match the deploy base or install/SW scope breaks.
          start_url: base,
          scope: base,
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
  }
})
