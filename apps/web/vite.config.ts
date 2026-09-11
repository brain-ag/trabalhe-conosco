import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const appDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(appDir, '../..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspaceRoot, '');
  const apiBaseUrl = env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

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
      port: 5173
    }
  };
});
