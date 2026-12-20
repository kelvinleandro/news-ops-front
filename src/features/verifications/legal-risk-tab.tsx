import { OctagonAlert, Scale, ShieldCheck } from 'lucide-react';
import { RiskBadge } from '@/components/editorial/badges';
import { EmptyState } from '@/components/layout/empty-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { isInProgressStatus } from '@/lib/domain/status';
import type {
  LegalFlag,
  LegalRiskLevel,
  VerificationStatus,
} from '@/lib/types/api';
import { cn } from '@/lib/utils';

const RISK_TYPE_LABELS: Record<string, string> = {
  CALUMNY: 'Calúnia',
  DEFAMATION: 'Difamação',
  INJURY: 'Injúria',
  UNSUBSTANTIATED_ACCUSATION: 'Acusação sem prova',
  RIGHT_OF_REPLY: 'Direito de resposta',
  PRIVACY: 'Privacidade',
};

const SEVERITY_ORDER: Record<LegalRiskLevel, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

function formatRiskType(riskType: string): string {
  return RISK_TYPE_LABELS[riskType] ?? riskType.replace(/_/g, ' ');
}

interface LegalRiskTabProps {
  overallLegalRisk: LegalRiskLevel | null;
  legalSummary: string | null;
  legalFlags: LegalFlag[];
  status: VerificationStatus;
}

export function LegalRiskTab({
  overallLegalRisk,
  legalSummary,
  legalFlags,
  status,
}: LegalRiskTabProps) {
  const inProgress = isInProgressStatus(status);
  const requiresReplyCount = legalFlags.filter(
    (flag) => flag.requiresRightOfReply,
  ).length;

  const sortedFlags = [...legalFlags].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <div className="space-y-4">
      <Card className="border-border bg-card shadow-none">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Scale
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <span>Parecer de Risco Jurídico</span>
            </CardTitle>
            <RiskBadge risk={overallLegalRisk} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <p className="text-sm leading-relaxed text-foreground">
            {legalSummary ||
              (inProgress
                ? 'A avaliação jurídica será consolidada ao término do pipeline.'
                : 'Nenhum apontamento jurídico adicional registrado para esta matéria.')}
          </p>

          {requiresReplyCount > 0 ? (
            <Alert
              variant="destructive"
              className="border-red-300 bg-red-50 text-red-900"
            >
              <OctagonAlert className="size-4 text-red-700" />
              <AlertTitle className="font-semibold text-red-900">
                Obrigatório ouvir o outro lado
              </AlertTitle>
              <AlertDescription className="text-red-800">
                {requiresReplyCount === 1
                  ? 'Foi identificado 1 trecho que exige contraditório / direito de resposta antes da publicação.'
                  : `Foram identificados ${requiresReplyCount} trechos que exigem contraditório / direito de resposta antes da publicação.`}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      {sortedFlags.length === 0 ? (
        <EmptyState
          icon={
            <ShieldCheck
              className="size-5 text-emerald-700"
              aria-hidden="true"
            />
          }
          title={
            inProgress
              ? 'Avaliando riscos jurídicos...'
              : 'Nenhum alerta jurídico identificado'
          }
          description={
            inProgress
              ? 'O agente jurídico está analisando possíveis riscos de calúnia, difamação e necessidade de contraditório.'
              : 'Não foram encontrados trechos com risco jurídico elevado ou necessidade de direito de resposta.'
          }
        />
      ) : (
        <div className="space-y-3">
          {sortedFlags.map((flag) => {
            const isCritical =
              flag.severity === 'HIGH' || flag.requiresRightOfReply;
            return (
              <Card
                key={flag.id}
                className={cn(
                  'border-border bg-card shadow-none',
                  isCritical && 'border-l-[3px] border-l-red-700',
                )}
              >
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <RiskBadge risk={flag.severity} />
                      <Badge
                        variant="outline"
                        className="rounded border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground"
                      >
                        {formatRiskType(flag.riskType)}
                      </Badge>
                    </div>

                    {flag.requiresRightOfReply ? (
                      <span className="inline-flex items-center gap-1 rounded bg-red-700 px-2 py-0.5 text-xs font-medium text-white">
                        <OctagonAlert className="size-3" aria-hidden="true" />
                        Obrigatório ouvir o outro lado
                      </span>
                    ) : null}
                  </div>

                  <blockquote className="border-l-2 border-red-300 bg-red-50/40 py-2 pr-3 pl-3 font-serif text-[15px] italic leading-relaxed text-foreground">
                    “{flag.excerpt}”
                  </blockquote>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {flag.reason}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
