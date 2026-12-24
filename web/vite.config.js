import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const port = Number(process.env.PORT)
const apiPort = /^\d+$/.test(process.env.PORT) && port >= 1 && port <= 65535 ? port : 3000
const proxy = { '^/api(?:/|$)': 'http://127.0.0.1:' + apiPort }

export default defineConfig({
  plugins: [vue()],
  server: { proxy },
  preview: { proxy },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
