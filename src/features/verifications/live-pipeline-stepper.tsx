'use client';

import { AlertCircle, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getPipelineStepIndex,
  isInProgressStatus,
  PIPELINE_STEPS,
  VERIFICATION_STATUS_LABELS,
} from '@/lib/domain/status';
import type { VerificationStatus } from '@/lib/types/api';
import { cn } from '@/lib/utils';

interface LivePipelineStepperProps {
  status: VerificationStatus;
  liveMessage: string | null;
  errorMessage: string | null;
  streamError: string | null;
  onRetryStream?: () => void;
}

export function LivePipelineStepper({
  status,
  liveMessage,
  errorMessage,
  streamError,
  onRetryStream,
}: LivePipelineStepperProps) {
  if (status === 'FAILED') {
    return (
      <Alert
        variant="destructive"
        className="border-red-200 bg-red-50 text-red-900"
      >
        <AlertCircle className="size-4 text-red-700" />
        <AlertTitle className="font-semibold text-red-900">
          Falha durante a apuração
        </AlertTitle>
        <AlertDescription className="text-red-800">
          {errorMessage ||
            'Ocorreu um erro ao processar esta verificação. Tente enviar novamente ou consulte a aba de Telemetria.'}
        </AlertDescription>
      </Alert>
    );
  }

  if (!isInProgressStatus(status)) {
    return null;
  }

  const activeIndex = getPipelineStepIndex(status);

  return (
    <Card className="border-blue-200 bg-card shadow-none">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Loader2
              className="size-4 animate-spin text-blue-700"
              aria-hidden="true"
            />
            <span>Apuração em andamento</span>
          </CardTitle>
          <span className="font-mono text-xs text-blue-800">
            {VERIFICATION_STATUS_LABELS[status]}
          </span>
        </div>
        <p
          aria-live="polite"
          className="text-xs leading-relaxed text-muted-foreground"
        >
          {liveMessage ||
            (status === 'QUEUED'
              ? 'Verificação na fila aguardando início do pipeline de apuração...'
              : PIPELINE_STEPS[activeIndex]?.description)}
        </p>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((step, index) => {
            const isCompleted = activeIndex > index;
            const isActive = activeIndex === index;

            return (
              <li
                key={step.status}
                className={cn(
                  'rounded-md border px-3 py-2.5 transition-colors duration-150',
                  isActive
                    ? 'border-blue-300 bg-blue-50/80 text-blue-950'
                    : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                      : 'border-border bg-muted/30 text-muted-foreground',
                )}
              >
                <div className="flex items-center gap-2">
                  {isCompleted ? (
                    <CheckCircle2
                      className="size-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : isActive ? (
                    <Loader2
                      className="size-4 shrink-0 animate-spin text-blue-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="size-4 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-xs font-medium leading-tight">
                    {step.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>

        {streamError ? (
          <div className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>{streamError}</span>
            {onRetryStream ? (
              <button
                type="button"
                onClick={onRetryStream}
                className="shrink-0 font-medium underline underline-offset-4 hover:text-amber-950"
              >
                Reconectar
              </button>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
