import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ErrorState } from '@/components/layout/error-state';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { VerificationDetailWorkspace } from '@/features/verifications/verification-detail-workspace';
import { fetchBackendServer } from '@/lib/bff/backend-client';
import type { VerificationDetail } from '@/lib/types/api';

export const metadata: Metadata = {
  title: 'Detalhe da Verificação',
};

async function VerificationDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const result = await fetchBackendServer<VerificationDetail>(
    `/verifications/${encodeURIComponent(id)}`,
  );

  if (!result.ok) {
    if (result.status === 401) {
      redirect('/api/auth/logout');
    }

    const title =
      result.status === 404
        ? 'Verificação não encontrada'
        : result.status === 400
          ? 'Identificador de verificação inválido'
          : 'Não foi possível carregar a verificação';

    return (
      <ErrorState
        title={title}
        description={result.error.message}
        action={
          <Link
            href="/"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Voltar para Verificações
          </Link>
        }
      />
    );
  }

  return <VerificationDetailWorkspace initialVerification={result.data} />;
}

function VerificationDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-56 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function VerificationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<VerificationDetailSkeleton />}>
      <VerificationDetailContent paramsPromise={params} />
    </Suspense>
  );
}
