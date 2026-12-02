import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
// https://vitejs.dev/config/
export default defineConfig({
  // The Android host serves index.html under /assets/ through WebViewAssetLoader.
  // Relative generated URLs resolve inside that local asset namespace.
  base: './',
  plugins: [
    uni(),
  ],
  build: {
    target: 'es2017',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/joyesim-android.js',
        assetFileNames: 'assets/[name][extname]'
      }
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 使用新的API，避免legacy JS API警告
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api'],
        // 确保使用现代API
        legacyJsApi: false
      }
    }
  }
})
