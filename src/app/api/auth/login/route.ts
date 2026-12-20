import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildApiError,
  fetchBackendRaw,
  normalizeBackendError,
} from '@/lib/bff/backend-client';
import { attachSessionCookie } from '@/lib/bff/session';
import type { BackendLoginResponse, BffLoginResponse } from '@/lib/types/api';

const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      buildApiError(400, 'Bad Request', 'Payload JSON inválido.', '/auth/login'),
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? 'Credenciais inválidas.';
    return NextResponse.json(
      buildApiError(400, 'Bad Request', firstMessage, '/auth/login'),
      { status: 400 },
    );
  }

  const result = await fetchBackendRaw('/auth/login', {
    method: 'POST',
    body: parsed.data,
    requireAuth: false,
  });

  if ('error' in result) {
    return NextResponse.json(result.error, { status: result.error.statusCode });
  }

  const { response: upstream } = result;
  let payload: unknown = null;
  try {
    payload = await upstream.json();
  } catch {
    payload = null;
  }

  if (!upstream.ok) {
    const normalized = normalizeBackendError(
      upstream.status,
      payload,
      '/auth/login',
    );
    return NextResponse.json(normalized, { status: upstream.status });
  }

  const loginData = payload as BackendLoginResponse;
  if (!loginData?.accessToken || !loginData?.user) {
    return NextResponse.json(
      buildApiError(
        502,
        'Bad Gateway',
        'Resposta de autenticação inesperada do servidor.',
        '/auth/login',
      ),
      { status: 502 },
    );
  }

  const body: BffLoginResponse = { user: loginData.user };
  const response = NextResponse.json(body, { status: 200 });
  return attachSessionCookie(response, loginData.accessToken);
}
