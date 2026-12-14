import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// https://vitejs.dev/config/
export default defineConfig(function (_a) {
    var mode = _a.mode;
    var env = loadEnv(mode, process.cwd(), '');
    return {
        define: {
            'process.env.FRONTEND_URL': JSON.stringify(env.FRONTEND_URL),
            'process.env.BACKEND_URL': JSON.stringify(env.BACKEND_URL)
        },
        plugins: [react()],
        // Port 3000 matches the backend CORS default and the Auth0 allowed origins
        server: {
            port: 3000,
            strictPort: true,
            // Same-origin API in development: /api/* -> SnippetService, so the browser
            // never sends a CORS preflight. nginx plays this role once deployed.
            proxy: {
                '/api': {
                    target: env.API_PROXY_TARGET || 'http://localhost:8082',
                    changeOrigin: true,
                    rewrite: function (path) { return path.replace(/^\/api/, ''); },
                    configure: function (proxy) {
                        proxy.on('proxyReq', function (proxyReq) { return proxyReq.removeHeader('origin'); });
                    },
                },
            },
        },
    };
});
