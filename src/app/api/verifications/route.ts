import type { NextRequest } from 'next/server';
import { proxyJsonToBackend } from '@/lib/bff/backend-client';

const ALLOWED_QUERY_KEYS = ['page', 'limit', 'status', 'risk'] as const;

export async function GET(request: NextRequest) {
  const params = new URLSearchParams();
  for (const key of ALLOWED_QUERY_KEYS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value && value.trim().length > 0) {
      params.set(key, value.trim());
    }
  }

  const query = params.toString();
  const backendPath = query ? `/verifications?${query}` : '/verifications';
  return proxyJsonToBackend(backendPath);
}
