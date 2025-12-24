import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname ?? process.cwd(), 'index.html'),
        popup: resolve(__dirname ?? process.cwd(), 'src/storage/popup.html')
      },
      output: {
        entryFileNames: "assets/[name].js", // js 输出到 assets
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name].[ext]",
      },
    },
    outDir: 'dist',
    emptyOutDir: true
  },
  base: './' // 使用相对路径
})
