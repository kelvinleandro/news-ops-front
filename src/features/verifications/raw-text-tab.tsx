'use client';

import { useState } from 'react';
import { Check, Copy, FileText, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatInteger } from '@/lib/domain/format';
import type { VerificationInputType } from '@/lib/types/api';

interface RawTextTabProps {
  rawText: string;
  inputType: VerificationInputType;
  fileName: string | null;
}

export function RawTextTab({
  rawText,
  inputType,
  fileName,
}: RawTextTabProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      toast.success('Texto original copiado.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar o texto.');
    }
  }

  return (
    <Card className="border-border bg-card shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
            {inputType === 'PDF' ? (
              <FileUp className="size-4 text-muted-foreground" aria-hidden="true" />
            ) : (
              <FileText
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <span>Material submetido para apuração</span>
          </CardTitle>
          <p className="font-mono text-xs text-muted-foreground">
            {inputType === 'PDF' && fileName ? `${fileName} · ` : ''}
            {formatInteger(rawText.length)} caracteres
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="gap-1.5"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-700" aria-hidden="true" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="size-3.5" aria-hidden="true" />
              Copiar texto
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="max-w-[70ch] whitespace-pre-wrap text-[15px] leading-7 text-foreground">
          {rawText}
        </div>
      </CardContent>
    </Card>
  );
}
