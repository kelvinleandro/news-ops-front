import type {
  AgentName,
  AuditAction,
  ClaimVerdict,
  EvidenceSourceType,
  LegalRiskLevel,
  UserRole,
  VerificationStatus,
} from '@/lib/types/api';

export const IN_PROGRESS_VERIFICATION_STATUSES: ReadonlySet<VerificationStatus> =
  new Set([
    'QUEUED',
    'EXTRACTING_CLAIMS',
    'CHECKING_ARCHIVE',
    'CHECKING_OFFICIAL_SOURCES',
    'ASSESSING_LEGAL_RISK',
  ]);

export const TERMINAL_VERIFICATION_STATUSES: ReadonlySet<VerificationStatus> =
  new Set([
    'AWAITING_REVIEW',
    'CHANGES_REQUESTED',
    'APPROVED',
    'REJECTED',
    'FAILED',
  ]);

export function isInProgressStatus(status: VerificationStatus): boolean {
  return IN_PROGRESS_VERIFICATION_STATUSES.has(status);
}

export function isTerminalStatus(status: VerificationStatus): boolean {
  return TERMINAL_VERIFICATION_STATUSES.has(status);
}

export interface PipelineStepDefinition {
  status: Extract<
    VerificationStatus,
    | 'EXTRACTING_CLAIMS'
    | 'CHECKING_ARCHIVE'
    | 'CHECKING_OFFICIAL_SOURCES'
    | 'ASSESSING_LEGAL_RISK'
  >;
  agentName: AgentName;
  label: string;
  description: string;
}

export const PIPELINE_STEPS: readonly PipelineStepDefinition[] = [
  {
    status: 'EXTRACTING_CLAIMS',
    agentName: 'EXTRACTOR',
    label: 'Extração de afirmações',
    description: 'Isolando afirmações factuais, entidades, datas e números.',
  },
  {
    status: 'CHECKING_ARCHIVE',
    agentName: 'EDITORIAL_MEMORY',
    label: 'Acervo editorial',
    description: 'Consultando histórico interno em busca de precedentes e contradições.',
  },
  {
    status: 'CHECKING_OFFICIAL_SOURCES',
    agentName: 'OFFICIAL_SOURCES',
    label: 'Fontes oficiais e portais',
    description: 'Cruzando dados em APIs públicas brasileiras e portais de notícias.',
  },
  {
    status: 'ASSESSING_LEGAL_RISK',
    agentName: 'LEGAL_RISK',
    label: 'Risco jurídico',
    description: 'Avaliando calúnia, difamação e necessidade de ouvir o outro lado.',
  },
] as const;

export function getPipelineStepIndex(status: VerificationStatus): number {
  if (status === 'QUEUED') return -1;
  const index = PIPELINE_STEPS.findIndex((step) => step.status === status);
  if (index !== -1) return index;
  if (status === 'FAILED') return -1;
  return PIPELINE_STEPS.length;
}

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  QUEUED: 'Na fila',
  EXTRACTING_CLAIMS: 'Extraindo afirmações',
  CHECKING_ARCHIVE: 'Consultando acervo',
  CHECKING_OFFICIAL_SOURCES: 'Fontes oficiais',
  ASSESSING_LEGAL_RISK: 'Avaliando risco jurídico',
  AWAITING_REVIEW: 'Aguardando revisão',
  CHANGES_REQUESTED: 'Ajustes solicitados',
  APPROVED: 'Aprovada',
  REJECTED: 'Rejeitada',
  FAILED: 'Falha na apuração',
};

export const LEGAL_RISK_LABELS: Record<LegalRiskLevel, string> = {
  LOW: 'Risco Baixo',
  MEDIUM: 'Risco Médio',
  HIGH: 'Risco Alto',
};

export const CLAIM_VERDICT_LABELS: Record<ClaimVerdict, string> = {
  VERIFIED: 'Verificada',
  CONTRADICTED: 'Contradita',
  UNVERIFIED: 'Não verificada',
  INSUFFICIENT_EVIDENCE: 'Evidência insuficiente',
};

export const EVIDENCE_SOURCE_LABELS: Record<EvidenceSourceType, string> = {
  EDITORIAL_ARCHIVE: 'Acervo Editorial',
  OFFICIAL_API: 'Fonte Oficial',
  MCP_TOOL: 'Portais de Notícias',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  REPORTER: 'Repórter',
  EDITOR: 'Editor',
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  APPROVED: 'Aprovada',
  CHANGES_REQUESTED: 'Ajustes solicitados',
  REJECTED: 'Rejeitada',
};

export const AGENT_NAME_LABELS: Record<AgentName, string> = {
  EXTRACTOR: 'Extrator de Afirmações',
  EDITORIAL_MEMORY: 'Memória Editorial (RAG)',
  OFFICIAL_SOURCES: 'Fontes Oficiais & MCP',
  LEGAL_RISK: 'Avaliação Jurídica',
};
