import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  title = 'Não foi possível carregar os dados',
  description,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50/70 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-red-200 bg-white text-red-700">
        <AlertCircle className="size-5" aria-hidden="true" />
      </div>
      <h2 className="text-sm font-semibold text-red-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-red-800/90">{description}</p>
      {action ? (
        <div className="mt-4">{action}</div>
      ) : onRetry ? (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : null}
    </div>
  );
}
