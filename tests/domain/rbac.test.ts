import { describe, expect, it } from 'vitest';
import { canIngestArchive, getReviewPermissions } from '@/lib/domain/rbac';
import type { LegalRiskLevel, VerificationStatus } from '@/lib/types/api';

describe('getReviewPermissions', () => {
  const reviewableStatuses: VerificationStatus[] = [
    'AWAITING_REVIEW',
    'CHANGES_REQUESTED',
  ];

  const nonReviewableStatuses: VerificationStatus[] = [
    'QUEUED',
    'EXTRACTING_CLAIMS',
    'CHECKING_ARCHIVE',
    'CHECKING_OFFICIAL_SOURCES',
    'ASSESSING_LEGAL_RISK',
    'APPROVED',
    'REJECTED',
    'FAILED',
  ];

  it.each(reviewableStatuses)(
    'allows REPORTER to approve LOW and MEDIUM risk and request changes, but blocks REJECTED when status is %s',
    (status) => {
      for (const risk of ['LOW', 'MEDIUM', null] as Array<LegalRiskLevel | null>) {
        const perms = getReviewPermissions('REPORTER', status, risk);
        expect(perms.canReview).toBe(true);
        expect(perms.canApprove).toBe(true);
        expect(perms.canRequestChanges).toBe(true);
        expect(perms.canReject).toBe(false);
        expect(perms.approveBlockedReason).toBeNull();
        expect(perms.rejectBlockedReason).toBe(
          'Apenas Editores podem rejeitar uma verificação.',
        );
      }
    },
  );

  it.each(reviewableStatuses)(
    'blocks REPORTER from approving HIGH risk and from rejecting when status is %s',
    (status) => {
      const perms = getReviewPermissions('REPORTER', status, 'HIGH');
      expect(perms.canReview).toBe(true);
      expect(perms.canApprove).toBe(false);
      expect(perms.canRequestChanges).toBe(true);
      expect(perms.canReject).toBe(false);
      expect(perms.approveBlockedReason).toBe(
        'Verificações com Risco Alto exigem aprovação de um Editor.',
      );
      expect(perms.rejectBlockedReason).toBe(
        'Apenas Editores podem rejeitar uma verificação.',
      );
    },
  );

  it.each(reviewableStatuses)(
    'allows EDITOR to approve any risk (including HIGH), request changes, and reject when status is %s',
    (status) => {
      for (const risk of ['LOW', 'MEDIUM', 'HIGH', null] as Array<
        LegalRiskLevel | null
      >) {
        const perms = getReviewPermissions('EDITOR', status, risk);
        expect(perms.canReview).toBe(true);
        expect(perms.canApprove).toBe(true);
        expect(perms.canRequestChanges).toBe(true);
        expect(perms.canReject).toBe(true);
        expect(perms.approveBlockedReason).toBeNull();
        expect(perms.rejectBlockedReason).toBeNull();
      }
    },
  );

  it.each(nonReviewableStatuses)(
    'disables all review actions for both roles when status is %s',
    (status) => {
      for (const role of ['REPORTER', 'EDITOR'] as const) {
        const perms = getReviewPermissions(role, status, 'HIGH');
        expect(perms.canReview).toBe(false);
        expect(perms.canApprove).toBe(false);
        expect(perms.canRequestChanges).toBe(false);
        expect(perms.canReject).toBe(false);
        expect(perms.approveBlockedReason).toBeNull();
        expect(perms.rejectBlockedReason).toBeNull();
      }
    },
  );
});

describe('canIngestArchive', () => {
  it('allows only EDITOR to ingest archive articles', () => {
    expect(canIngestArchive('EDITOR')).toBe(true);
    expect(canIngestArchive('REPORTER')).toBe(false);
  });
});
