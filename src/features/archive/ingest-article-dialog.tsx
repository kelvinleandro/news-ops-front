'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatInteger } from '@/lib/domain/format';
import type {
  ApiErrorResponse,
  CreateArchiveArticleResponse,
} from '@/lib/types/api';

const articleFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'O título deve ter pelo menos 5 caracteres.')
    .max(300, 'O título deve ter no máximo 300 caracteres.'),
  author: z
    .string()
    .trim()
    .min(2, 'O autor deve ter pelo menos 2 caracteres.')
    .max(120, 'O autor deve ter no máximo 120 caracteres.'),
  publishedAt: z
    .string()
    .trim()
    .min(1, 'Informe a data de publicação.')
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      'Informe uma data de publicação válida.',
    ),
  url: z
    .string()
    .trim()
    .max(500, 'A URL deve ter no máximo 500 caracteres.')
    .refine(
      (value) => value === '' || /^https?:\/\/.+/.test(value),
      'Informe uma URL válida começando com http:// ou https://.',
    ),
  content: z
    .string()
    .trim()
    .min(30, 'O conteúdo deve ter pelo menos 30 caracteres.')
    .max(100000, 'O conteúdo deve ter no máximo 100.000 caracteres.'),
});

type FieldErrors = Partial<
  Record<'title' | 'author' | 'publishedAt' | 'url' | 'content', string>
>;

interface IngestArticleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IngestArticleDialog({
  open,
  onOpenChange,
}: IngestArticleDialogProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publishedAt, setPublishedAt] = useState('');
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setTitle('');
    setAuthor('');
    setPublishedAt('');
    setUrl('');
    setContent('');
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = articleFormSchema.safeParse({
      title,
      author,
      publishedAt,
      url,
      content,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/archive/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: parsed.data.title,
          author: parsed.data.author,
          publishedAt: new Date(parsed.data.publishedAt).toISOString(),
          ...(parsed.data.url ? { url: parsed.data.url } : {}),
          content: parsed.data.content,
        }),
      });

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        let message = 'Não foi possível adicionar a matéria ao acervo.';
        try {
          const payload = (await response.json()) as Partial<ApiErrorResponse>;
          if (typeof payload.message === 'string' && payload.message.length > 0) {
            message = payload.message;
          }
        } catch {
          // fallback
        }
        setFormError(message);
        setIsSubmitting(false);
        return;
      }

      const created = (await response.json()) as CreateArchiveArticleResponse;
      toast.success(
        `Matéria indexada no acervo com ${formatInteger(created.chunkCount)} ${created.chunkCount === 1 ? 'trecho' : 'trechos'}.`,
      );
      resetForm();
      setIsSubmitting(false);
      onOpenChange(false);
    } catch {
      setFormError('Serviço de acervo temporariamente indisponível.');
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-semibold">
            Adicionar Matéria ao Acervo
          </DialogTitle>
          <DialogDescription>
            A matéria será fragmentada e indexada semanticamente para futuras
            apurações e detecção de contradições.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError ? (
            <Alert
              variant="destructive"
              className="border-red-200 bg-red-50 text-red-900"
            >
              <AlertCircle className="size-4 text-red-700" />
              <AlertDescription className="text-red-900">
                {formError}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="archive-title">Título da matéria</Label>
            <Input
              id="archive-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex.: Secretário descarta privatização do saneamento até 2028"
              aria-invalid={Boolean(fieldErrors.title)}
              disabled={isSubmitting}
              maxLength={300}
            />
            {fieldErrors.title ? (
              <p className="text-xs text-destructive">{fieldErrors.title}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="archive-author">Jornalista / Autor</Label>
              <Input
                id="archive-author"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                placeholder="Ex.: Mariana Costa"
                aria-invalid={Boolean(fieldErrors.author)}
                disabled={isSubmitting}
                maxLength={120}
              />
              {fieldErrors.author ? (
                <p className="text-xs text-destructive">{fieldErrors.author}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="archive-published-at">Data de publicação</Label>
              <Input
                id="archive-published-at"
                type="datetime-local"
                value={publishedAt}
                onChange={(event) => setPublishedAt(event.target.value)}
                aria-invalid={Boolean(fieldErrors.publishedAt)}
                disabled={isSubmitting}
              />
              {fieldErrors.publishedAt ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.publishedAt}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="archive-url">URL da matéria (opcional)</Label>
            <Input
              id="archive-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://acervo.newsops.local/politica/..."
              aria-invalid={Boolean(fieldErrors.url)}
              disabled={isSubmitting}
              maxLength={500}
            />
            {fieldErrors.url ? (
              <p className="text-xs text-destructive">{fieldErrors.url}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="archive-content">Conteúdo completo</Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {formatInteger(content.trim().length)} / 100.000
              </span>
            </div>
            <Textarea
              id="archive-content"
              rows={8}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Cole aqui o texto integral da matéria publicada..."
              aria-invalid={Boolean(fieldErrors.content)}
              disabled={isSubmitting}
              className="resize-y text-sm leading-relaxed"
            />
            {fieldErrors.content ? (
              <p className="text-xs text-destructive">{fieldErrors.content}</p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Indexando...
                </>
              ) : (
                'Salvar no acervo'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
