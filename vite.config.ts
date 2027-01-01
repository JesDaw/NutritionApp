import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.NUTRITION_BASE ?? '/',
  plugins: [
    react(),
    VitePWA({
      injectRegister: false,
      registerType: 'prompt',
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,png,wasm}'],
      },
      manifest: {
        name: 'Personal Nutrition Manager',
        short_name: 'Nutrition',
        description: 'Local-first personal nutrition manager',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#f5f6ef',
        background_color: '#f5f6ef',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
