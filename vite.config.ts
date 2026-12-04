import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import netlify from '@netlify/vite-plugin'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    netlify(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Ninho Baby — enxoval do bebê',
        short_name: 'Ninho Baby',
        description: 'Enxoval inteligente, guarda-roupa do bebê e lista de presentes compartilhada.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fbf8f4',
        theme_color: '#81b29a',
        lang: 'pt-BR',
        categories: ['lifestyle', 'productivity', 'shopping'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Adicionar peça', url: '/guarda-roupa?add=1' },
          { name: 'Enxoval', url: '/enxoval' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/sobre/],
        globIgnores: ['sobre/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/lists/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'gift-lists', networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
})
