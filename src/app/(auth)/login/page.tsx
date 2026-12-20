import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Newspaper } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LoginForm } from '@/features/auth/login-form';

export const metadata: Metadata = {
  title: 'Entrar',
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-primary">
            <Newspaper className="size-6" aria-hidden="true" />
            <span className="font-serif text-2xl font-semibold tracking-tight">
              NewsOps
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Copiloto interno de apuração factual e revisão editorial
          </p>
        </div>

        <Card className="border-border bg-card shadow-none">
          <CardHeader className="space-y-1">
            <CardTitle className="font-serif text-xl font-semibold">
              Acesso à redação
            </CardTitle>
            <CardDescription>
              Informe suas credenciais editoriais para continuar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <div className="space-y-4">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              }
            >
              <LoginForm />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
