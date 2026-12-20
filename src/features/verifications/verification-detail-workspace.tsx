'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, FileText, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { RiskBadge, StatusBadge } from '@/components/editorial/badges';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/auth-context';
import { AuditTab } from '@/features/verifications/audit-tab';
import { ClaimsTab } from '@/features/verifications/claims-tab';
import { LegalRiskTab } from '@/features/verifications/legal-risk-tab';
import { LivePipelineStepper } from '@/features/verifications/live-pipeline-stepper';
import { RawTextTab } from '@/features/verifications/raw-text-tab';
import { ReviewPanel } from '@/features/verifications/review-panel';
import { formatDateTime, formatInteger } from '@/lib/domain/format';
import { isInProgressStatus, isTerminalStatus } from '@/lib/domain/status';
import {
  createSseParser,
  parseVerificationProgressEvent,
} from '@/lib/sse/parse-sse';
import type { VerificationDetail } from '@/lib/types/api';

interface VerificationDetailWorkspaceProps {
  initialVerification: VerificationDetail;
}

export function VerificationDetailWorkspace({
  initialVerification,
}: VerificationDetailWorkspaceProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [verification, setVerification] =
    useState<VerificationDetail>(initialVerification);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamAttempt, setStreamAttempt] = useState(0);

  const refreshVerification = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/verifications/${encodeURIComponent(verification.id)}`,
        { cache: 'no-store' },
      );

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) return;

      const updated = (await response.json()) as VerificationDetail;
      setVerification(updated);
    } catch {
      // Non-fatal; user can still retry manually
    }
  }, [router, verification.id]);

  const inProgress = isInProgressStatus(verification.status);

  useEffect(() => {
    if (!inProgress) return;

    const controller = new AbortController();
    let isMounted = true;

    async function connectSse() {
      setStreamError(null);

      try {
        const response = await fetch(
          `/api/verifications/${encodeURIComponent(verification.id)}/events`,
          {
            headers: { Accept: 'text/event-stream' },
            cache: 'no-store',
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          toast.error('Sua sessão expirou. Faça login novamente.');
          router.replace('/login');
          return;
        }

        if (!response.ok) {
          if (isMounted) {
            setStreamError(
              'Não foi possível acompanhar o progresso em tempo real.',
            );
          }
          return;
        }

        if (!response.body) {
          if (isMounted) {
            setStreamError('Stream de eventos indisponível.');
          }
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const parser = createSseParser();
        let reachedTerminal = false;

        const handleFrameList = (frames: ReturnType<typeof parser.feed>) => {
          for (const frame of frames) {
            const event = parseVerificationProgressEvent(frame);
            if (!event || !isMounted) continue;

            setLiveMessage(event.message);
            setVerification((prev) =>
              prev.status === event.status
                ? prev
                : { ...prev, status: event.status, updatedAt: event.timestamp },
            );

            if (isTerminalStatus(event.status)) {
              reachedTerminal = true;
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            handleFrameList(parser.flush());
            break;
          }
          const chunk = decoder.decode(value, { stream: true });
          handleFrameList(parser.feed(chunk));
          if (reachedTerminal) {
            await reader.cancel();
            break;
          }
        }

        if (isMounted && reachedTerminal) {
          await refreshVerification();
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isMounted) {
          const message =
            error instanceof Error && error.message
              ? 'Conexão de tempo real interrompida.'
              : 'Conexão de tempo real interrompida.';
          setStreamError(message);
        }
      }
    }

    void connectSse();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [inProgress, refreshVerification, router, streamAttempt, verification.id]);

  const contradictedCount = verification.claims.filter(
    (claim) => claim.verdict === 'CONTRADICTED',
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <nav
            aria-label="Navegação estrutural"
            className="flex items-center gap-1"
          >
            <Link href="/" className="hover:text-foreground hover:underline">
              Verificações
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="truncate text-foreground">
              {verification.title}
            </span>
          </nav>
        }
        title={verification.title}
        actions={<StatusBadge status={verification.status} />}
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          {verification.inputType === 'PDF' ? (
            <FileUp className="size-3.5" aria-hidden="true" />
          ) : (
            <FileText className="size-3.5" aria-hidden="true" />
          )}
          <Badge
            variant="outline"
            className="rounded border-border bg-muted/60 px-1.5 py-0 font-mono text-[10px]"
          >
            {verification.inputType === 'PDF' ? 'PDF' : 'Texto'}
          </Badge>
          {verification.fileName ? (
            <span className="font-mono">{verification.fileName}</span>
          ) : null}
        </span>
        <span className="font-mono tabular-nums">
          Criado em {formatDateTime(verification.createdAt)}
        </span>
        <span className="font-mono tabular-nums">
          Atualizado em {formatDateTime(verification.updatedAt)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <LivePipelineStepper
            status={verification.status}
            liveMessage={liveMessage}
            errorMessage={verification.errorMessage}
            streamError={streamError}
            onRetryStream={() => setStreamAttempt((count) => count + 1)}
          />

          <Tabs defaultValue="claims" className="space-y-4">
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1">
              <TabsTrigger value="claims" className="flex-none px-3">
                Afirmações & Evidências ({verification.claims.length})
              </TabsTrigger>
              <TabsTrigger value="legal" className="flex-none px-3">
                Risco Jurídico ({verification.legalFlags.length})
              </TabsTrigger>
              <TabsTrigger value="raw" className="flex-none px-3">
                Texto Original
              </TabsTrigger>
              <TabsTrigger value="audit" className="flex-none px-3">
                Auditoria ({verification.auditLogs.length})
              </TabsTrigger>
              <TabsTrigger value="telemetry" className="flex-none px-3">
                Telemetria
              </TabsTrigger>
            </TabsList>

            <TabsContent value="claims" className="mt-0">
              <ClaimsTab
                claims={verification.claims}
                status={verification.status}
              />
            </TabsContent>

            <TabsContent value="legal" className="mt-0">
              <LegalRiskTab
                overallLegalRisk={verification.overallLegalRisk}
                legalSummary={verification.legalSummary}
                legalFlags={verification.legalFlags}
                status={verification.status}
              />
            </TabsContent>

            <TabsContent value="raw" className="mt-0">
              <RawTextTab
                rawText={verification.rawText}
                inputType={verification.inputType}
                fileName={verification.fileName}
              />
            </TabsContent>

            <TabsContent value="audit" className="mt-0">
              <AuditTab logs={verification.auditLogs} />
            </TabsContent>

            <TabsContent value="telemetry" className="mt-0">
              <Card className="border-border bg-card shadow-none">
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  Aba Telemetria será conectada na Task 14.
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 lg:self-start">
          <Card className="border-border bg-card shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold text-foreground">
                  Resumo editorial
                </CardTitle>
                <RiskBadge risk={verification.overallLegalRisk} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {verification.legalSummary ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {verification.legalSummary}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {inProgress
                    ? 'O parecer consolidado aparecerá ao término da apuração.'
                    : 'Sem resumo jurídico registrado.'}
                </p>
              )}

              <Separator />

              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border border-border bg-muted/40 p-2.5">
                  <dt className="text-[11px] text-muted-foreground">
                    Afirmações
                  </dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
                    {formatInteger(verification.claims.length)}
                  </dd>
                </div>
                <div className="rounded-md border border-border bg-muted/40 p-2.5">
                  <dt className="text-[11px] text-muted-foreground">
                    Contraditas
                  </dt>
                  <dd
                    className={
                      contradictedCount > 0
                        ? 'mt-0.5 font-mono text-lg font-semibold tabular-nums text-red-700'
                        : 'mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground'
                    }
                  >
                    {formatInteger(contradictedCount)}
                  </dd>
                </div>
                <div className="rounded-md border border-border bg-muted/40 p-2.5">
                  <dt className="text-[11px] text-muted-foreground">
                    Alertas
                  </dt>
                  <dd
                    className={
                      verification.legalFlags.length > 0
                        ? 'mt-0.5 font-mono text-lg font-semibold tabular-nums text-red-700'
                        : 'mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground'
                    }
                  >
                    {formatInteger(verification.legalFlags.length)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <ReviewPanel
            verificationId={verification.id}
            userRole={user.role}
            status={verification.status}
            overallLegalRisk={verification.overallLegalRisk}
            latestAuditLog={
              verification.auditLogs.length > 0
                ? verification.auditLogs[verification.auditLogs.length - 1]
                : null
            }
            onReviewSuccess={(result) => {
              setVerification((prev) => ({
                ...prev,
                status: result.status,
                updatedAt: result.auditLog.createdAt,
                auditLogs: [...prev.auditLogs, result.auditLog],
              }));
            }}
          />
        </aside>
      </div>
    </div>
  );
}
