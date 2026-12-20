import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ArchiveWorkspace } from '@/features/archive/archive-workspace';
import { AuthProvider } from '@/features/auth/auth-context';
import type { AuthUser } from '@/lib/types/api';

const REPORTER_USER: AuthUser = {
  id: 'u-rep',
  email: 'reporter@newsops.local',
  name: 'Repórter Redação',
  role: 'REPORTER',
};

const EDITOR_USER: AuthUser = {
  id: 'u-ed',
  email: 'editor@newsops.local',
  name: 'Editor-Chefe Redação',
  role: 'EDITOR',
};

const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ArchiveWorkspace permissions and ingestion', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    replaceMock.mockReset();
  });

  it('hides the ingest article button for REPORTER', () => {
    render(
      <AuthProvider user={REPORTER_USER}>
        <ArchiveWorkspace />
      </AuthProvider>,
    );

    expect(
      screen.queryByRole('button', { name: /adicionar matéria ao acervo/i }),
    ).not.toBeInTheDocument();
  });

  it('shows the ingest article button for EDITOR, validates form, and submits on 201', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'art-1',
          title: 'Secretário descarta privatização até 2028',
          url: null,
          publishedAt: '2025-03-14T15:30:00.000Z',
          author: 'Mariana Costa',
          chunkCount: 3,
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <AuthProvider user={EDITOR_USER}>
        <ArchiveWorkspace />
      </AuthProvider>,
    );

    const openButton = screen.getByRole('button', {
      name: /adicionar matéria ao acervo/i,
    });
    fireEvent.click(openButton);

    // Trigger validation with empty fields
    fireEvent.click(screen.getByRole('button', { name: /salvar no acervo/i }));
    expect(
      await screen.findByText(/o título deve ter pelo menos 5 caracteres/i),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Fill valid fields and submit
    fireEvent.change(screen.getByLabelText(/título da matéria/i), {
      target: { value: 'Secretário descarta privatização até 2028' },
    });
    fireEvent.change(screen.getByLabelText(/jornalista \/ autor/i), {
      target: { value: 'Mariana Costa' },
    });
    fireEvent.change(screen.getByLabelText(/data de publicação/i), {
      target: { value: '2025-03-14T15:30' },
    });
    fireEvent.change(screen.getByLabelText(/conteúdo completo/i), {
      target: {
        value:
          'Em entrevista coletiva realizada nesta quinta-feira, o secretário descartou qualquer plano de privatização.',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /salvar no acervo/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/archive/articles',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });
});
