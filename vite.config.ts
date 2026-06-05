import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// On GitHub Pages the app is served from /tsa-app/; local dev stays at /.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/tsa-app/' : '/',
  plugins: [react()],
  server: {
    host: true, // expose on LAN so phones can test the PWA
  },
}))
