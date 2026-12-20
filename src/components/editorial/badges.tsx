import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Landmark,
  Loader2,
  MinusCircle,
  OctagonAlert,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  CLAIM_VERDICT_LABELS,
  EVIDENCE_SOURCE_LABELS,
  isInProgressStatus,
  LEGAL_RISK_LABELS,
  USER_ROLE_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '@/lib/domain/status';
import type {
  ClaimVerdict,
  EvidenceSourceType,
  LegalRiskLevel,
  UserRole,
  VerificationStatus,
} from '@/lib/types/api';
import { cn } from '@/lib/utils';

interface BadgeBaseProps {
  className?: string;
}

export function RiskBadge({
  risk,
  className,
}: BadgeBaseProps & { risk: LegalRiskLevel | null }) {
  if (!risk) {
    return (
      <span className={cn('font-mono text-xs text-muted-foreground', className)}>
        —
      </span>
    );
  }

  const config: Record<
    LegalRiskLevel,
    { classes: string; Icon: typeof ShieldCheck }
  > = {
    LOW: {
      classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      Icon: ShieldCheck,
    },
    MEDIUM: {
      classes: 'border-amber-200 bg-amber-50 text-amber-800',
      Icon: ShieldAlert,
    },
    HIGH: {
      classes: 'border-red-700 bg-red-700 text-white',
      Icon: OctagonAlert,
    },
  };

  const { classes, Icon } = config[risk];

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium',
        classes,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{LEGAL_RISK_LABELS[risk]}</span>
    </Badge>
  );
}

export function VerdictBadge({
  verdict,
  className,
}: BadgeBaseProps & { verdict: ClaimVerdict }) {
  const config: Record<
    ClaimVerdict,
    { classes: string; Icon: typeof CheckCircle2 }
  > = {
    CONTRADICTED: {
      classes: 'border-red-700 bg-red-700 text-white',
      Icon: AlertTriangle,
    },
    VERIFIED: {
      classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      Icon: CheckCircle2,
    },
    UNVERIFIED: {
      classes: 'border-amber-200 bg-amber-50 text-amber-800',
      Icon: HelpCircle,
    },
    INSUFFICIENT_EVIDENCE: {
      classes: 'border-slate-300 bg-slate-100 text-slate-700',
      Icon: MinusCircle,
    },
  };

  const { classes, Icon } = config[verdict];

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium',
        classes,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{CLAIM_VERDICT_LABELS[verdict]}</span>
    </Badge>
  );
}

export function StatusBadge({
  status,
  className,
}: BadgeBaseProps & { status: VerificationStatus }) {
  const inProgress = isInProgressStatus(status);

  let classes = 'border-slate-300 bg-slate-100 text-slate-700';
  let Icon: typeof Clock | null = null;

  if (inProgress) {
    classes = 'border-blue-200 bg-blue-50 text-blue-800';
    Icon = Loader2;
  } else if (status === 'AWAITING_REVIEW') {
    classes = 'border-slate-300 bg-slate-100 text-slate-800';
    Icon = Clock;
  } else if (status === 'CHANGES_REQUESTED') {
    classes = 'border-amber-200 bg-amber-50 text-amber-800';
    Icon = AlertTriangle;
  } else if (status === 'APPROVED') {
    classes = 'border-emerald-200 bg-emerald-50 text-emerald-800';
    Icon = CheckCircle2;
  } else if (status === 'REJECTED' || status === 'FAILED') {
    classes = 'border-red-200 bg-red-50 text-red-800';
    Icon = XCircle;
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium',
        classes,
        className,
      )}
    >
      {Icon ? (
        <Icon
          className={cn('size-3 shrink-0', inProgress && 'animate-spin')}
          aria-hidden="true"
        />
      ) : null}
      <span>{VERIFICATION_STATUS_LABELS[status]}</span>
    </Badge>
  );
}

export function SourceBadge({
  sourceType,
  className,
}: BadgeBaseProps & { sourceType: EvidenceSourceType }) {
  const icons: Record<EvidenceSourceType, typeof BookOpen> = {
    EDITORIAL_ARCHIVE: BookOpen,
    OFFICIAL_API: Landmark,
    MCP_TOOL: Globe,
  };

  const Icon = icons[sourceType];

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 rounded border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700',
        className,
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>{EVIDENCE_SOURCE_LABELS[sourceType]}</span>
    </Badge>
  );
}

export function RoleBadge({
  role,
  className,
}: BadgeBaseProps & { role: UserRole }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'rounded px-1.5 py-0 text-[11px] font-medium',
        role === 'EDITOR'
          ? 'border-primary/25 bg-primary/10 text-primary'
          : 'border-border bg-muted text-foreground',
        className,
      )}
    >
      {USER_ROLE_LABELS[role]}
    </Badge>
  );
}
