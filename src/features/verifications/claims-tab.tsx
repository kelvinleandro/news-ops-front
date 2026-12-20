import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
} from 'lucide-react';
import { SourceBadge, VerdictBadge } from '@/components/editorial/badges';
import { EmptyState } from '@/components/layout/empty-state';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  formatConfidencePercent,
  formatDate,
  isValidHttpUrl,
} from '@/lib/domain/format';
import type {
  ClaimVerdict,
  VerificationClaim,
  VerificationStatus,
} from '@/lib/types/api';
import { isInProgressStatus } from '@/lib/domain/status';
import { cn } from '@/lib/utils';

const VERDICT_SORT_ORDER: Record<ClaimVerdict, number> = {
  CONTRADICTED: 0,
  UNVERIFIED: 1,
  INSUFFICIENT_EVIDENCE: 2,
  VERIFIED: 3,
};

interface ClaimsTabProps {
  claims: VerificationClaim[];
  status: VerificationStatus;
}

export function ClaimsTab({ claims, status }: ClaimsTabProps) {
  if (claims.length === 0) {
    const inProgress = isInProgressStatus(status);
    return (
      <EmptyState
        icon={<FileCheck2 className="size-5" aria-hidden="true" />}
        title={
          inProgress
            ? 'Extraindo e checando afirmações...'
            : 'Nenhuma afirmação factual identificada'
        }
        description={
          inProgress
            ? 'As afirmações factuais e evidências aparecerão aqui assim que os agentes concluírem a apuração.'
            : 'O material submetido não gerou afirmações factuais verificáveis.'
        }
      />
    );
  }

  const sortedClaims = [...claims].sort(
    (a, b) => VERDICT_SORT_ORDER[a.verdict] - VERDICT_SORT_ORDER[b.verdict],
  );

  return (
    <div className="space-y-4">
      {sortedClaims.map((claim) => {
        const isContradicted = claim.verdict === 'CONTRADICTED';
        const confidencePct = Math.round(
          Math.min(1, Math.max(0, claim.confidence)) * 100,
        );

        return (
          <Card
            key={claim.id}
            className={cn(
              'border-border bg-card shadow-none',
              isContradicted && 'border-l-[3px] border-l-red-700',
            )}
          >
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <VerdictBadge verdict={claim.verdict} />
                  {claim.category ? (
                    <Badge
                      variant="outline"
                      className="rounded border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] font-normal text-muted-foreground"
                    >
                      {claim.category}
                    </Badge>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Confiança
                  </span>
                  <div
                    className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <div
                      className={cn(
                        'h-full rounded-full',
                        isContradicted
                          ? 'bg-red-700'
                          : claim.verdict === 'VERIFIED'
                            ? 'bg-emerald-600'
                            : 'bg-primary',
                      )}
                      style={{ width: `${confidencePct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                    {formatConfidencePercent(claim.confidence)}
                  </span>
                </div>
              </div>

              <p className="font-serif text-base font-medium leading-snug text-foreground">
                {claim.claimText}
              </p>

              {claim.entities.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {claim.entities.map((entity) => (
                    <span
                      key={entity}
                      className="rounded border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {entity}
                    </span>
                  ))}
                </div>
              ) : null}
            </CardHeader>

            <CardContent className="space-y-4 pt-0">
              {claim.summary ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {claim.summary}
                </p>
              ) : null}

              <Separator />

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Evidências coletadas ({claim.evidences.length})
                </p>

                {claim.evidences.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Nenhuma evidência documental vinculada a esta afirmação.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {claim.evidences.map((evidence) => {
                      const metadata = evidence.metadata ?? {};
                      const author =
                        typeof metadata.author === 'string'
                          ? metadata.author
                          : null;
                      const publishedAt =
                        typeof metadata.publishedAt === 'string'
                          ? metadata.publishedAt
                          : null;
                      const similarityScore =
                        typeof metadata.similarityScore === 'number'
                          ? metadata.similarityScore
                          : null;

                      return (
                        <li
                          key={evidence.id}
                          className={cn(
                            'rounded-md border p-3.5',
                            evidence.contradictionDetected
                              ? 'border-red-200 bg-red-50/50'
                              : 'border-border bg-muted/25',
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <SourceBadge sourceType={evidence.sourceType} />
                              {evidence.contradictionDetected ? (
                                <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-800">
                                  <AlertTriangle
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  Contradição detectada
                                </span>
                              ) : evidence.supportsClaim ? (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800">
                                  <CheckCircle2
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  Corrobora afirmação
                                </span>
                              ) : null}
                            </div>

                            {similarityScore !== null ? (
                              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                Similaridade{' '}
                                {formatConfidencePercent(similarityScore)}
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {evidence.sourceName}
                            </p>
                            {isValidHttpUrl(evidence.sourceRef) ? (
                              <a
                                href={evidence.sourceRef}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                              >
                                Abrir fonte
                                <ExternalLink
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              </a>
                            ) : null}
                          </div>

                          {evidence.excerpt ? (
                            <blockquote className="mt-2 border-l-2 border-border pl-3 font-serif text-[15px] italic leading-relaxed text-foreground/90">
                              “{evidence.excerpt}”
                            </blockquote>
                          ) : null}

                          {author || publishedAt ? (
                            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                              {[
                                author ? `Por ${author}` : null,
                                publishedAt
                                  ? `Publicado em ${formatDate(publishedAt)}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
