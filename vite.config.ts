import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // Every process.env.X used by src/ must be defined here, or the browser fails on `process`.
    // The Cypress test credentials are always empty in the bundle, so they are never published.
    define: {
      'process.env.FRONTEND_URL': JSON.stringify(env.FRONTEND_URL ?? ''),
      'process.env.BACKEND_URL': JSON.stringify(env.BACKEND_URL ?? ''),
      'process.env.AUTH0_USERNAME': JSON.stringify(''),
      'process.env.AUTH0_PASSWORD': JSON.stringify(''),
    },
    plugins: [react()],
    // Port 3000 matches the backend CORS default and the Auth0 allowed origins
    server: {
      port: 3000,
      strictPort: true,
      // Same-origin API in development: /api/* -> SnippetService, so the browser
      // never sends a CORS preflight. nginx plays this role once deployed.
      proxy: {
        '/ws': {
          target: env.API_PROXY_TARGET || 'http://localhost:8082',
          ws: true,
          changeOrigin: true,
        },
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:8082',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
          },
        },
      },
    },
  }
})
