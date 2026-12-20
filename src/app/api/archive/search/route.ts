import { NextResponse, type NextRequest } from 'next/server';
import { buildApiError, proxyJsonToBackend } from '@/lib/bff/backend-client';

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (rawQuery.length < 2 || rawQuery.length > 500) {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'A consulta deve ter entre 2 e 500 caracteres.',
        '/archive/search',
      ),
      { status: 400 },
    );
  }

  const params = new URLSearchParams({ q: rawQuery });
  const rawLimit = request.nextUrl.searchParams.get('limit');
  if (rawLimit) {
    const parsedLimit = Number.parseInt(rawLimit, 10);
    if (
      !Number.isFinite(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 20
    ) {
      return NextResponse.json(
        buildApiError(
          400,
          'Bad Request',
          'O limite de resultados deve ser entre 1 e 20.',
          '/archive/search',
        ),
        { status: 400 },
      );
    }
    params.set('limit', String(parsedLimit));
  }

  return proxyJsonToBackend(`/archive/search?${params.toString()}`);
}
