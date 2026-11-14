/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // PWA: manifiesto para instalarla y service worker que guarda la
    // estructura de la app. Las llamadas al backend nunca se guardan en cache:
    // saldo, catalogo y pagos siempre se consultan en linea.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'GestoPago',
        short_name: 'GestoPago',
        description: 'Recargas y pagos de servicios con GestoPago',
        lang: 'es-MX',
        start_url: '/',
        display: 'standalone',
        background_color: '#111317',
        theme_color: '#111317',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg}'],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
})
