import type { VerificationProgressEvent } from '@/lib/types/api';

export interface SseFrame {
  event: string;
  data: string;
}

export interface SseParser {
  feed: (chunk: string) => SseFrame[];
  flush: () => SseFrame[];
}

function parseBlock(rawBlock: string): SseFrame | null {
  const lines = rawBlock.split('\n');
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const rawLine of lines) {
    if (!rawLine || rawLine.startsWith(':')) continue;

    const colonIndex = rawLine.indexOf(':');
    const field = colonIndex === -1 ? rawLine : rawLine.slice(0, colonIndex);
    let value = colonIndex === -1 ? '' : rawLine.slice(colonIndex + 1);
    if (value.startsWith(' ')) {
      value = value.slice(1);
    }

    if (field === 'event') {
      eventName = value || 'message';
    } else if (field === 'data') {
      dataLines.push(value);
    }
  }

  if (dataLines.length === 0) return null;

  return {
    event: eventName,
    data: dataLines.join('\n'),
  };
}

export function createSseParser(): SseParser {
  let buffer = '';

  function drain(finalize: boolean): SseFrame[] {
    const normalized = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = normalized.split('\n\n');

    if (!finalize) {
      buffer = blocks.pop() ?? '';
    } else {
      buffer = '';
    }

    const frames: SseFrame[] = [];
    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;
      const frame = parseBlock(block);
      if (frame) frames.push(frame);
    }

    return frames;
  }

  return {
    feed(chunk: string): SseFrame[] {
      if (!chunk) return [];
      buffer += chunk;
      return drain(false);
    },
    flush(): SseFrame[] {
      if (!buffer.trim()) {
        buffer = '';
        return [];
      }
      return drain(true);
    },
  };
}

export function parseVerificationProgressEvent(
  frame: SseFrame,
): VerificationProgressEvent | null {
  if (frame.event !== 'verification.progress' && frame.event !== 'message') {
    return null;
  }

  try {
    const parsed = JSON.parse(frame.data) as Partial<VerificationProgressEvent>;
    if (
      typeof parsed.verificationId === 'string' &&
      typeof parsed.status === 'string' &&
      typeof parsed.message === 'string' &&
      typeof parsed.timestamp === 'string'
    ) {
      return parsed as VerificationProgressEvent;
    }
    return null;
  } catch {
    return null;
  }
}
