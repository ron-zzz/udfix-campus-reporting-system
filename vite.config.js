import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // A fixed port: saved sign-ins live per address, so a silent move to 5174 would sign everyone out.
    port: 5173,
    strictPort: true,
    proxy: {
      // Forwards AI-assessment calls to the local Express API (see server.js), which uses
      // the NLP service for text and, optionally, Gemini for photos.
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
