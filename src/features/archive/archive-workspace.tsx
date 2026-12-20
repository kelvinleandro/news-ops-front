'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/layout/empty-state';
import { ErrorState } from '@/components/layout/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { IngestArticleDialog } from '@/features/archive/ingest-article-dialog';
import { useAuth } from '@/features/auth/auth-context';
import {
  formatConfidencePercent,
  formatDate,
  isValidHttpUrl,
} from '@/lib/domain/format';
import { canIngestArchive } from '@/lib/domain/rbac';
import type {
  ApiErrorResponse,
  ArchiveSearchResponse,
} from '@/lib/types/api';

const LIMIT_OPTIONS = ['5', '10', '20'] as const;

export function ArchiveWorkspace() {
  const router = useRouter();
  const { user } = useAuth();
  const canIngest = canIngestArchive(user.role);

  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState<string>('5');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [result, setResult] = useState<ArchiveSearchResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function executeSearch(searchTerm: string, searchLimit: string) {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setSearchError('Digite pelo menos 2 caracteres para consultar o acervo.');
      return;
    }

    setSearchError(null);
    setIsSearching(true);

    try {
      const params = new URLSearchParams({
        q: trimmed,
        limit: searchLimit,
      });
      const response = await fetch(`/api/archive/search?${params.toString()}`, {
        cache: 'no-store',
      });

      if (response.status === 401) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        let message = 'Não foi possível consultar o acervo editorial.';
        try {
          const payload = (await response.json()) as Partial<ApiErrorResponse>;
          if (typeof payload.message === 'string' && payload.message.length > 0) {
            message = payload.message;
          }
        } catch {
          // fallback
        }
        setSearchError(message);
        setIsSearching(false);
        return;
      }

      const data = (await response.json()) as ArchiveSearchResponse;
      setResult(data);
      setIsSearching(false);
    } catch {
      setSearchError('Serviço de acervo temporariamente indisponível.');
      setIsSearching(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeSearch(query, limit);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Acervo Editorial"
        description="Busca semântica em matérias publicadas para checagem histórica e detecção de contradições."
        actions={
          canIngest ? (
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="size-4" aria-hidden="true" />
              Adicionar Matéria ao Acervo
            </Button>
          ) : null
        }
      />

      <Card className="border-border bg-card shadow-none">
        <CardContent className="pt-6">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Pesquise por declarações, personagens, temas ou datas..."
                aria-label="Buscar no acervo editorial"
                className="pl-9"
                maxLength={500}
              />
            </div>

            <div className="flex items-center gap-2">
              <Select
                value={limit}
                onValueChange={(value) => {
                  if (value) setLimit(value);
                }}
              >
                <SelectTrigger
                  size="default"
                  className="w-36 bg-card"
                  aria-label="Limite de resultados"
                >
                  <SelectValue>{limit} resultados</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {LIMIT_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option} resultados
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button type="submit" disabled={isSearching} className="gap-1.5">
                {isSearching ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Buscando...
                  </>
                ) : (
                  'Buscar'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {searchError ? (
        <ErrorState
          title="Erro na consulta ao acervo"
          description={searchError}
          onRetry={() => void executeSearch(query, limit)}
        />
      ) : isSearching ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-lg" />
          ))}
        </div>
      ) : !result ? (
        <EmptyState
          icon={<BookOpen className="size-5" aria-hidden="true" />}
          title="Consulte o histórico da redação"
          description="Digite um tema, nome de autoridade ou trecho de declaração para recuperar precedentes relevantes do acervo."
        />
      ) : result.hits.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" aria-hidden="true" />}
          title="Nenhum trecho relevante encontrado"
          description={`Não encontramos matérias correspondentes à busca "${result.query}". Tente termos mais amplos ou outras palavras-chave.`}
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-mono font-medium text-foreground">
              {result.hits.length}
            </span>{' '}
            {result.hits.length === 1
              ? 'trecho encontrado'
              : 'trechos encontrados'}{' '}
            para <span className="font-medium text-foreground">“{result.query}”</span>
          </p>

          {result.hits.map((hit) => (
            <Card
              key={`${hit.articleId}-${hit.chunkIndex}`}
              className="border-border bg-card shadow-none"
            >
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="font-serif text-lg font-semibold leading-snug text-foreground">
                      {hit.title}
                    </h2>
                    <p className="font-mono text-xs text-muted-foreground">
                      Por {hit.author} · Publicado em{' '}
                      {formatDate(hit.publishedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="rounded border-primary/25 bg-primary/5 font-mono text-xs tabular-nums text-primary"
                    >
                      Similaridade {formatConfidencePercent(hit.similarityScore)}
                    </Badge>
                    {isValidHttpUrl(hit.url) ? (
                      <a
                        href={hit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Matéria
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>

                <blockquote className="border-l-2 border-border pl-3.5 font-serif text-[15px] italic leading-relaxed text-foreground/90">
                  “{hit.excerpt}”
                </blockquote>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {canIngest ? (
        <IngestArticleDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      ) : null}
    </div>
  );
}
