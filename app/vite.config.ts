import { execSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Versão mostrada em Configurações: commit e data do build (para conferir se o aparelho está atualizado).
function versao() {
  let commit = process.env.GITHUB_SHA?.slice(0, 7)
  try {
    commit ??= execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    commit = 'local'
  }
  const data = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
  return `${commit} · ${data}`
}

// https://vite.dev/config/
export default defineConfig({
  define: { __VERSAO__: JSON.stringify(versao()) },
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a versão nova espera o app ir para o segundo plano ou o toque em "Atualizar" (src/atualizacao.ts).
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Finanças',
        short_name: 'Finanças',
        description: 'Controle das finanças da família',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#4b5157',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Inclui a fonte (Poppins) e os ícones, para o app abrir completo sem internet.
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
        // Telas de abertura: o iPhone guarda sozinho ao instalar; não precisam ocupar o cache offline.
        globIgnores: ['splash/**'],
        // Rotas do login do Firebase são servidas pelo proxy do Caddy, não pelo app.
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
})
