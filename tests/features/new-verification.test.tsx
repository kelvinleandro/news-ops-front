import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_PDF_BYTES,
  NewVerificationForm,
  validatePdfFile,
} from '@/features/verifications/new-verification-form';

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('validatePdfFile', () => {
  it('rejects non-PDF files', () => {
    const txt = new File(['hello'], 'nota.txt', { type: 'text/plain' });
    expect(validatePdfFile(txt)).toBe(
      'Apenas arquivos no formato PDF (.pdf) são aceitos.',
    );
  });

  it('rejects PDF files larger than 10 MB', () => {
    const oversized = new File(['x'], 'relatorio.pdf', {
      type: 'application/pdf',
    });
    Object.defineProperty(oversized, 'size', { value: MAX_PDF_BYTES + 1 });
    expect(validatePdfFile(oversized)).toBe(
      'O arquivo PDF excede o limite máximo de 10 MB.',
    );
  });

  it('accepts valid PDF files within 10 MB', () => {
    const valid = new File(['%PDF-1.4 content'], 'release.pdf', {
      type: 'application/pdf',
    });
    expect(validatePdfFile(valid)).toBeNull();
  });
});

describe('NewVerificationForm', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    pushMock.mockReset();
    replaceMock.mockReset();
  });

  it('blocks submission and shows Zod errors when title or text are below minimum length', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<NewVerificationForm />);

    fireEvent.change(screen.getByLabelText(/título da pauta/i), {
      target: { value: 'Oi' },
    });
    fireEvent.change(screen.getByLabelText(/texto bruto para apuração/i), {
      target: { value: 'Curto demais' },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar apuração/i }));

    expect(
      await screen.findByText(/o título deve ter pelo menos 3 caracteres/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /o texto para apuração deve ter pelo menos 20 caracteres/i,
      ),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('submits valid text verification and redirects to the detail page on 202', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'verif-123',
          title: 'Declaração sobre saneamento',
          inputType: 'TEXT',
          status: 'QUEUED',
          createdAt: '2026-12-20T12:00:00.000Z',
        }),
        { status: 202, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<NewVerificationForm />);

    fireEvent.change(screen.getByLabelText(/título da pauta/i), {
      target: { value: 'Declaração sobre saneamento' },
    });
    fireEvent.change(screen.getByLabelText(/texto bruto para apuração/i), {
      target: {
        value:
          'O secretário afirmou em coletiva que sempre apoiou a privatização da companhia.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar apuração/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/verifications/verif-123');
    });
  });

  it('shows validation error in PDF tab when an invalid file is selected', async () => {
    render(<NewVerificationForm />);

    fireEvent.click(screen.getByRole('tab', { name: /upload pdf/i }));

    const fileInput = screen.getByLabelText(/arquivo pdf/i);
    const badFile = new File(['abc'], 'documento.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(
      await screen.findByText(
        /apenas arquivos no formato pdf \(\.pdf\) são aceitos/i,
      ),
    ).toBeInTheDocument();
  });
});
