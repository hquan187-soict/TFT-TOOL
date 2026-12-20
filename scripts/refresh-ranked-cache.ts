import { ADMIN_COOKIE_NAME, createAdminSessionToken, getConfiguredAdminSecret } from '../src/lib/security/admin-auth';

async function refresh() {
  const origin = 'https://tft-tool-henna.vercel.app';
  const key = getConfiguredAdminSecret();
  if (!key) throw new Error('Missing ADMIN_SECRET_KEY');
  const response = await fetch(origin + '/api/admin/sync-status', {
    method: 'POST',
    headers: { Origin: origin, Cookie: `${ADMIN_COOKIE_NAME}=${createAdminSessionToken(key, 60)}` },
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok || (await response.json()).refreshed !== true) {
    throw new Error(`Cache refresh failed (HTTP ${response.status})`);
  }
  console.log('Ranked pages marked for refresh.');
}

refresh().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Cache refresh failed');
  process.exitCode = 1;
});
