import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeBackendError,
  proxyJsonToBackend,
} from '@/lib/bff/backend-client';
import { SESSION_COOKIE_NAME } from '@/lib/bff/session';

const mockGetSessionToken = vi.fn<() => Promise<string | null>>();

vi.mock('@/lib/bff/session', async () => {
  const actual = await vi.importActual<typeof import('@/lib/bff/session')>(
    '@/lib/bff/session',
  );
  return {
    ...actual,
    getSessionToken: () => mockGetSessionToken(),
  };
});

describe('normalizeBackendError', () => {
  it('preserves standard HttpExceptionFilter payloads (403, 409, 503 with details)', () => {
    const forbidden = normalizeBackendError(
      403,
      {
        statusCode: 403,
        error: 'Forbidden',
        message: 'Verifications with HIGH legal risk require EDITOR approval',
        timestamp: '2026-12-19T21:00:00.000Z',
        path: '/verifications/uuid/review',
      },
      '/verifications/uuid/review',
    );

    expect(forbidden).toEqual({
      statusCode: 403,
      error: 'Forbidden',
      message: 'Verifications with HIGH legal risk require EDITOR approval',
      timestamp: '2026-12-19T21:00:00.000Z',
      path: '/verifications/uuid/review',
    });

    const unavailable = normalizeBackendError(
      503,
      {
        statusCode: 503,
        error: 'Service Unavailable',
        message: 'Health check failed',
        details: { checks: { postgres: 'down', redis: 'up' } },
        timestamp: '2026-12-19T21:00:00.000Z',
        path: '/health',
      },
      '/health',
    );

    expect(unavailable.details).toEqual({
      checks: { postgres: 'down', redis: 'up' },
    });
  });

  it('joins array validation messages and falls back on non-object payloads', () => {
    const validation = normalizeBackendError(
      400,
      { message: ['title muito curto', 'text obrigatório'], error: 'Bad Request' },
      '/verifications',
    );
    expect(validation.statusCode).toBe(400);
    expect(validation.message).toBe('title muito curto; text obrigatório');

    const raw = normalizeBackendError(500, null, '/verifications');
    expect(raw.statusCode).toBe(500);
    expect(raw.message).toBe('Erro ao processar requisição no servidor.');
  });
});

describe('proxyJsonToBackend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockGetSessionToken.mockReset();
  });

  it('returns 401 and clears session cookie when auth is required and no token exists', async () => {
    mockGetSessionToken.mockResolvedValueOnce(null);

    const response = await proxyJsonToBackend('/auth/me');
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.statusCode).toBe(401);
    expect(response.cookies.get(SESSION_COOKIE_NAME)?.value).toBe('');
  });

  it('injects Authorization Bearer header and clears session cookie when backend returns 401', async () => {
    mockGetSessionToken.mockResolvedValueOnce('expired-jwt');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Token expired',
          timestamp: '2026-12-19T21:00:00.000Z',
          path: '/auth/me',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const response = await proxyJsonToBackend('/auth/me');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer expired-jwt');
    expect(response.status).toBe(401);
    expect(response.cookies.get(SESSION_COOKIE_NAME)?.value).toBe('');
  });

  it('preserves 409 Conflict without clearing the session cookie', async () => {
    mockGetSessionToken.mockResolvedValueOnce('valid-jwt');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 409,
          error: 'Conflict',
          message: 'Verification is already APPROVED',
          timestamp: '2026-12-19T21:00:00.000Z',
          path: '/verifications/123/review',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const response = await proxyJsonToBackend('/verifications/123/review', {
      method: 'POST',
      body: { action: 'APPROVED', comment: '' },
    });

    expect(response.status).toBe(409);
    expect(response.cookies.get(SESSION_COOKIE_NAME)).toBeUndefined();
  });

  it('returns 503 Service Unavailable with PT-BR message when backend is unreachable', async () => {
    mockGetSessionToken.mockResolvedValueOnce('valid-jwt');
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new TypeError('fetch failed'),
    );

    const response = await proxyJsonToBackend('/verifications');
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.statusCode).toBe(503);
    expect(body.message).toBe(
      'Serviço de apuração temporariamente indisponível.',
    );
  });
});
