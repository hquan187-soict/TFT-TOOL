import type { NextConfig } from 'next';
import fs from 'node:fs';

// Fix Node v24 Windows bug where readlink throws EISDIR instead of EINVAL on regular files
function patchReadlinkError(err: unknown) {
  if (err && typeof err === 'object' && 'code' in err && (err as { code: string }).code === 'EISDIR') {
    (err as { code: string }).code = 'EINVAL';
  }
}

const origReadlink = fs.readlink;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(fs as any).readlink = function (...args: any[]) {
  const cb = args[args.length - 1];
  if (typeof cb === 'function') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    args[args.length - 1] = function (err: any, ...rest: any[]) {
      patchReadlinkError(err);
      return cb.call(this, err, ...rest);
    };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (origReadlink as any).apply(this, args);
};

const origReadlinkSync = fs.readlinkSync;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(fs as any).readlinkSync = function (...args: any[]) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (origReadlinkSync as any).apply(this, args);
  } catch (err: unknown) {
    patchReadlinkError(err);
    throw err;
  }
};

if (fs.promises && fs.promises.readlink) {
  const origPromisesReadlink = fs.promises.readlink;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fs.promises.readlink = async function (...args: any[]) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return await (origPromisesReadlink as any).apply(this, args);
    } catch (err: unknown) {
      patchReadlinkError(err);
      throw err;
    }
  };
}

// Dev-only allowance so impeccable live mode can load. Guarded by NODE_ENV.
const __impeccableLiveDev =
  process.env.NODE_ENV === "development" ? " http://localhost:8400" : "";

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
      `script-src 'self' 'unsafe-inline' 'unsafe-eval'${__impeccableLiveDev}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://raw.communitydragon.org https://cdn.communitydragon.org https://ddragon.leagueoflegends.com https://*.supabase.co https://rerollcdn.com",
      `connect-src 'self' https://*.supabase.co https://raw.communitydragon.org${__impeccableLiveDev}`,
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
        source: '/team-builder',
        destination: '/builder',
        permanent: true,
      },
    ];
  },
  images: {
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
