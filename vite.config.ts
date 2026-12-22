import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // 相对路径：放在 GitHub Pages 子目录、家里的 NAS 或根域名下都能直接用
  base: './',
  // 最老支持到 iOS 16.4 的 Safari
  build: { target: ['safari16.4', 'chrome111'] },
  plugins: [
    svelte(),
    VitePWA({
      // 新版本在后台下载好，下次启动才生效，绝不在孩子玩到一半时刷新页面
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: 'piggy-box',
        name: '小猪盒子',
        short_name: '小猪盒子',
        description: '给小朋友玩的小游戏合集',
        lang: 'zh-CN',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'any',
        background_color: '#bfe6f5',
        theme_color: '#bfe6f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 所有资源（含将来的录音）都预先缓存，装好后断网可玩
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,mp3,m4a}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
