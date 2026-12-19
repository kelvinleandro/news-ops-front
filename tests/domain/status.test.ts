import { describe, expect, it } from 'vitest';
import {
  AGENT_NAME_LABELS,
  AUDIT_ACTION_LABELS,
  CLAIM_VERDICT_LABELS,
  EVIDENCE_SOURCE_LABELS,
  getPipelineStepIndex,
  IN_PROGRESS_VERIFICATION_STATUSES,
  isInProgressStatus,
  isTerminalStatus,
  LEGAL_RISK_LABELS,
  PIPELINE_STEPS,
  TERMINAL_VERIFICATION_STATUSES,
  USER_ROLE_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '@/lib/domain/status';
import type { VerificationStatus } from '@/lib/types/api';

describe('verification status classification', () => {
  const allStatuses: VerificationStatus[] = [
    'QUEUED',
    'EXTRACTING_CLAIMS',
    'CHECKING_ARCHIVE',
    'CHECKING_OFFICIAL_SOURCES',
    'ASSESSING_LEGAL_RISK',
    'AWAITING_REVIEW',
    'CHANGES_REQUESTED',
    'APPROVED',
    'REJECTED',
    'FAILED',
  ];

  it('partitions every VerificationStatus into either in-progress or terminal without overlap', () => {
    for (const status of allStatuses) {
      const inProgress = isInProgressStatus(status);
      const terminal = isTerminalStatus(status);
      expect(inProgress !== terminal).toBe(true);
    }

    expect(
      IN_PROGRESS_VERIFICATION_STATUSES.size +
        TERMINAL_VERIFICATION_STATUSES.size,
    ).toBe(allStatuses.length);
  });

  it('orders the 4 pipeline steps matching the LangGraph execution sequence', () => {
    expect(PIPELINE_STEPS.map((step) => step.status)).toEqual([
      'EXTRACTING_CLAIMS',
      'CHECKING_ARCHIVE',
      'CHECKING_OFFICIAL_SOURCES',
      'ASSESSING_LEGAL_RISK',
    ]);

    expect(getPipelineStepIndex('QUEUED')).toBe(-1);
    expect(getPipelineStepIndex('EXTRACTING_CLAIMS')).toBe(0);
    expect(getPipelineStepIndex('CHECKING_ARCHIVE')).toBe(1);
    expect(getPipelineStepIndex('CHECKING_OFFICIAL_SOURCES')).toBe(2);
    expect(getPipelineStepIndex('ASSESSING_LEGAL_RISK')).toBe(3);
    expect(getPipelineStepIndex('AWAITING_REVIEW')).toBe(4);
    expect(getPipelineStepIndex('APPROVED')).toBe(4);
    expect(getPipelineStepIndex('FAILED')).toBe(-1);
  });

  it('provides non-empty PT-BR labels for all domain enums', () => {
    for (const status of allStatuses) {
      expect(VERIFICATION_STATUS_LABELS[status].length).toBeGreaterThan(0);
    }

    expect(Object.keys(LEGAL_RISK_LABELS)).toEqual(['LOW', 'MEDIUM', 'HIGH']);
    expect(Object.keys(CLAIM_VERDICT_LABELS)).toEqual([
      'VERIFIED',
      'CONTRADICTED',
      'UNVERIFIED',
      'INSUFFICIENT_EVIDENCE',
    ]);
    expect(Object.keys(EVIDENCE_SOURCE_LABELS)).toEqual([
      'EDITORIAL_ARCHIVE',
      'OFFICIAL_API',
      'MCP_TOOL',
    ]);
    expect(Object.keys(USER_ROLE_LABELS)).toEqual(['REPORTER', 'EDITOR']);
    expect(Object.keys(AUDIT_ACTION_LABELS)).toEqual([
      'APPROVED',
      'CHANGES_REQUESTED',
      'REJECTED',
    ]);
    expect(Object.keys(AGENT_NAME_LABELS)).toEqual([
      'EXTRACTOR',
      'EDITORIAL_MEMORY',
      'OFFICIAL_SOURCES',
      'LEGAL_RISK',
    ]);
  });
});
