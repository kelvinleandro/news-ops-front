import { describe, expect, it } from 'vitest';
import {
  createSseParser,
  parseVerificationProgressEvent,
} from '@/lib/sse/parse-sse';

describe('createSseParser', () => {
  it('parses a complete verification.progress frame', () => {
    const parser = createSseParser();
    const frames = parser.feed(
      'event: verification.progress\ndata: {"verificationId":"v-1","status":"CHECKING_ARCHIVE","message":"Consultando acervo...","timestamp":"2026-12-20T12:00:00.000Z"}\n\n',
    );

    expect(frames).toHaveLength(1);
    const event = parseVerificationProgressEvent(frames[0]);
    expect(event).toEqual({
      verificationId: 'v-1',
      status: 'CHECKING_ARCHIVE',
      message: 'Consultando acervo...',
      timestamp: '2026-12-20T12:00:00.000Z',
    });
  });

  it('reassembles frames fragmented across arbitrary chunks', () => {
    const parser = createSseParser();

    expect(parser.feed('event: verification.prog')).toEqual([]);
    expect(
      parser.feed('ress\ndata: {"verificationId":"v-2","status":"EXTRACT'),
    ).toEqual([]);

    const frames = parser.feed(
      'ING_CLAIMS","message":"Extraindo...","timestamp":"2026-12-20T12:00:01.000Z"}\n\n',
    );

    expect(frames).toHaveLength(1);
    expect(parseVerificationProgressEvent(frames[0])?.status).toBe(
      'EXTRACTING_CLAIMS',
    );
  });

  it('handles multiple events in the same chunk and ignores comments with CRLF', () => {
    const parser = createSseParser();
    const payload = [
      ': keep-alive',
      '',
      'event: verification.progress',
      'data: {"verificationId":"v-3","status":"CHECKING_OFFICIAL_SOURCES","message":"Consultando IBGE...","timestamp":"2026-12-20T12:00:02.000Z"}',
      '',
      'event: verification.progress',
      'data: {"verificationId":"v-3","status":"AWAITING_REVIEW","message":"Concluído","timestamp":"2026-12-20T12:00:08.000Z"}',
      '',
      '',
    ].join('\r\n');

    const frames = parser.feed(payload);
    expect(frames).toHaveLength(2);
    expect(frames.map((frame) => parseVerificationProgressEvent(frame)?.status)).toEqual([
      'CHECKING_OFFICIAL_SOURCES',
      'AWAITING_REVIEW',
    ]);
  });

  it('flushes trailing frame on stream end and ignores malformed JSON safely', () => {
    const parser = createSseParser();
    expect(
      parser.feed('event: verification.progress\ndata: {invalid-json'),
    ).toEqual([]);
    const flushed = parser.flush();
    expect(flushed).toHaveLength(1);
    expect(parseVerificationProgressEvent(flushed[0])).toBeNull();
  });
});
