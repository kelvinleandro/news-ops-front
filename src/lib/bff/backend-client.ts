import { NextResponse } from 'next/server';
import { getBackendApiUrl } from '@/lib/env';
import { clearSessionCookie, getSessionToken } from '@/lib/bff/session';
import type { ApiErrorResponse } from '@/lib/types/api';

const UNAVAILABLE_MESSAGE =
  'Serviço de apuração temporariamente indisponível.';

export function buildApiError(
  statusCode: number,
  error: string,
  message: string,
  path: string,
  details?: Record<string, unknown>,
): ApiErrorResponse {
  return {
    statusCode,
    error,
    message,
    ...(details ? { details } : {}),
    timestamp: new Date().toISOString(),
    path,
  };
}

export function normalizeBackendError(
  statusCode: number,
  payload: unknown,
  path: string,
): ApiErrorResponse {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const rawMessage = record.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.filter((item) => typeof item === 'string').join('; ')
      : typeof rawMessage === 'string' && rawMessage.length > 0
        ? rawMessage
        : 'Erro ao processar requisição no servidor.';

    return {
      statusCode:
        typeof record.statusCode === 'number' ? record.statusCode : statusCode,
      error:
        typeof record.error === 'string' && record.error.length > 0
          ? record.error
          : 'Error',
      message,
      ...(record.details && typeof record.details === 'object'
        ? { details: record.details as Record<string, unknown> }
        : {}),
      timestamp:
        typeof record.timestamp === 'string'
          ? record.timestamp
          : new Date().toISOString(),
      path: typeof record.path === 'string' ? record.path : path,
    };
  }

  return buildApiError(
    statusCode,
    'Error',
    'Erro ao processar requisição no servidor.',
    path,
  );
}

export interface BackendRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  requireAuth?: boolean;
  token?: string | null;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

export type ServerBackendResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiErrorResponse };

async function resolveAuthToken(
  options: BackendRequestOptions,
): Promise<string | null> {
  if (options.token !== undefined) return options.token;
  if (options.requireAuth === false) return null;
  return getSessionToken();
}

export async function fetchBackendRaw(
  backendPath: string,
  options: BackendRequestOptions = {},
): Promise<{ response: Response } | { error: ApiErrorResponse }> {
  const requireAuth = options.requireAuth ?? true;
  const token = await resolveAuthToken(options);

  if (requireAuth && !token) {
    return {
      error: buildApiError(
        401,
        'Unauthorized',
        'Sessão não autenticada.',
        backendPath,
      ),
    };
  }

  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  const url = `${getBackendApiUrl()}${backendPath}`;

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body,
      cache: 'no-store',
      signal: options.signal,
    });
    return { response };
  } catch {
    return {
      error: buildApiError(
        503,
        'Service Unavailable',
        UNAVAILABLE_MESSAGE,
        backendPath,
      ),
    };
  }
}

async function safeParseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

export async function proxyJsonToBackend(
  backendPath: string,
  options: BackendRequestOptions = {},
): Promise<NextResponse> {
  const result = await fetchBackendRaw(backendPath, options);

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
  const payload = await safeParseJson(upstream);

  if (!upstream.ok) {
    const normalized = normalizeBackendError(
      upstream.status,
      payload,
      backendPath,
    );
    const response = NextResponse.json(normalized, {
      status: upstream.status,
    });
    if (upstream.status === 401) {
      clearSessionCookie(response);
    }
    return response;
  }

  return NextResponse.json(payload, { status: upstream.status });
}

export async function fetchBackendServer<T>(
  backendPath: string,
  options: BackendRequestOptions = {},
): Promise<ServerBackendResult<T>> {
  const result = await fetchBackendRaw(backendPath, options);

  if ('error' in result) {
    return {
      ok: false,
      status: result.error.statusCode,
      error: result.error,
    };
  }

  const { response: upstream } = result;
  const payload = await safeParseJson(upstream);

  if (!upstream.ok) {
    return {
      ok: false,
      status: upstream.status,
      error: normalizeBackendError(upstream.status, payload, backendPath),
    };
  }

  return {
    ok: true,
    status: upstream.status,
    data: payload as T,
  };
}
