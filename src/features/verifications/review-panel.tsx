'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { RoleBadge } from '@/components/editorial/badges';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime, formatInteger } from '@/lib/domain/format';
import { getReviewPermissions } from '@/lib/domain/rbac';
import { AUDIT_ACTION_LABELS, isInProgressStatus } from '@/lib/domain/status';
import type {
  ApiErrorResponse,
  AuditAction,
  AuditLog,
  LegalRiskLevel,
  ReviewVerificationResponse,
  UserRole,
  VerificationStatus,
} from '@/lib/types/api';

const MAX_COMMENT_LENGTH = 2000;

interface ReviewPanelProps {
  verificationId: string;
  userRole: UserRole;
  status: VerificationStatus;
  overallLegalRisk: LegalRiskLevel | null;
  latestAuditLog: AuditLog | null;
  onReviewSuccess: (response: ReviewVerificationResponse) => void;
}

export function ReviewPanel({
  verificationId,
  userRole,
  status,
  overallLegalRisk,
  latestAuditLog,
  onReviewSuccess,
}: ReviewPanelProps) {
  const router = useRouter();
  const [comment, setComment] = useState('');
  const [submittingAction, setSubmittingAction] = useState<AuditAction | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const permissions = getReviewPermissions(userRole, status, overallLegalRisk);
  const isSubmitting = submittingAction !== null;

  async function submitDecision(action: AuditAction) {
    setErrorMessage(null);
    setSubmittingAction(action);

    try {
      const response = await fetch(
        `/api/verifications/${encodeURIComponent(verificationId)}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            comment: comment.trim(),
          }),
        },
      );

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        let message = 'Não foi possível registrar a decisão editorial.';
        try {
          const payload = (await response.json()) as Partial<ApiErrorResponse>;
          if (typeof payload.message === 'string' && payload.message.length > 0) {
            message = payload.message;
          }
        } catch {
          // fallback message
        }
        setErrorMessage(message);
        toast.error(message);
        setSubmittingAction(null);
        return;
      }

      const data = (await response.json()) as ReviewVerificationResponse;
      setComment('');
      setSubmittingAction(null);
      toast.success(
        `Decisão registrada: ${AUDIT_ACTION_LABELS[data.auditLog.action]}.`,
      );
      onReviewSuccess(data);
    } catch {
      const fallback = 'Serviço de apuração temporariamente indisponível.';
      setErrorMessage(fallback);
      toast.error(fallback);
      setSubmittingAction(null);
    }
  }

  return (
    <Card className="border-border bg-card shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            Revisão editorial
          </CardTitle>
          <RoleBadge role={userRole} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!permissions.canReview ? (
          status === 'APPROVED' || status === 'REJECTED' ? (
            <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
              <p className="font-semibold text-foreground">
                Decisão final registrada:{' '}
                {status === 'APPROVED' ? 'Aprovada' : 'Rejeitada'}
              </p>
              {latestAuditLog ? (
                <>
                  <p className="text-muted-foreground">
                    Por{' '}
                    <span className="font-mono text-foreground">
                      {latestAuditLog.humanDecision.actorEmail}
                    </span>{' '}
                    em{' '}
                    <span className="font-mono tabular-nums">
                      {formatDateTime(latestAuditLog.createdAt)}
                    </span>
                  </p>
                  {latestAuditLog.comment ? (
                    <p className="border-l-2 border-border pl-2.5 text-foreground/90">
                      {latestAuditLog.comment}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isInProgressStatus(status)
                ? 'A revisão editorial será liberada automaticamente quando o pipeline concluir a apuração.'
                : 'Esta verificação não está disponível para revisão editorial.'}
            </p>
          )
        ) : (
          <>
            {errorMessage ? (
              <Alert
                variant="destructive"
                className="border-red-200 bg-red-50 text-red-900"
              >
                <AlertCircle className="size-4 text-red-700" />
                <AlertDescription className="text-xs text-red-900">
                  {errorMessage}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="review-comment" className="text-xs">
                  Justificativa / comentário editorial
                </Label>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {formatInteger(comment.length)} / 2.000
                </span>
              </div>
              <Textarea
                id="review-comment"
                rows={4}
                maxLength={MAX_COMMENT_LENGTH}
                placeholder="Registre o contexto da decisão (ex.: outro lado ouvido, ajuste solicitado ao repórter...)"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                disabled={isSubmitting}
                className="resize-y text-sm"
              />
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                className="w-full justify-start gap-2"
                disabled={!permissions.canApprove || isSubmitting}
                onClick={() => submitDecision('APPROVED')}
              >
                {submittingAction === 'APPROVED' ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                Aprovar verificação
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full justify-start gap-2 border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/80 hover:text-amber-950"
                disabled={!permissions.canRequestChanges || isSubmitting}
                onClick={() => submitDecision('CHANGES_REQUESTED')}
              >
                {submittingAction === 'CHANGES_REQUESTED' ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <MessageSquareWarning className="size-4" aria-hidden="true" />
                )}
                Solicitar ajustes
              </Button>

              <Button
                type="button"
                variant="destructive"
                className="w-full justify-start gap-2"
                disabled={!permissions.canReject || isSubmitting}
                onClick={() => submitDecision('REJECTED')}
              >
                {submittingAction === 'REJECTED' ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <XCircle className="size-4" aria-hidden="true" />
                )}
                Rejeitar verificação
              </Button>
            </div>

            {permissions.approveBlockedReason ||
            permissions.rejectBlockedReason ? (
              <div className="space-y-1.5 rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                {permissions.approveBlockedReason ? (
                  <p className="flex items-start gap-1.5 text-red-800">
                    <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>{permissions.approveBlockedReason}</span>
                  </p>
                ) : null}
                {permissions.rejectBlockedReason ? (
                  <p className="flex items-start gap-1.5">
                    <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>{permissions.rejectBlockedReason}</span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
