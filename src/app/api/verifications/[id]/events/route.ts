import { NextResponse } from 'next/server';
import {
  buildApiError,
  fetchBackendRaw,
  normalizeBackendError,
} from '@/lib/bff/backend-client';
import { clearSessionCookie } from '@/lib/bff/session';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const backendPath = `/verifications/${encodeURIComponent(id)}/events`;

  const result = await fetchBackendRaw(backendPath, {
    headers: { Accept: 'text/event-stream' },
    signal: request.signal,
  });

  if ('error' in result) {
    const response = NextResponse.json(result.error, {
      status: result.error.statusCode,
    });
    if (result.error.statusCode === 401) {
      clearSessionCookie(response);
    }
    return response;
  }

  const { response: upstream } = result;

  if (!upstream.ok) {
    let payload: unknown = null;
    try {
      payload = await upstream.json();
    } catch {
      payload = null;
    }
    const normalized = normalizeBackendError(
      upstream.status,
      payload,
      backendPath,
    );
    const response = NextResponse.json(normalized, { status: upstream.status });
    if (upstream.status === 401) {
      clearSessionCookie(response);
    }
    return response;
  }

  if (!upstream.body) {
    return NextResponse.json(
      buildApiError(
        502,
        'Bad Gateway',
        'Stream de eventos indisponível no servidor.',
        backendPath,
      ),
      { status: 502 },
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
