import { proxyJsonToBackend } from '@/lib/bff/backend-client';

export async function GET() {
  return proxyJsonToBackend('/health', { requireAuth: false });
}
