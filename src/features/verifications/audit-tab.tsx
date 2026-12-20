import { History } from 'lucide-react';
import { RiskBadge, RoleBadge, StatusBadge } from '@/components/editorial/badges';
import { EmptyState } from '@/components/layout/empty-state';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateTime, formatInteger } from '@/lib/domain/format';
import { AUDIT_ACTION_LABELS } from '@/lib/domain/status';
import type { AuditLog } from '@/lib/types/api';

interface AuditTabProps {
  logs: AuditLog[];
}

export function AuditTab({ logs }: AuditTabProps) {
  if (logs.length === 0) {
    return (
      <EmptyState
        icon={<History className="size-5" aria-hidden="true" />}
        title="Nenhuma decisão editorial registrada"
        description="Toda aprovação, solicitação de ajuste ou rejeição gera um registro imutável comparando o parecer da IA com a decisão humana."
      />
    );
  }

  return (
    <ol className="space-y-4">
      {logs.map((log, index) => (
        <li key={log.id}>
          <Card className="border-border bg-card shadow-none">
            <CardContent className="space-y-4 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    #{index + 1}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {AUDIT_ACTION_LABELS[log.action]}
                  </span>
                  <RoleBadge role={log.actorRole} />
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2 rounded-md border border-border bg-muted/35 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Snapshot da IA no momento da decisão
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={log.aiSnapshot.previousStatus} />
                    <RiskBadge risk={log.aiSnapshot.overallLegalRisk} />
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">
                    {formatInteger(log.aiSnapshot.claimsCount)} afirmações ·{' '}
                    {formatInteger(log.aiSnapshot.contradictedClaimsCount)}{' '}
                    contraditas · {formatInteger(log.aiSnapshot.legalFlagsCount)}{' '}
                    alertas jurídicos
                  </p>
                  {log.aiSnapshot.legalSummary ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {log.aiSnapshot.legalSummary}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-md border border-border bg-card p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Decisão humana registrada
                  </p>
                  <p className="font-mono text-xs text-foreground">
                    {log.humanDecision.actorEmail}
                  </p>
                  {log.comment ? (
                    <p className="border-l-2 border-primary/40 pl-2.5 text-sm leading-relaxed text-foreground">
                      {log.comment}
                    </p>
                  ) : (
                    <p className="text-xs italic text-muted-foreground">
                      Sem comentário adicional registrado.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}
