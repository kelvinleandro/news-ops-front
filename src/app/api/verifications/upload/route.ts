import { NextResponse } from 'next/server';
import { buildApiError, proxyJsonToBackend } from '@/lib/bff/backend-client';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  let incomingFormData: FormData;
  try {
    incomingFormData = await request.formData();
  } catch {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'Formulário multipart inválido.',
        '/verifications/upload',
      ),
      { status: 400 },
    );
  }

  const fileEntry = incomingFormData.get('file');
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'Selecione um arquivo PDF para apuração.',
        '/verifications/upload',
      ),
      { status: 400 },
    );
  }

  const isPdfMime = fileEntry.type === 'application/pdf';
  const isPdfExtension = fileEntry.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExtension) {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'Apenas arquivos no formato PDF (.pdf) são aceitos.',
        '/verifications/upload',
      ),
      { status: 400 },
    );
  }

  if (fileEntry.size === 0) {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'O arquivo PDF selecionado está vazio.',
        '/verifications/upload',
      ),
      { status: 400 },
    );
  }

  if (fileEntry.size > MAX_PDF_BYTES) {
    return NextResponse.json(
      buildApiError(
        400,
        'Bad Request',
        'O arquivo PDF excede o limite máximo de 10 MB.',
        '/verifications/upload',
      ),
      { status: 400 },
    );
  }

  const outgoingFormData = new FormData();
  outgoingFormData.append('file', fileEntry, fileEntry.name);

  const rawTitle = incomingFormData.get('title');
  if (typeof rawTitle === 'string' && rawTitle.trim().length > 0) {
    const trimmedTitle = rawTitle.trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      return NextResponse.json(
        buildApiError(
          400,
          'Bad Request',
          'O título opcional deve ter entre 3 e 200 caracteres.',
          '/verifications/upload',
        ),
        { status: 400 },
      );
    }
    outgoingFormData.append('title', trimmedTitle);
  }

  return proxyJsonToBackend('/verifications/upload', {
    method: 'POST',
    formData: outgoingFormData,
  });
}
