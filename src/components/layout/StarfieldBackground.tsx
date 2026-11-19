'use client';

import React, { useEffect, useRef } from 'react';
import { Theme, usePreferences } from '@/context/PreferencesContext';

interface StarNode {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  twinkleSpeed: number;
  depth: number;
  colorIndex: 0 | 1 | 2;
  clusterId: number;
}

interface ConstellationEdge {
  a: number;
  b: number;
  tint: 0 | 1 | 2;
}

interface StarfieldData {
  stars: StarNode[];
  edges: ConstellationEdge[];
}

const DARK_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [236, 238, 242], // #ECEEF2 Crisp starlight white
  [245, 197, 24],  // #F5C518 Warm Academy Gold
  [253, 224, 71],  // #FDE047 Soft pale gold highlight
];

const LIGHT_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [120, 113, 108], // #78716C Warm stone
  [180, 83, 9],    // #B45309 Deep readable amber-gold
  [217, 119, 6],   // #D97706 Warm amber
];

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStarfieldData(): StarfieldData {
  const rand = createSeededRandom(19042026);
  const stars: StarNode[] = [];
  const edges: ConstellationEdge[] = [];

  // 5 calm constellation clusters (36 stars total)
  const clusters: ReadonlyArray<{ cx: number; cy: number; count: number }> = [
    { cx: 0.14, cy: 0.20, count: 7 },
    { cx: 0.84, cy: 0.22, count: 7 },
    { cx: 0.49, cy: 0.14, count: 7 },
    { cx: 0.20, cy: 0.72, count: 8 },
    { cx: 0.79, cy: 0.74, count: 7 },
  ];

  const pickColor = (r: number): 0 | 1 | 2 => {
    if (r < 0.52) return 0;
    if (r < 0.78) return 1;
    return 2;
  };

  clusters.forEach((cluster, clusterId) => {
    const startIdx = stars.length;
    // Shared ultra-slow cluster drift so constellation geometry stays intact
    const angle = rand() * Math.PI * 2;
    const speed = 0.00045 + rand() * 0.00045;
    const cvx = Math.cos(angle) * speed;
    const cvy = Math.sin(angle) * speed;

    for (let i = 0; i < cluster.count; i++) {
      const theta = (i / cluster.count) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      const dist = 0.022 + rand() * 0.068;
      const nx = (cluster.cx + Math.cos(theta) * dist + 1) % 1;
      const ny = (cluster.cy + Math.sin(theta) * dist * 1.15 + 1) % 1;

      stars.push({
        nx,
        ny,
        vx: cvx + (rand() - 0.5) * 0.00012,
        vy: cvy + (rand() - 0.5) * 0.00012,
        radius: 0.75 + rand() * 1.05, // 0.75px - 1.8px
        phase: rand() * Math.PI * 2,
        twinkleSpeed: 0.45 + rand() * 0.65,
        depth: 0.65 + rand() * 0.35,
        colorIndex: pickColor(rand()),
        clusterId,
      });
    }

    // Build clean minimum spanning constellation lines within this cluster
    const connected = new Set<number>([0]);
    while (connected.size < cluster.count) {
      let bestFrom = 0;
      let bestTo = 0;
      let bestDist = Infinity;

      for (const fromLocal of connected) {
        const sA = stars[startIdx + fromLocal];
        for (let toLocal = 0; toLocal < cluster.count; toLocal++) {
          if (connected.has(toLocal)) continue;
          const sB = stars[startIdx + toLocal];
          const dx = sA.nx - sB.nx;
          const dy = sA.ny - sB.ny;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            bestFrom = fromLocal;
            bestTo = toLocal;
          }
        }
      }

      connected.add(bestTo);
      edges.push({
        a: startIdx + bestFrom,
        b: startIdx + bestTo,
        tint: stars[startIdx + bestTo].colorIndex,
      });
    }

    // Add 1 subtle cross-link per cluster for geometric constellation character
    if (cluster.count >= 5) {
      edges.push({
        a: startIdx,
        b: startIdx + Math.floor(cluster.count / 2),
        tint: 1,
      });
    }
  });

  // 36 stratified ambient field stars (total = 72 stars)
  const cols = 6;
  const rows = 6;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const nx = (col + 0.15 + rand() * 0.7) / cols;
      const ny = (row + 0.15 + rand() * 0.7) / rows;
      const angle = rand() * Math.PI * 2;
      const speed = 0.00035 + rand() * 0.00065;

      stars.push({
        nx,
        ny,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 0.6 + rand() * 1.15, // 0.6px - 1.75px
        phase: rand() * Math.PI * 2,
        twinkleSpeed: 0.4 + rand() * 0.7,
        depth: 0.45 + rand() * 0.55,
        colorIndex: pickColor(rand()),
        clusterId: -1,
      });
    }
  }

  return { stars, edges };
}

