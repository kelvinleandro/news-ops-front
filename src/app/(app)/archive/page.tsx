import type { Metadata } from 'next';
import { ArchiveWorkspace } from '@/features/archive/archive-workspace';

export const metadata: Metadata = {
  title: 'Acervo Editorial',
};

export default function ArchivePage() {
  return <ArchiveWorkspace />;
}
