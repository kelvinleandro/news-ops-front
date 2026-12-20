'use client';

import { Fragment, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Wrench,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '@/components/layout/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  formatInteger,
  formatLatencyMs,
  formatUsdCost,
} from '@/lib/domain/format';
import { AGENT_NAME_LABELS, isInProgressStatus } from '@/lib/domain/status';
import type {
  AgentRun,
  TelemetrySummary,
  VerificationStatus,
} from '@/lib/types/api';

interface TelemetryTabProps {
  summary: TelemetrySummary;
  runs: AgentRun[];
  status: VerificationStatus;
}

export function TelemetryTab({ summary, runs, status }: TelemetryTabProps) {
  const [expandedRunIds, setExpandedRunIds] = useState<Record<string, boolean>>(
    {},
  );

  function toggleRun(runId: string) {
    setExpandedRunIds((prev) => ({
      ...prev,
      [runId]: !prev[runId],
    }));
  }

  const metrics = [
    {
      label: 'Tokens de entrada',
      value: formatInteger(summary.totalPromptTokens),
    },
    {
      label: 'Tokens de saída',
      value: formatInteger(summary.totalCompletionTokens),
    },
    {
      label: 'Custo estimado (USD)',
      value: formatUsdCost(summary.totalEstimatedCostUsd),
    },
    {
      label: 'Latência total',
      value: formatLatencyMs(summary.totalLatencyMs),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-border bg-card p-3.5"
          >
            <p className="text-xs font-medium text-muted-foreground">
              {metric.label}
            </p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {runs.length === 0 ? (
        <EmptyState
          icon={<Activity className="size-5" aria-hidden="true" />}
          title={
            isInProgressStatus(status)
              ? 'Coletando telemetria dos agentes...'
              : 'Nenhuma execução de agente registrada'
          }
          description={
            isInProgressStatus(status)
              ? 'As métricas de modelo, tokens, custo e chamadas de ferramentas aparecerão ao concluir o pipeline.'
              : 'Não há execuções registradas para esta verificação.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead className="pl-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Agente
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Modelo
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Tokens (in/out)
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Custo
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Latência
                  </TableHead>
                  <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Ferramentas
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => {
                  const hasDetails =
                    run.toolCalls.length > 0 || Boolean(run.errorMessage);
                  const isExpanded = Boolean(expandedRunIds[run.id]);
                  const isSuccess = run.status.toUpperCase() === 'SUCCESS';

                  return (
                    <Fragment key={run.id}>
                      <TableRow>
                        <TableCell className="py-3 pl-4 font-medium text-foreground">
                          {AGENT_NAME_LABELS[run.agentName] ?? run.agentName}
                        </TableCell>
                        <TableCell className="py-3 font-mono text-xs text-muted-foreground">
                          {run.model}
                        </TableCell>
                        <TableCell className="py-3">
                          <Badge
                            variant="outline"
                            className={
                              isSuccess
                                ? 'rounded border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[11px] font-medium text-emerald-800'
                                : 'rounded border-red-200 bg-red-50 px-1.5 py-0 text-[11px] font-medium text-red-800'
                            }
                          >
                            {isSuccess ? 'Sucesso' : run.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3 text-right font-mono text-xs tabular-nums text-foreground">
                          {formatInteger(run.promptTokens)} /{' '}
                          {formatInteger(run.completionTokens)}
                        </TableCell>
                        <TableCell className="py-3 text-right font-mono text-xs tabular-nums text-foreground">
                          {formatUsdCost(run.estimatedCostUsd)}
                        </TableCell>
                        <TableCell className="py-3 text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {formatLatencyMs(run.latencyMs)}
                        </TableCell>
                        <TableCell className="py-3 pr-4 text-right">
                          {hasDetails ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => toggleRun(run.id)}
                              aria-expanded={isExpanded}
                              className="gap-1 font-mono text-xs text-primary"
                            >
                              <Wrench className="size-3" aria-hidden="true" />
                              {run.toolCalls.length}
                              {isExpanded ? (
                                <ChevronDown
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronRight
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          ) : (
                            <span className="font-mono text-xs text-muted-foreground">
                              0
                            </span>
                          )}
                        </TableCell>
                      </TableRow>

                      {isExpanded && hasDetails ? (
                        <TableRow className="bg-muted/25 hover:bg-muted/25">
                          <TableCell colSpan={7} className="px-4 py-3">
                            <div className="space-y-2.5">
                              {run.errorMessage ? (
                                <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                                  Erro do agente: {run.errorMessage}
                                </p>
                              ) : null}

                              {run.toolCalls.length > 0 ? (
                                <ul className="space-y-2">
                                  {run.toolCalls.map((toolCall, idx) => (
                                    <li
                                      key={`${run.id}-tool-${idx}`}
                                      className="rounded-md border border-border bg-card p-3"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-foreground">
                                          {toolCall.ok ? (
                                            <CheckCircle2
                                              className="size-3.5 text-emerald-700"
                                              aria-hidden="true"
                                            />
                                          ) : (
                                            <XCircle
                                              className="size-3.5 text-red-700"
                                              aria-hidden="true"
                                            />
                                          )}
                                          {toolCall.toolName}
                                        </span>
                                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                          {formatLatencyMs(toolCall.durationMs)}
                                        </span>
                                      </div>
                                      <pre className="mt-2 overflow-x-auto rounded bg-muted/60 p-2 font-mono text-[11px] text-muted-foreground">
                                        {JSON.stringify(toolCall.args, null, 2)}
                                      </pre>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
