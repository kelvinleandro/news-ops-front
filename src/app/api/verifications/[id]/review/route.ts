import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildApiError, proxyJsonToBackend } from '@/lib/bff/backend-client';

const reviewSchema = z.object({
  action: z.enum(['APPROVED', 'REJECTED', 'CHANGES_REQUESTED']),
  comment: z
    .string()
    .max(2000, 'O comentário editorial deve ter no máximo 2.000 caracteres.')
    .optional()
    .default(''),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const backendPath = `/verifications/${encodeURIComponent(id)}/review`;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      buildApiError(400, 'Bad Request', 'Payload JSON inválido.', backendPath),
      { status: 400 },
    );
  }

  const parsed = reviewSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? 'Dados de revisão inválidos.';
    return NextResponse.json(
      buildApiError(400, 'Bad Request', message, backendPath),
      { status: 400 },
    );
  }

  return proxyJsonToBackend(backendPath, {
    method: 'POST',
    body: parsed.data,
  });
}
