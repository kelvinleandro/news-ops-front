import Link from 'next/link';
import { Newspaper } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-center">
      <div className="max-w-md space-y-4">
        <div className="mx-auto flex size-11 items-center justify-center rounded-md border border-border bg-card text-primary">
          <Newspaper className="size-5" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Erro 404
        </p>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          Página não encontrada
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          O endereço solicitado não existe ou foi movido. Retorne ao painel
          principal de verificações da redação.
        </p>
        <div className="pt-2">
          <Link href="/" className={buttonVariants({ size: 'sm' })}>
            Voltar para Verificações
          </Link>
        </div>
      </div>
    </main>
  );
}
