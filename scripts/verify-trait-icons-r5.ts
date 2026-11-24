import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SET19_EMBLEMS, SET19_TRAITS } from '../src/lib/adapters/set19-ground-truth';
import { TraitIcon } from '../src/components/ui/TraitIcon';

const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_TRAITS_DIR = path.join(REPO_ROOT, 'public', 'traits');
const BACKUP_TRAITS_DIR = path.join(REPO_ROOT, 'backups', 'traits-raw');
const SUBDIRS = ['origins', 'classes', 'unique'] as const;

function readPngHeader(filePath: string): {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
} {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  assert.deepEqual(
    sig,
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    `Invalid PNG signature: ${filePath}`
  );
  const chunkType = buf.subarray(12, 16).toString('ascii');
  assert.equal(chunkType, 'IHDR', `Expected IHDR chunk first: ${filePath}`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf.readUInt8(24);
  const colorType = buf.readUInt8(25);
  return { width, height, bitDepth, colorType };
}

function collectTraitPngs(rootDir: string): string[] {
  const rels: string[] = [];
  for (const sub of SUBDIRS) {
    const dir = path.join(rootDir, sub);
    if (!fs.existsSync(dir)) continue;
    for (const fn of fs.readdirSync(dir).sort()) {
      if (fn.endsWith('.png')) {
        rels.push(`${sub}/${fn}`);
      }
    }
  }
  return rels;
}

function walkSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function main() {
  // 1. All SET19_TRAITS & SET19_EMBLEMS trait icon URLs resolve to existing files in public/traits/
  for (const trait of SET19_TRAITS) {
    assert.ok(
      trait.iconUrl.startsWith('/traits/'),
      `Trait ${trait.id} iconUrl must start with /traits/: ${trait.iconUrl}`
    );
    const absPath = path.join(REPO_ROOT, 'public', trait.iconUrl);
    assert.ok(fs.existsSync(absPath), `Missing trait PNG for ${trait.id}: ${absPath}`);
  }

  for (const emblem of SET19_EMBLEMS) {
    assert.ok(
      emblem.traitIconUrl.startsWith('/traits/'),
      `Emblem ${emblem.id} traitIconUrl must start with /traits/: ${emblem.traitIconUrl}`
    );
    const absPath = path.join(REPO_ROOT, 'public', emblem.traitIconUrl);
    assert.ok(fs.existsSync(absPath), `Missing emblem trait PNG for ${emblem.id}: ${absPath}`);
  }
  console.log(
    `PASS [1/6]: ${SET19_TRAITS.length} SET19_TRAITS + ${SET19_EMBLEMS.length} SET19_EMBLEMS resolve to public/traits/`
  );

  // 2. All 49 PNGs in public/traits/ have matching 49 raw backups in backups/traits-raw/
  const publicPngs = collectTraitPngs(PUBLIC_TRAITS_DIR);
  const backupPngs = collectTraitPngs(BACKUP_TRAITS_DIR);
  assert.equal(publicPngs.length, 49, `Expected 49 PNGs in public/traits, got ${publicPngs.length}`);
  assert.equal(backupPngs.length, 49, `Expected 49 PNGs in backups/traits-raw, got ${backupPngs.length}`);
  assert.deepEqual(publicPngs, backupPngs, 'public/traits and backups/traits-raw file lists differ');

  for (const rel of publicPngs) {
    const pubHdr = readPngHeader(path.join(PUBLIC_TRAITS_DIR, rel));
    assert.equal(pubHdr.width, 64, `${rel} width must be 64`);
    assert.equal(pubHdr.height, 64, `${rel} height must be 64`);
    assert.equal(pubHdr.bitDepth, 8, `${rel} bitDepth must be 8`);
    assert.equal(pubHdr.colorType, 6, `${rel} colorType must be 6 (RGBA)`);

    const bakHdr = readPngHeader(path.join(BACKUP_TRAITS_DIR, rel));
    assert.equal(bakHdr.width, 64, `backup ${rel} width must be 64`);
    assert.equal(bakHdr.height, 64, `backup ${rel} height must be 64`);
    assert.equal(bakHdr.colorType, 2, `backup ${rel} colorType must be 2 (raw RGB)`);
  }
  console.log('PASS [2/6]: 49/49 public/traits/*.png are 64x64 RGBA (ct=6) with 49/49 raw RGB backups (ct=2)');

  // 3. Shared components & TraitBadgeHex compatibility API exist
  const traitIconPath = path.join(REPO_ROOT, 'src', 'components', 'ui', 'TraitIcon.tsx');
  const traitBadgePath = path.join(REPO_ROOT, 'src', 'components', 'ui', 'TraitBadge.tsx');
  const traitBadgeHexPath = path.join(REPO_ROOT, 'src', 'components', 'comps', 'TraitBadgeHex.tsx');

  for (const p of [traitIconPath, traitBadgePath, traitBadgeHexPath]) {
    assert.ok(fs.existsSync(p), `Missing required component: ${p}`);
  }

  const traitIconSrc = fs.readFileSync(traitIconPath, 'utf8');
  assert.match(traitIconSrc, /export const TraitIcon/, 'TraitIcon.tsx must export TraitIcon');
  assert.match(traitIconSrc, /variant\?:\s*TraitIconVariant/, 'TraitIconProps must expose variant');
  assert.match(traitIconSrc, /tone\?:\s*TraitIconTone/, 'TraitIconProps must expose tone');

  const traitBadgeSrc = fs.readFileSync(traitBadgePath, 'utf8');
  assert.match(traitBadgeSrc, /export const TraitBadge/, 'TraitBadge.tsx must export TraitBadge');

  const traitBadgeHexSrc = fs.readFileSync(traitBadgeHexPath, 'utf8');
  assert.match(
    traitBadgeHexSrc,
    /export interface TraitBadgeHexProps/,
    'TraitBadgeHex.tsx must export TraitBadgeHexProps'
  );
  assert.match(
    traitBadgeHexSrc,
    /export const TraitBadgeHex/,
    'TraitBadgeHex.tsx must export TraitBadgeHex'
  );
  assert.match(
    traitBadgeHexSrc,
    /<TraitBadge\b/,
    'TraitBadgeHex.tsx must delegate to shared <TraitBadge />'
  );
  console.log('PASS [3/6]: TraitIcon, TraitBadge, and TraitBadgeHex compatibility exports verified');

  // 4. Zero stale local duplicate wrappers in src/
  const stalePattern = /\b(TraitIconBox|TraitPillIcon|TraitBadgeIcon|TraitThumb)\b/;
  const srcFiles = walkSourceFiles(path.join(REPO_ROOT, 'src'));
  const staleHits: string[] = [];
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (stalePattern.test(content)) {
      staleHits.push(path.relative(REPO_ROOT, file));
    }
  }
  assert.deepEqual(staleHits, [], `Found stale trait wrapper identifiers in: ${staleHits.join(', ')}`);
  console.log('PASS [4/6]: Zero stale local duplicate trait wrappers across src/');

  // 5. No invalid Tailwind v3 /12 or /18 opacity modifiers (or non-multiple-of-5 opacity modifiers) in TraitIcon.tsx / TraitBadge.tsx
  const traitsCodexPath = path.join(REPO_ROOT, 'src', 'components', 'database', 'TraitsCodexTab.tsx');
  const traitsCodexSrc = fs.readFileSync(traitsCodexPath, 'utf8');
  const invalidOpacityPattern = /\b(?:bg|border|text)-[a-z]+-\d+\/(12|18)\b/g;

  for (const [label, srcText] of [
    ['TraitIcon.tsx', traitIconSrc],
    ['TraitBadge.tsx', traitBadgeSrc],
    ['TraitsCodexTab.tsx', traitsCodexSrc],
  ] as const) {
    const badMatches = srcText.match(invalidOpacityPattern) ?? [];
    assert.deepEqual(
      badMatches,
      [],
      `Found invalid Tailwind v3 opacity modifier(s) in ${label}: ${badMatches.join(', ')}`
    );
  }

  const colorOpacityPattern = /\b(?:bg|border|text)-[a-z]+-\d+\/(\d+)\b/g;
  for (const [label, srcText] of [
    ['TraitIcon.tsx', traitIconSrc],
    ['TraitBadge.tsx', traitBadgeSrc],
  ] as const) {
    for (const match of srcText.matchAll(colorOpacityPattern)) {
      const opacity = Number(match[1]);
      assert.equal(
        opacity % 5,
        0,
        `Non-multiple-of-5 Tailwind v3 opacity modifier in ${label}: ${match[0]}`
      );
    }
  }
  console.log('PASS [5/6]: Zero invalid Tailwind v3 opacity modifiers (/12, /18) in TraitIcon, TraitBadge, and TraitsCodexTab');

  // 6. TraitIcon SSR sanitization & graceful fallback for whitespace / malformed iconUrl
  const variants = ['bare', 'tile', 'hex'] as const;
  for (const variant of variants) {
    const wsHtml = renderToStaticMarkup(
      React.createElement(TraitIcon, { iconUrl: '   ', name: 'Cổ Phong', variant })
    );
    assert.ok(!wsHtml.includes('<img'), `Whitespace iconUrl must render fallback for variant=${variant}`);

    const badHtml = renderToStaticMarkup(
      React.createElement(TraitIcon, { iconUrl: 'not-a-url', name: 'Cổ Phong', variant })
    );
    assert.ok(!badHtml.includes('<img'), `Invalid iconUrl must render fallback for variant=${variant}`);

    const texHtml = renderToStaticMarkup(
      React.createElement(TraitIcon, { iconUrl: '/traits/foo.tex', name: 'Cổ Phong', variant })
    );
    assert.ok(!texHtml.includes('<img'), `.tex iconUrl must render fallback for variant=${variant}`);

    const paddedHtml = renderToStaticMarkup(
      React.createElement(TraitIcon, {
        iconUrl: ' /traits/origins/gu-feng.png ',
        name: 'Cổ Phong',
        variant,
      })
    );
    assert.ok(
      paddedHtml.includes('src="/traits/origins/gu-feng.png"'),
      `Padded local iconUrl must trim and render <img src="/traits/origins/gu-feng.png"> for variant=${variant}`
    );
  }
  console.log('PASS [6/6]: TraitIcon handles whitespace, invalid URLs, and padded paths gracefully without throwing');
}

main();
