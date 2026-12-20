const DEFAULT_BACKEND_API_URL = 'http://localhost:3000';

export function getBackendApiUrl(): string {
  const raw = process.env.BACKEND_API_URL?.trim() || DEFAULT_BACKEND_API_URL;
  return raw.replace(/\/+$/, '');
}
