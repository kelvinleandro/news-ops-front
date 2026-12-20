'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Newspaper, Plus } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { UserMenu } from '@/components/layout/user-menu';
import type { AuthUser } from '@/lib/types/api';
import { cn } from '@/lib/utils';

interface TopbarProps {
  user: AuthUser;
}

const NAV_ITEMS = [
  { href: '/', label: 'Verificações' },
  { href: '/archive', label: 'Acervo Editorial' },
] as const;

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/') {
    return pathname === '/' || pathname.startsWith('/verifications');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Topbar({ user }: TopbarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-primary transition-colors duration-150 hover:opacity-90"
          >
            <Newspaper className="size-5" aria-hidden="true" />
            <span className="font-serif text-lg font-semibold tracking-tight">
              NewsOps
            </span>
          </Link>

          <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-14 items-center px-3 text-sm font-medium transition-colors duration-150',
                    active
                      ? 'text-primary after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/verifications/new"
            className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5')}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Nova Apuração</span>
            <span className="sm:hidden">Nova</span>
          </Link>
          <UserMenu user={user} />
        </div>
      </div>

      <nav
        aria-label="Navegação móvel"
        className="flex items-center gap-1 border-t border-border px-4 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative inline-flex h-10 items-center px-3 text-xs font-medium transition-colors duration-150',
                active
                  ? 'text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
