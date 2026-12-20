import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReviewPanel } from '@/features/verifications/review-panel';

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

describe('ReviewPanel RBAC and submission', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    replaceMock.mockReset();
  });

  it('disables Approve and Reject with clear explanations for REPORTER on HIGH legal risk', () => {
    render(
      <ReviewPanel
        verificationId="verif-high"
        userRole="REPORTER"
        status="AWAITING_REVIEW"
        overallLegalRisk="HIGH"
        latestAuditLog={null}
        onReviewSuccess={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: /aprovar verificação/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /rejeitar verificação/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /solicitar ajustes/i }),
    ).toBeEnabled();

    expect(
      screen.getByText(
        /verificações com risco alto exigem aprovação de um editor/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/apenas editores podem rejeitar uma verificação/i),
    ).toBeInTheDocument();
  });

  it('allows REPORTER to approve LOW risk while keeping Reject disabled', () => {
    render(
      <ReviewPanel
        verificationId="verif-low"
        userRole="REPORTER"
        status="AWAITING_REVIEW"
        overallLegalRisk="LOW"
        latestAuditLog={null}
        onReviewSuccess={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: /aprovar verificação/i }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /rejeitar verificação/i }),
    ).toBeDisabled();
  });

  it('allows EDITOR to approve HIGH risk and calls onReviewSuccess with returned auditLog', async () => {
    const onReviewSuccess = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          verificationId: 'verif-high',
          status: 'APPROVED',
          auditLog: {
            id: 'audit-1',
            verificationId: 'verif-high',
            actorId: 'user-editor',
            actorRole: 'EDITOR',
            action: 'APPROVED',
            aiSnapshot: {
              previousStatus: 'AWAITING_REVIEW',
              overallLegalRisk: 'HIGH',
              legalSummary: 'Resumo',
              claimsCount: 2,
              contradictedClaimsCount: 1,
              legalFlagsCount: 1,
            },
            humanDecision: {
              action: 'APPROVED',
              comment: 'Outro lado ouvido.',
              actorId: 'user-editor',
              actorEmail: 'editor@newsops.local',
              actorRole: 'EDITOR',
            },
            comment: 'Outro lado ouvido.',
            createdAt: '2026-12-20T12:00:00.000Z',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <ReviewPanel
        verificationId="verif-high"
        userRole="EDITOR"
        status="AWAITING_REVIEW"
        overallLegalRisk="HIGH"
        latestAuditLog={null}
        onReviewSuccess={onReviewSuccess}
      />,
    );

    fireEvent.change(screen.getByLabelText(/justificativa/i), {
      target: { value: 'Outro lado ouvido.' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /aprovar verificação/i }),
    );

    await waitFor(() => {
      expect(onReviewSuccess).toHaveBeenCalledTimes(1);
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/verifications/verif-high/review',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('displays conflict error message when backend returns 409', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 409,
          error: 'Conflict',
          message: 'Verificação já foi revisada anteriormente.',
          timestamp: '2026-12-20T12:00:00.000Z',
          path: '/verifications/verif-high/review',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <ReviewPanel
        verificationId="verif-high"
        userRole="EDITOR"
        status="AWAITING_REVIEW"
        overallLegalRisk="HIGH"
        latestAuditLog={null}
        onReviewSuccess={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: /rejeitar verificação/i }),
    );

    expect(
      await screen.findByText(/verificação já foi revisada anteriormente/i),
    ).toBeInTheDocument();
  });
});
