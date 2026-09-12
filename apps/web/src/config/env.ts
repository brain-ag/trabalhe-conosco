/** Relative default — Vite proxies `/api` to the Nest API in local dev. */
const DEFAULT_API_BASE_URL = '/api/v1';

declare const __API_BASE_URL__: string | undefined;

export const API_BASE_URL = resolveApiBaseUrl();

function resolveApiBaseUrl(): string {
  if (typeof __API_BASE_URL__ === 'string' && __API_BASE_URL__.length > 0) {
    return __API_BASE_URL__;
  }

  if (
    typeof process !== 'undefined' &&
    typeof process.env.VITE_API_BASE_URL === 'string' &&
    process.env.VITE_API_BASE_URL.length > 0
  ) {
    return process.env.VITE_API_BASE_URL;
  }

  return DEFAULT_API_BASE_URL;
}
