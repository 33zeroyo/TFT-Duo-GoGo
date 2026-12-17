import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/TFT-Duo-GoGo/',
  plugins: [react()],
  server: {
    allowedHosts: [
      'a29994da-50f5-42d6-8ff8-8c2a2b2a2872--5173.northcentralus.adcproxy.io'
    ]
  }
})
