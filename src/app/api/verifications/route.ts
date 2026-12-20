import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { buildApiError, proxyJsonToBackend } from '@/lib/bff/backend-client';

const ALLOWED_QUERY_KEYS = ['page', 'limit', 'status', 'risk'] as const;

const createVerificationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'O título deve ter pelo menos 3 caracteres.')
    .max(200, 'O título deve ter no máximo 200 caracteres.'),
  text: z
    .string()
    .trim()
    .min(20, 'O texto para apuração deve ter pelo menos 20 caracteres.')
    .max(50000, 'O texto para apuração deve ter no máximo 50.000 caracteres.'),
});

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

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'Payload JSON inválido.',
        '/verifications',
      ),
      { status: 400 },
    );
  }

  const parsed = createVerificationSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? 'Dados inválidos para verificação.';
    return NextResponse.json(
      buildApiError(400, 'Bad Request', message, '/verifications'),
      { status: 400 },
    );
  }

  return proxyJsonToBackend('/verifications', {
    method: 'POST',
    body: parsed.data,
  });
}
