import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'bechat-static-csp',
      apply: 'build',
      transformIndexHtml: {
        order: 'pre',
        handler: () => [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content:
                "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'",
            },
            injectTo: 'head-prepend',
          },
        ],
      },
    },
    VitePWA({
      injectRegister: false,
      registerType: 'prompt',
      manifest: {
        id: '/',
        name: 'BeChat',
        short_name: 'BeChat',
        description: 'Our little universe. A local prototype.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#fff5f6',
        theme_color: '#fff5f6',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        globPatterns: [
          'index.html',
          'manifest.webmanifest',
          'brand.svg',
          'icons/*.png',
          'demo/*.webp',
          'assets/*.{js,css,woff2}',
        ],
        navigateFallback: 'index.html',
        navigateFallbackAllowlist: [
          /^\/(?:chat|universe|calls|settings)?\/?(?:\?.*)?$/,
        ],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
