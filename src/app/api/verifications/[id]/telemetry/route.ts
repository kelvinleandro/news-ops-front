import { proxyJsonToBackend } from '@/lib/bff/backend-client';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyJsonToBackend(
    `/verifications/${encodeURIComponent(id)}/telemetry`,
  );
}
