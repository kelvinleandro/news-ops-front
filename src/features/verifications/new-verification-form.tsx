'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  FileText,
  FileUp,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatFileSize, formatInteger } from '@/lib/domain/format';
import type {
  ApiErrorResponse,
  CreateVerificationResponse,
} from '@/lib/types/api';
import { cn } from '@/lib/utils';

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export const textVerificationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'O título deve ter pelo menos 3 caracteres.')
    .max(200, 'O título deve ter no máximo 200 caracteres.'),
  text: z
    .string()
    .trim()
    .min(20, 'O texto para apuração deve ter pelo menos 20 caracteres.')
    .max(50000, 'O texto para apuração deve ter no máximo 50.000 caracteres.'),
});

export function validatePdfFile(file: File | null): string | null {
  if (!file) return 'Selecione um arquivo PDF para apuração.';
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    return 'Apenas arquivos no formato PDF (.pdf) são aceitos.';
  }
  if (file.size === 0) {
    return 'O arquivo PDF selecionado está vazio.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return 'O arquivo PDF excede o limite máximo de 10 MB.';
  }
  return null;
}

export function NewVerificationForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Text tab state
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [textErrors, setTextErrors] = useState<{
    title?: string;
    text?: string;
  }>({});
  const [textFormError, setTextFormError] = useState<string | null>(null);
  const [isSubmittingText, setIsSubmittingText] = useState(false);

  // PDF tab state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmittingPdf, setIsSubmittingPdf] = useState(false);

  async function extractErrorMessage(response: Response): Promise<string> {
    try {
      const payload = (await response.json()) as Partial<ApiErrorResponse>;
      if (typeof payload.message === 'string' && payload.message.length > 0) {
        return payload.message;
      }
    } catch {
      // Fallback below
    }
    return 'Não foi possível enviar o material para apuração.';
  }

  async function handleTextSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTextFormError(null);

    const parsed = textVerificationSchema.safeParse({ title, text });
    if (!parsed.success) {
      const nextErrors: { title?: string; text?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'title' && !nextErrors.title) {
          nextErrors.title = issue.message;
        }
        if (key === 'text' && !nextErrors.text) {
          nextErrors.text = issue.message;
        }
      }
      setTextErrors(nextErrors);
      return;
    }

    setTextErrors({});
    setIsSubmittingText(true);

    try {
      const response = await fetch('/api/verifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        setTextFormError(await extractErrorMessage(response));
        setIsSubmittingText(false);
        return;
      }

      const created = (await response.json()) as CreateVerificationResponse;
      toast.success('Apuração enfileirada com sucesso.');
      router.push(`/verifications/${created.id}`);
    } catch {
      setTextFormError('Serviço de apuração temporariamente indisponível.');
      setIsSubmittingText(false);
    }
  }

  function handleSelectPdf(file: File | null) {
    const validationError = validatePdfFile(file);
    if (validationError) {
      setPdfFile(null);
      setPdfError(validationError);
      return;
    }
    setPdfError(null);
    setPdfFile(file);
  }

  async function handlePdfSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPdfError(null);

    const fileError = validatePdfFile(pdfFile);
    if (fileError || !pdfFile) {
      setPdfError(fileError ?? 'Selecione um arquivo PDF para apuração.');
      return;
    }

    const trimmedTitle = pdfTitle.trim();
    if (trimmedTitle.length > 0 && (trimmedTitle.length < 3 || trimmedTitle.length > 200)) {
      setPdfError('O título opcional deve ter entre 3 e 200 caracteres.');
      return;
    }

    setIsSubmittingPdf(true);

    try {
      const formData = new FormData();
      formData.append('file', pdfFile);
      if (trimmedTitle.length > 0) {
        formData.append('title', trimmedTitle);
      }

      const response = await fetch('/api/verifications/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        setPdfError(await extractErrorMessage(response));
        setIsSubmittingPdf(false);
        return;
      }

      const created = (await response.json()) as CreateVerificationResponse;
      toast.success('PDF enviado e enfileirado para apuração.');
      router.push(`/verifications/${created.id}`);
    } catch {
      setPdfError('Serviço de apuração temporariamente indisponível.');
      setIsSubmittingPdf(false);
    }
  }

  return (
    <Card className="border-border bg-card shadow-none">
      <CardContent className="pt-6">
        <Tabs defaultValue="text" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:w-80">
            <TabsTrigger value="text" className="gap-1.5">
              <FileText className="size-4" aria-hidden="true" />
              Texto
            </TabsTrigger>
            <TabsTrigger value="pdf" className="gap-1.5">
              <FileUp className="size-4" aria-hidden="true" />
              Upload PDF
            </TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="mt-0">
            <form onSubmit={handleTextSubmit} noValidate className="space-y-5">
              {textFormError ? (
                <Alert
                  variant="destructive"
                  className="border-red-200 bg-red-50 text-red-900"
                >
                  <AlertCircle className="size-4 text-red-700" />
                  <AlertDescription className="text-red-900">
                    {textFormError}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="verification-title">Título da pauta</Label>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatInteger(title.trim().length)} / 200
                  </span>
                </div>
                <Input
                  id="verification-title"
                  name="title"
                  placeholder="Ex.: Declaração do secretário sobre privatização do saneamento"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  aria-invalid={Boolean(textErrors.title)}
                  disabled={isSubmittingText}
                  maxLength={200}
                />
                {textErrors.title ? (
                  <p className="text-xs text-destructive">{textErrors.title}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="verification-text">
                    Texto bruto para apuração
                  </Label>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatInteger(text.trim().length)} / 50.000
                  </span>
                </div>
                <Textarea
                  id="verification-text"
                  name="text"
                  rows={12}
                  placeholder="Cole aqui o rascunho da matéria, transcrição de entrevista, release oficial ou nota para verificação factual e análise jurídica..."
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  aria-invalid={Boolean(textErrors.text)}
                  disabled={isSubmittingText}
                  className="min-h-[240px] resize-y text-[15px] leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2">
                  {textErrors.text ? (
                    <p className="text-xs text-destructive">{textErrors.text}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Mínimo de 20 caracteres e máximo de 50.000 caracteres.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/')}
                  disabled={isSubmittingText}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSubmittingText}>
                  {isSubmittingText ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    'Iniciar apuração'
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="pdf" className="mt-0">
            <form onSubmit={handlePdfSubmit} noValidate className="space-y-5">
              {pdfError ? (
                <Alert
                  variant="destructive"
                  className="border-red-200 bg-red-50 text-red-900"
                >
                  <AlertCircle className="size-4 text-red-700" />
                  <AlertDescription className="text-red-900">
                    {pdfError}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="pdf-file-input">Arquivo PDF</Label>
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    const dropped = event.dataTransfer.files?.[0] ?? null;
                    if (dropped) handleSelectPdf(dropped);
                  }}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors duration-150',
                    isDragging
                      ? 'border-primary bg-accent/60'
                      : 'border-border bg-muted/30 hover:bg-muted/50',
                  )}
                >
                  <input
                    ref={fileInputRef}
                    id="pdf-file-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    className="sr-only"
                    onChange={(event) => {
                      const selected = event.target.files?.[0] ?? null;
                      if (selected) handleSelectPdf(selected);
                    }}
                    disabled={isSubmittingPdf}
                  />
                  <Upload
                    className="mb-2 size-6 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-foreground">
                    Arraste um arquivo PDF aqui ou{' '}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-primary underline-offset-4 hover:underline"
                      disabled={isSubmittingPdf}
                    >
                      selecione do computador
                    </button>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Formato .pdf até 10 MB, com texto selecionável (mínimo de 20
                    caracteres).
                  </p>
                </div>

                {pdfFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileUp
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {pdfFile.name}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {formatFileSize(pdfFile.size)}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Remover arquivo PDF"
                      onClick={() => {
                        setPdfFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      disabled={isSubmittingPdf}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="pdf-verification-title">
                    Título (opcional)
                  </Label>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatInteger(pdfTitle.trim().length)} / 200
                  </span>
                </div>
                <Input
                  id="pdf-verification-title"
                  name="pdfTitle"
                  placeholder="Se omitido, será usado o nome do arquivo PDF"
                  value={pdfTitle}
                  onChange={(event) => setPdfTitle(event.target.value)}
                  disabled={isSubmittingPdf}
                  maxLength={200}
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/')}
                  disabled={isSubmittingPdf}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSubmittingPdf}>
                  {isSubmittingPdf ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Enviando PDF...
                    </>
                  ) : (
                    'Enviar PDF para apuração'
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
