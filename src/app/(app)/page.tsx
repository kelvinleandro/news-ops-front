import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileSearch, Plus } from 'lucide-react';
import { EmptyState } from '@/components/layout/empty-state';
import { ErrorState } from '@/components/layout/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SummaryStrip } from '@/features/verifications/summary-strip';
import { VerificationFilters } from '@/features/verifications/verification-filters';
import { VerificationTable } from '@/features/verifications/verification-table';
import { fetchBackendServer } from '@/lib/bff/backend-client';
import {
  LEGAL_RISK_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '@/lib/domain/status';
import type {
  LegalRiskLevel,
  VerificationListResponse,
  VerificationStatus,
} from '@/lib/types/api';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Verificações',
};

const DEFAULT_PAGE_LIMIT = 20;

function parseStatusParam(value: unknown): VerificationStatus | undefined {
  if (typeof value !== 'string') return undefined;
  return value in VERIFICATION_STATUS_LABELS
    ? (value as VerificationStatus)
    : undefined;
}

function parseRiskParam(value: unknown): LegalRiskLevel | undefined {
  if (typeof value !== 'string') return undefined;
  return value in LEGAL_RISK_LABELS ? (value as LegalRiskLevel) : undefined;
}

function parsePageParam(value: unknown): number {
  if (typeof value !== 'string') return 1;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

async function VerificationsDashboardContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParamsPromise;
  const status = parseStatusParam(rawParams.status);
  const risk = parseRiskParam(rawParams.risk);
  const page = parsePageParam(rawParams.page);

  const listQuery = new URLSearchParams({
    page: String(page),
    limit: String(DEFAULT_PAGE_LIMIT),
  });
  if (status) listQuery.set('status', status);
  if (risk) listQuery.set('risk', risk);

  const [listRes, awaitingRes, highRiskRes, changesRes, totalRes] =
    await Promise.all([
      fetchBackendServer<VerificationListResponse>(
        `/verifications?${listQuery.toString()}`,
      ),
      fetchBackendServer<VerificationListResponse>(
        '/verifications?limit=1&status=AWAITING_REVIEW',
      ),
      fetchBackendServer<VerificationListResponse>(
        '/verifications?limit=1&risk=HIGH',
      ),
      fetchBackendServer<VerificationListResponse>(
        '/verifications?limit=1&status=CHANGES_REQUESTED',
      ),
      fetchBackendServer<VerificationListResponse>('/verifications?limit=1'),
    ]);

  if (!listRes.ok && listRes.status === 401) {
    redirect('/api/auth/logout');
  }

  const summaryCounts = {
    awaitingReview: awaitingRes.ok ? awaitingRes.data.total : 0,
    highRisk: highRiskRes.ok ? highRiskRes.data.total : 0,
    changesRequested: changesRes.ok ? changesRes.data.total : 0,
    total: totalRes.ok ? totalRes.data.total : 0,
  };

  const hasFilters = Boolean(status || risk);

  return (
    <div className="space-y-6">
      <SummaryStrip counts={summaryCounts} />

      <div className="flex flex-col gap-4">
        <VerificationFilters status={status} risk={risk} />

        {!listRes.ok ? (
          <ErrorState
            description={listRes.error.message}
            action={
              <Link
                href="/"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Tentar novamente
              </Link>
            }
          />
        ) : listRes.data.items.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="size-5" aria-hidden="true" />}
            title={
              hasFilters
                ? 'Nenhuma verificação encontrada para os filtros aplicados'
                : 'Nenhuma verificação cadastrada ainda'
            }
            description={
              hasFilters
                ? 'Ajuste ou limpe os filtros de status e risco jurídico para visualizar outras apurações.'
                : 'Envie um texto bruto ou documento PDF para iniciar a apuração factual e análise jurídica.'
            }
            action={
              hasFilters ? (
                <Link
                  href="/"
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Limpar filtros
                </Link>
              ) : (
                <Link
                  href="/verifications/new"
                  className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5')}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Nova Apuração
                </Link>
              )
            }
          />
        ) : (
          <VerificationTable
            items={listRes.data.items}
            total={listRes.data.total}
            page={listRes.data.page}
            limit={listRes.data.limit}
            status={status}
            risk={risk}
          />
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[86px] rounded-lg" />
        ))}
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-8 w-52 rounded-md" />
        <Skeleton className="h-8 w-44 rounded-md" />
      </div>
      <Skeleton className="h-72 w-full rounded-lg" />
    </div>
  );
}

export default function VerificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Verificações"
        description="Fila editorial de apuração factual, checagem em fontes oficiais e revisão de risco jurídico."
        actions={
          <Link
            href="/verifications/new"
            className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5')}
          >
            <Plus className="size-4" aria-hidden="true" />
            Nova Apuração
          </Link>
        }
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <VerificationsDashboardContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
