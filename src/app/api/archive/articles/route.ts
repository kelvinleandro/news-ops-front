import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildApiError, proxyJsonToBackend } from '@/lib/bff/backend-client';

const createArchiveArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'O título da matéria deve ter pelo menos 5 caracteres.')
    .max(300, 'O título da matéria deve ter no máximo 300 caracteres.'),
  url: z
    .string()
    .trim()
    .max(500, 'A URL deve ter no máximo 500 caracteres.')
    .url('Informe uma URL válida (ex.: https://...).')
    .optional(),
  publishedAt: z
    .string()
    .trim()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      'Informe uma data de publicação válida.',
    ),
  author: z
    .string()
    .trim()
    .min(2, 'O nome do jornalista deve ter pelo menos 2 caracteres.')
    .max(120, 'O nome do jornalista deve ter no máximo 120 caracteres.'),
  content: z
    .string()
    .trim()
    .min(30, 'O conteúdo da matéria deve ter pelo menos 30 caracteres.')
    .max(100000, 'O conteúdo da matéria deve ter no máximo 100.000 caracteres.'),
});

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
        '/archive/articles',
      ),
      { status: 400 },
    );
  }

  const normalizedInput =
    rawBody && typeof rawBody === 'object'
      ? {
          ...(rawBody as Record<string, unknown>),
          url:
            typeof (rawBody as Record<string, unknown>).url === 'string' &&
            ((rawBody as Record<string, unknown>).url as string).trim() === ''
              ? undefined
              : (rawBody as Record<string, unknown>).url,
        }
      : rawBody;

  const parsed = createArchiveArticleSchema.safeParse(normalizedInput);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? 'Dados inválidos para a matéria.';
    return NextResponse.json(
      buildApiError(400, 'Bad Request', message, '/archive/articles'),
      { status: 400 },
    );
  }

  return proxyJsonToBackend('/archive/articles', {
    method: 'POST',
    body: {
      ...parsed.data,
      publishedAt: new Date(parsed.data.publishedAt).toISOString(),
    },
  });
}
