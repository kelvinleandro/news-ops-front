import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { NewVerificationForm } from '@/features/verifications/new-verification-form';

export const metadata: Metadata = {
  title: 'Nova Apuração',
};

export default function NewVerificationPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        breadcrumb={
          <nav
            aria-label="Navegação estrutural"
            className="flex items-center gap-1"
          >
            <Link href="/" className="hover:text-foreground hover:underline">
              Verificações
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="text-foreground">Nova Apuração</span>
          </nav>
        }
        title="Nova Apuração"
        description="Envie um texto bruto ou documento PDF para extração de afirmações, checagem no acervo e avaliação de risco jurídico."
      />

      <NewVerificationForm />
    </div>
  );
}
