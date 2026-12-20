import Link from 'next/link';
import { formatInteger } from '@/lib/domain/format';
import { cn } from '@/lib/utils';

export interface VerificationSummaryCounts {
  awaitingReview: number;
  highRisk: number;
  changesRequested: number;
  total: number;
}

interface SummaryStripProps {
  counts: VerificationSummaryCounts;
}

export function SummaryStrip({ counts }: SummaryStripProps) {
  const items = [
    {
      label: 'Aguardando revisão',
      value: counts.awaitingReview,
      href: '/?status=AWAITING_REVIEW',
      highlightDanger: false,
    },
    {
      label: 'Risco alto',
      value: counts.highRisk,
      href: '/?risk=HIGH',
      highlightDanger: counts.highRisk > 0,
    },
    {
      label: 'Ajustes solicitados',
      value: counts.changesRequested,
      href: '/?status=CHANGES_REQUESTED',
      highlightDanger: false,
    },
    {
      label: 'Total de verificações',
      value: counts.total,
      href: '/',
      highlightDanger: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className="group rounded-lg border border-border bg-card p-4 transition-colors duration-150 hover:border-primary/40 hover:bg-accent/40"
        >
          <p className="text-xs font-medium text-muted-foreground">
            {item.label}
          </p>
          <p
            className={cn(
              'mt-1.5 font-mono text-2xl font-semibold tabular-nums tracking-tight',
              item.highlightDanger ? 'text-red-700' : 'text-foreground',
            )}
          >
            {formatInteger(item.value)}
          </p>
        </Link>
      ))}
    </div>
  );
}
