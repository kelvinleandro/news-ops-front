'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, FileText, FileUp } from 'lucide-react';
import { RiskBadge, StatusBadge } from '@/components/editorial/badges';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatInteger } from '@/lib/domain/format';
import type {
  LegalRiskLevel,
  VerificationListItem,
  VerificationStatus,
} from '@/lib/types/api';
import { cn } from '@/lib/utils';

interface VerificationTableProps {
  items: VerificationListItem[];
  total: number;
  page: number;
  limit: number;
  status?: VerificationStatus;
  risk?: LegalRiskLevel;
}

function buildPageHref(
  targetPage: number,
  status?: VerificationStatus,
  risk?: LegalRiskLevel,
): string {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (risk) params.set('risk', risk);
  if (targetPage > 1) params.set('page', String(targetPage));
  const query = params.toString();
  return query ? `/?${query}` : '/';
}

export function VerificationTable({
  items,
  total,
  page,
  limit,
  status,
  risk,
}: VerificationTableProps) {
  const router = useRouter();
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              <TableHead className="w-[46%] pl-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Matéria / Título
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Risco Jurídico
              </TableHead>
              <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Atualizado em
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const href = `/verifications/${item.id}`;
              return (
                <TableRow
                  key={item.id}
                  onClick={() => router.push(href)}
                  className="cursor-pointer transition-colors duration-150 hover:bg-accent/50"
                >
                  <TableCell className="py-3.5 pl-4">
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded border border-border bg-muted/60 text-muted-foreground"
                        aria-hidden="true"
                      >
                        {item.inputType === 'PDF' ? (
                          <FileUp className="size-3.5" />
                        ) : (
                          <FileText className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={href}
                          onClick={(event) => event.stopPropagation()}
                          className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {item.title}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Badge
                            variant="outline"
                            className="rounded border-border bg-muted/50 px-1.5 py-0 font-mono text-[10px] font-medium text-muted-foreground"
                          >
                            {item.inputType === 'PDF' ? 'PDF' : 'Texto'}
                          </Badge>
                          {item.fileName ? (
                            <span className="truncate font-mono text-[11px]">
                              {item.fileName}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="py-3.5">
                    <RiskBadge risk={item.overallLegalRisk} />
                  </TableCell>
                  <TableCell className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {formatDateTime(item.updatedAt)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground sm:flex-row">
        <p className="font-mono tabular-nums">
          Mostrando {formatInteger(startItem)}–{formatInteger(endItem)} de{' '}
          {formatInteger(total)} verificações
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono tabular-nums">
            Página {page} de {totalPages}
          </span>
          <div className="flex items-center gap-1">
            {page > 1 ? (
              <Link
                href={buildPageHref(page - 1, status, risk)}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'h-7 px-2 text-xs',
                )}
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                Anterior
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'pointer-events-none h-7 px-2 text-xs opacity-50',
                )}
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                Anterior
              </span>
            )}

            {page < totalPages ? (
              <Link
                href={buildPageHref(page + 1, status, risk)}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'h-7 px-2 text-xs',
                )}
              >
                Próxima
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'pointer-events-none h-7 px-2 text-xs opacity-50',
                )}
              >
                Próxima
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
