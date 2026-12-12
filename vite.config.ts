import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

function buildCommit() {
  try {
    const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return /^[a-f0-9]{40}$/.test(revision) ? revision : null
  } catch {
    return null
  }
}

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages'
  const base = pages ? '/BeChat/' : '/'
  return {
    base,
    define: {
      __BECHAT_COMMIT__: JSON.stringify(buildCommit()),
      __BECHAT_FRAGMENT_ROUTES__: JSON.stringify(pages),
    },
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
                  "default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'",
              },
              injectTo: 'head-prepend',
            },
          ],
        },
      },
      VitePWA({
        scope: base,
        injectRegister: false,
        registerType: 'prompt',
        manifest: {
          id: base,
          name: 'BeChat',
          short_name: 'BeChat',
          description: 'Our little universe. A local prototype.',
          lang: 'en',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#fff5f6',
          theme_color: '#fff5f6',
          icons: [
            {
              src: 'icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/maskable-512.png',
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
          navigateFallbackAllowlist: pages
            ? [/^\/BeChat\/(?:\?.*)?$/]
            : [/^\/(?:chat|universe|calls|settings|auth-demo)?\/?(?:\?.*)?$/],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  }
})
