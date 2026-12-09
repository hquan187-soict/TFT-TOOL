import type { NextConfig } from 'next';

const isDevelopment = process.env.NODE_ENV === 'development';
const devScriptExtras = isDevelopment ? " 'unsafe-eval' http://localhost:8400" : '';
const devConnectExtras = isDevelopment ? ' http://localhost:8400' : '';

function resolveSupabaseOrigin(): string {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!rawUrl) return 'https://*.supabase.co';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to wildcard Supabase origin when URL is malformed
  }
  return 'https://*.supabase.co';
}

const SUPABASE_ORIGIN = resolveSupabaseOrigin();

const SECURITY_HEADERS = [
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${devScriptExtras}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      `img-src 'self' data: blob: https://raw.communitydragon.org https://cdn.communitydragon.org https://ddragon.leagueoflegends.com ${SUPABASE_ORIGIN} https://rerollcdn.com`,
      `connect-src 'self' ${SUPABASE_ORIGIN} https://raw.communitydragon.org${devConnectExtras}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: SECURITY_HEADERS,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/database',
        has: [{ type: 'query', key: 'tab', value: 'rewards' }],
        destination: '/rewards',
        permanent: false,
      },
      {
        source: '/team-builder',
        destination: '/builder',
        permanent: true,
      },
    ];
  },
  images: {
    qualities: [60, 75],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'raw.communitydragon.org',
      },
      {
        protocol: 'https',
        hostname: 'ddragon.leagueoflegends.com',
      },
      {
        protocol: 'https',
        hostname: 'rerollcdn.com',
      },
    ],
  },
};

export default nextConfig;
