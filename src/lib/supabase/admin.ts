import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Service Role Supabase client with administrative privileges.
 * WARNING: NEVER expose this client or SUPABASE_SERVICE_ROLE_KEY to the browser.
 * Use strictly in server routes, server actions, or automation scripts.
 */
let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!rawUrl || !rawKey) {
    throw new Error(
      '[Supabase Admin] Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY environment variables.'
    );
  }

  // Sanitize URL (remove trailing slashes and surrounding quotes/whitespace)
  const cleanUrl = rawUrl.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  const cleanKey = rawKey.trim().replace(/^["']|["']$/g, '');

  cachedAdminClient = createClient(cleanUrl, cleanKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    db: {
      schema: 'public',
    },
  });

  return cachedAdminClient;
}
