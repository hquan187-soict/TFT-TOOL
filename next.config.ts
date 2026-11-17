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

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
