import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const appDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(appDir, '../..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspaceRoot, '');
  // Same-origin relative base + proxy avoids CORS when Vite is opened via
  // Network/WSL IP (e.g. http://172.x.x.x:5173) instead of localhost.
  const apiBaseUrl = env.VITE_API_BASE_URL ?? '/api/v1';
  const apiProxyTarget = env.API_PROXY_TARGET ?? 'http://127.0.0.1:3000';

  return {
    envDir: workspaceRoot,
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl)
    },
    plugins: [
      react({
        jsxImportSource: '@emotion/react'
      })
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true
        }
      }
    }
  };
});
