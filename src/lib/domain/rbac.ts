import type {
  LegalRiskLevel,
  UserRole,
  VerificationStatus,
} from '@/lib/types/api';

export interface ReviewPermissions {
  canReview: boolean;
  canApprove: boolean;
  canRequestChanges: boolean;
  canReject: boolean;
  approveBlockedReason: string | null;
  rejectBlockedReason: string | null;
}

const REVIEWABLE_STATUSES: ReadonlySet<VerificationStatus> = new Set([
  'AWAITING_REVIEW',
  'CHANGES_REQUESTED',
]);

export function getReviewPermissions(
  role: UserRole,
  status: VerificationStatus,
  overallLegalRisk: LegalRiskLevel | null,
): ReviewPermissions {
  const canReview = REVIEWABLE_STATUSES.has(status);
  const isHighRisk = overallLegalRisk === 'HIGH';

  const canApprove = canReview && (role === 'EDITOR' || !isHighRisk);
  const canRequestChanges = canReview;
  const canReject = canReview && role === 'EDITOR';

  return {
    canReview,
    canApprove,
    canRequestChanges,
    canReject,
    approveBlockedReason:
      canReview && role === 'REPORTER' && isHighRisk
        ? 'Verificações com Risco Alto exigem aprovação de um Editor.'
        : null,
    rejectBlockedReason:
      canReview && role === 'REPORTER'
        ? 'Apenas Editores podem rejeitar uma verificação.'
        : null,
  };
}

export function canIngestArchive(role: UserRole): boolean {
  return role === 'EDITOR';
}
