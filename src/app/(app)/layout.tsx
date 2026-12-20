import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Topbar } from '@/components/layout/topbar';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthProvider } from '@/features/auth/auth-context';
import { fetchBackendServer } from '@/lib/bff/backend-client';
import type { AuthUser } from '@/lib/types/api';

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await fetchBackendServer<AuthUser>('/auth/me');

  if (!result.ok) {
    redirect('/api/auth/logout');
  }

  return (
    <AuthProvider user={result.data}>
      <div className="flex min-h-screen flex-col bg-background">
        <Topbar user={result.data} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}

function AppShellFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="h-14 border-b border-border bg-card" />
      <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
