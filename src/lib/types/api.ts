export type UserRole = 'REPORTER' | 'EDITOR';

export type VerificationInputType = 'TEXT' | 'PDF';

export type VerificationStatus =
  | 'QUEUED'
  | 'EXTRACTING_CLAIMS'
  | 'CHECKING_ARCHIVE'
  | 'CHECKING_OFFICIAL_SOURCES'
  | 'ASSESSING_LEGAL_RISK'
  | 'AWAITING_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'FAILED';

export type ClaimVerdict =
  | 'VERIFIED'
  | 'CONTRADICTED'
  | 'UNVERIFIED'
  | 'INSUFFICIENT_EVIDENCE';

export type LegalRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type EvidenceSourceType =
  | 'EDITORIAL_ARCHIVE'
  | 'OFFICIAL_API'
  | 'MCP_TOOL';

export type AuditAction = 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';

export type AgentName =
  | 'EXTRACTOR'
  | 'EDITORIAL_MEMORY'
  | 'OFFICIAL_SOURCES'
  | 'LEGAL_RISK';

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: string;
  path: string;
}

export interface HealthResponse {
  status: 'ok' | 'error';
  checks: {
    postgres: 'up' | 'down';
    redis: 'up' | 'down';
  };
  timestamp: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface BackendLoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface BffLoginResponse {
  user: AuthUser;
}

export interface CreateArchiveArticleRequest {
  title: string;
  url?: string;
  publishedAt: string;
  author: string;
  content: string;
}

export interface CreateArchiveArticleResponse {
  id: string;
  title: string;
  url: string | null;
  publishedAt: string;
  author: string;
  chunkCount: number;
}

export interface ArchiveSearchHit {
  articleId: string;
  title: string;
  url: string | null;
  author: string;
  publishedAt: string;
  chunkIndex: number;
  excerpt: string;
  similarityScore: number;
}

export interface ArchiveSearchResponse {
  query: string;
  hits: ArchiveSearchHit[];
}

export interface CreateVerificationRequest {
  title: string;
  text: string;
}

export interface CreateVerificationResponse {
  id: string;
  title: string;
  inputType: VerificationInputType;
  fileName?: string | null;
  status: VerificationStatus;
  createdAt: string;
}

export interface VerificationListItem {
  id: string;
  title: string;
  inputType: VerificationInputType;
  fileName: string | null;
  status: VerificationStatus;
  overallLegalRisk: LegalRiskLevel | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationListResponse {
  items: VerificationListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ClaimEvidence {
  id: string;
  claimId: string;
  sourceType: EvidenceSourceType;
  sourceName: string;
  sourceRef: string | null;
  excerpt: string;
  supportsClaim: boolean;
  contradictionDetected: boolean;
  metadata?: Record<string, unknown> | null;
}

export interface VerificationClaim {
  id: string;
  verificationId: string;
  claimText: string;
  category: string;
  entities: string[];
  verdict: ClaimVerdict;
  confidence: number;
  summary: string;
  evidences: ClaimEvidence[];
}

export interface LegalFlag {
  id: string;
  verificationId: string;
  excerpt: string;
  riskType: string;
  severity: LegalRiskLevel;
  reason: string;
  requiresRightOfReply: boolean;
}

export interface AgentToolCall {
  toolName: string;
  args: Record<string, unknown>;
  ok: boolean;
  durationMs: number;
}

export interface AgentRun {
  id: string;
  verificationId: string;
  agentName: AgentName;
  model: string;
  status: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  toolCalls: AgentToolCall[];
  errorMessage: string | null;
  createdAt: string;
}

export interface TelemetrySummary {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalEstimatedCostUsd: number;
  totalLatencyMs: number;
}

export interface AuditAiSnapshot {
  previousStatus: VerificationStatus;
  overallLegalRisk: LegalRiskLevel | null;
  legalSummary: string | null;
  claimsCount: number;
  contradictedClaimsCount: number;
  legalFlagsCount: number;
}

export interface AuditHumanDecision {
  action: AuditAction;
  comment: string;
  actorId: string;
  actorEmail: string;
  actorRole: UserRole;
}

export interface AuditLog {
  id: string;
  verificationId: string;
  actorId: string;
  actorRole: UserRole;
  action: AuditAction;
  aiSnapshot: AuditAiSnapshot;
  humanDecision: AuditHumanDecision;
  comment: string;
  createdAt: string;
}

export interface VerificationDetail {
  id: string;
  title: string;
  inputType: VerificationInputType;
  rawText: string;
  fileName: string | null;
  status: VerificationStatus;
  overallLegalRisk: LegalRiskLevel | null;
  legalSummary: string | null;
  errorMessage: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  claims: VerificationClaim[];
  legalFlags: LegalFlag[];
  agentRuns: AgentRun[];
  auditLogs: AuditLog[];
  telemetrySummary: TelemetrySummary;
}

export interface VerificationProgressEvent {
  verificationId: string;
  status: VerificationStatus;
  message: string;
  timestamp: string;
}

export interface ReviewVerificationRequest {
  action: AuditAction;
  comment?: string;
}

export interface ReviewVerificationResponse {
  verificationId: string;
  status: VerificationStatus;
  auditLog: AuditLog;
}

export interface VerificationAuditResponse {
  verificationId: string;
  logs: AuditLog[];
}

export interface VerificationTelemetryResponse {
  verificationId: string;
  summary: TelemetrySummary;
  runs: AgentRun[];
}
