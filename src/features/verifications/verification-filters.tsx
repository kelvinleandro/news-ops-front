'use client';

import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  LEGAL_RISK_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '@/lib/domain/status';
import type { LegalRiskLevel, VerificationStatus } from '@/lib/types/api';

const ALL_VALUE = '__ALL__';

const STATUS_OPTIONS = Object.entries(VERIFICATION_STATUS_LABELS) as Array<
  [VerificationStatus, string]
>;

const RISK_OPTIONS = Object.entries(LEGAL_RISK_LABELS) as Array<
  [LegalRiskLevel, string]
>;

interface VerificationFiltersProps {
  status?: VerificationStatus;
  risk?: LegalRiskLevel;
}

export function VerificationFilters({
  status,
  risk,
}: VerificationFiltersProps) {
  const router = useRouter();
  const hasFilters = Boolean(status || risk);

  function updateFilters(next: {
    status?: VerificationStatus;
    risk?: LegalRiskLevel;
  }) {
    const params = new URLSearchParams();
    if (next.status) params.set('status', next.status);
    if (next.risk) params.set('risk', next.risk);
    const query = params.toString();
    router.push(query ? `/?${query}` : '/');
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Status
        </span>
        <Select
          value={status ?? ALL_VALUE}
          onValueChange={(value) =>
            updateFilters({
              status:
                !value || value === ALL_VALUE
                  ? undefined
                  : (value as VerificationStatus),
              risk,
            })
          }
        >
          <SelectTrigger
            size="sm"
            className="w-52 bg-card"
            aria-label="Filtrar por status"
          >
            <SelectValue>
              {status ? VERIFICATION_STATUS_LABELS[status] : 'Todos os status'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>Todos os status</SelectItem>
            {STATUS_OPTIONS.map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Risco jurídico
        </span>
        <Select
          value={risk ?? ALL_VALUE}
          onValueChange={(value) =>
            updateFilters({
              status,
              risk:
                !value || value === ALL_VALUE
                  ? undefined
                  : (value as LegalRiskLevel),
            })
          }
        >
          <SelectTrigger
            size="sm"
            className="w-44 bg-card"
            aria-label="Filtrar por risco jurídico"
          >
            <SelectValue>
              {risk ? LEGAL_RISK_LABELS[risk] : 'Todos os riscos'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>Todos os riscos</SelectItem>
            {RISK_OPTIONS.map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasFilters ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => updateFilters({})}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
          Limpar filtros
        </Button>
      ) : null}
    </div>
  );
}