function renderStarfieldFrame(
  ctx: CanvasRenderingContext2D,
  data: StarfieldData,
  width: number,
  height: number,
  theme: Theme,
  elapsedSec: number
): void {
  const isLight = theme === 'light';
  const palette = isLight ? LIGHT_PALETTE : DARK_PALETTE;

  ctx.clearRect(0, 0, width, height);

  // 1. Faint constellation lines between close cluster neighbors
  ctx.lineWidth = 0.75;
  const maxEdgePx = Math.min(width, height) * 0.24;

  for (let i = 0; i < data.edges.length; i++) {
    const edge = data.edges[i];
    const a = data.stars[edge.a];
    const b = data.stars[edge.b];

    const ax = a.nx * width;
    const ay = a.ny * height;
    const bx = b.nx * width;
    const by = b.ny * height;

    const dx = ax - bx;
    const dy = ay - by;
    if (Math.abs(dx) > width * 0.4 || Math.abs(dy) > height * 0.4) continue;
    if (Math.hypot(dx, dy) > maxEdgePx) continue;

    const avgTwinkle =
      0.5 +
      0.25 * Math.sin(elapsedSec * a.twinkleSpeed + a.phase) +
      0.25 * Math.sin(elapsedSec * b.twinkleSpeed + b.phase);

    const lineAlpha = isLight
      ? 0.025 + avgTwinkle * 0.02
      : 0.04 + avgTwinkle * 0.03;

    const rgb = palette[edge.tint];
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${lineAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // 2. Twinkling stars & gentle ambient motes
  for (let i = 0; i < data.stars.length; i++) {
    const s = data.stars[i];
    const x = s.nx * width;
    const y = s.ny * height;
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);

    const alpha = isLight
      ? (0.08 + wave * 0.12) * s.depth
      : (0.18 + wave * 0.54) * s.depth;

    const rgb = palette[s.colorIndex];

    // Subtle soft halo on larger gold/jade accent stars in dark mode (zero shadowBlur cost)
    if (!isLight && s.radius > 1.35 && s.colorIndex !== 0) {
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, s.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * 60fps ambient twinkling constellation starfield canvas.
 * Automatically pauses when hidden or prefers-reduced-motion is active,
 * and unmounts cleanly when disabled via PreferencesContext.
 */
export const StarfieldBackground: React.FC = () => {
  const { starfieldEnabled, theme } = usePreferences();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<Theme>(theme);
  themeRef.current = theme;

  const elapsedRef = useRef<number>(0);
  const starfieldRef = useRef<StarfieldData | null>(null);

  if (!starfieldRef.current) {
    starfieldRef.current = buildStarfieldData();
  }

  useEffect(() => {
    if (!starfieldEnabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const data = starfieldRef.current;
    if (!data) return;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const syncCanvasSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const stepAndDraw = (dtSec: number, animate: boolean) => {
      if (animate && dtSec > 0) {
        elapsedRef.current += dtSec;
        for (let i = 0; i < data.stars.length; i++) {
          const s = data.stars[i];
          s.nx = (s.nx + s.vx * dtSec + 1) % 1;
          s.ny = (s.ny + s.vy * dtSec + 1) % 1;
        }
      }
      renderStarfieldFrame(ctx, data, width, height, themeRef.current, elapsedRef.current);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (document.hidden || motionQuery?.matches) {
        stopLoop();
        return;
      }
      const dtSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      stepAndDraw(dtSec, true);
      rafId = requestAnimationFrame(tick);
    };

    const startOrRenderStatic = () => {
      stopLoop();
      if (motionQuery?.matches) {
        stepAndDraw(0, false);
        return;
      }
      if (!document.hidden) {
        lastTime = performance.now();
        stepAndDraw(0, false);
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      syncCanvasSize();
      if (motionQuery?.matches || document.hidden) {
        stepAndDraw(0, false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startOrRenderStatic();
      }
    };

    const handleMotionChange = () => {
      startOrRenderStatic();
    };

    syncCanvasSize();
    startOrRenderStatic();

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(document.documentElement);
    }

    if (motionQuery) {
      motionQuery.addEventListener('change', handleMotionChange);
    }

    return () => {
      stopLoop();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (motionQuery) {
        motionQuery.removeEventListener('change', handleMotionChange);
      }
    };
  }, [starfieldEnabled]);

  // Repaint static starframe immediately when theme toggles while animation is paused
  useEffect(() => {
    if (!starfieldEnabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motionReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!motionReduced && !document.hidden) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    const data = starfieldRef.current;
    if (!ctx || !data) return;

    renderStarfieldFrame(
      ctx,
      data,
      window.innerWidth,
      window.innerHeight,
      theme,
      elapsedRef.current
    );
  }, [theme, starfieldEnabled]);

  if (!starfieldEnabled) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 w-full h-full"
    />
  );
};
