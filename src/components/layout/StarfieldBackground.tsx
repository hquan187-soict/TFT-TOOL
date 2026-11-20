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

/** A luminous spark gliding along one constellation edge from star A to star B. */
interface LightPulse {
  edge: number; // index into edges[]
  reversed: boolean; // travelling b->a instead of a->b
  t: number; // 0..1 progress along the segment
  duration: number; // seconds for this hop
  tint: 0 | 1 | 2;
}

interface StarfieldData {
  stars: StarNode[];
  edges: ConstellationEdge[];
  adjacency: number[][]; // star index -> edge indices touching it (for relay)
  pulses: LightPulse[];
  bloom: Float32Array; // transient arrival-flare strength per star (decays each frame)
}

const MIN_PULSES = 7;
const MAX_PULSES = 12;
const PULSE_MIN_DURATION = 1.4;
const PULSE_MAX_DURATION = 2.6;

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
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

  // Adjacency: which edges touch each star (used to relay a pulse onward)
  const adjacency: number[][] = stars.map(() => []);
  edges.forEach((edge, idx) => {
    adjacency[edge.a].push(idx);
    adjacency[edge.b].push(idx);
  });

  const bloom = new Float32Array(stars.length);

  // Seed the initial roster of travelling light pulses on distinct edges
  const pulses: LightPulse[] = [];
  const edgeOrder = edges.map((_, i) => i);
  for (let i = edgeOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [edgeOrder[i], edgeOrder[j]] = [edgeOrder[j], edgeOrder[i]];
  }
  const seedCount = Math.min(MIN_PULSES + 2, edgeOrder.length);
  for (let i = 0; i < seedCount; i++) {
    const edgeIdx = edgeOrder[i];
    pulses.push({
      edge: edgeIdx,
      reversed: rand() < 0.5,
      t: rand(), // stagger so they don't all arrive together
      duration: PULSE_MIN_DURATION + rand() * (PULSE_MAX_DURATION - PULSE_MIN_DURATION),
      tint: edges[edgeIdx].tint,
    });
  }

  return { stars, edges, adjacency, pulses, bloom };
}

/** Spawn a fresh pulse on a random edge (used to top the roster back up). */
function spawnRandomPulse(data: StarfieldData): void {
  if (data.edges.length === 0) return;
  const edgeIdx = Math.floor(Math.random() * data.edges.length);
  data.pulses.push({
    edge: edgeIdx,
    reversed: Math.random() < 0.5,
    t: 0,
    duration:
      PULSE_MIN_DURATION + Math.random() * (PULSE_MAX_DURATION - PULSE_MIN_DURATION),
    tint: data.edges[edgeIdx].tint,
  });
}

/**
 * Advance pulses, fire an arrival flare + relay onto a neighbouring edge when a
 * pulse reaches its destination star, and decay all blooms. Mutates `data`.
 */
function advancePulses(data: StarfieldData, dtSec: number): void {
  // Decay arrival-flare blooms (~1s half-life)
  const decay = Math.exp(-dtSec * 2.4);
  for (let i = 0; i < data.bloom.length; i++) {
    if (data.bloom[i] > 0.001) data.bloom[i] *= decay;
    else data.bloom[i] = 0;
  }

  for (let p = data.pulses.length - 1; p >= 0; p--) {
    const pulse = data.pulses[p];
    pulse.t += dtSec / pulse.duration;
    if (pulse.t < 1) continue;

    // Arrival: flare the destination star, then relay onward (or retire)
    const edge = data.edges[pulse.edge];
    const arriveStar = pulse.reversed ? edge.a : edge.b;
    data.bloom[arriveStar] = Math.min(1.6, data.bloom[arriveStar] + 1);

    const neighbourEdges = data.adjacency[arriveStar];
    const relayCandidates = neighbourEdges.filter((e) => e !== pulse.edge);
    const pickFrom = relayCandidates.length > 0 ? relayCandidates : neighbourEdges;

    if (pickFrom.length > 0 && data.pulses.length <= MAX_PULSES) {
      const nextEdgeIdx = pickFrom[Math.floor(Math.random() * pickFrom.length)];
      const nextEdge = data.edges[nextEdgeIdx];
      data.pulses[p] = {
        edge: nextEdgeIdx,
        reversed: nextEdge.b === arriveStar, // leave FROM the arrival star
        t: pulse.t - 1,
        duration:
          PULSE_MIN_DURATION +
          Math.random() * (PULSE_MAX_DURATION - PULSE_MIN_DURATION),
        tint: nextEdge.tint,
      };
    } else {
      data.pulses.splice(p, 1);
    }
  }

  // Keep the roster within [MIN_PULSES, MAX_PULSES]
  while (data.pulses.length < MIN_PULSES) spawnRandomPulse(data);
  if (data.pulses.length > MAX_PULSES) data.pulses.length = MAX_PULSES;
}

function renderStarfieldFrame(
  ctx: CanvasRenderingContext2D,
  data: StarfieldData,
  width: number,
  height: number,
  theme: Theme,
  elapsedSec: number,
  dynamic: boolean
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

  // 2. Twinkling stars & gentle ambient motes (anchor/constellation stars shine brighter)
  for (let i = 0; i < data.stars.length; i++) {
    const s = data.stars[i];
    const x = s.nx * width;
    const y = s.ny * height;
    const isAnchor = s.clusterId >= 0;
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
    const bloom = dynamic ? data.bloom[i] : 0;

    // Anchor stars pulse brighter (0.55..1.0); field motes stay subtle
    const baseAlpha = isAnchor
      ? isLight
        ? (0.3 + wave * 0.32) * s.depth
        : (0.55 + wave * 0.45) * s.depth
      : isLight
        ? (0.08 + wave * 0.12) * s.depth
        : (0.18 + wave * 0.5) * s.depth;
    const alpha = Math.min(1, baseAlpha + bloom * 0.5);

    const rgb = palette[s.colorIndex];
    const coreRadius = s.radius * (isAnchor ? 1.25 : 1) + bloom * 1.6;

    // Soft multi-stop bloom halo on anchor stars (lightweight radial gradient, no shadowBlur)
    if (isAnchor || bloom > 0.02) {
      const haloR = coreRadius * (2.6 + bloom * 4);
      const haloAlpha = (isLight ? 0.1 : 0.2) * (0.5 + wave * 0.5) + bloom * 0.45;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
      halo.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(0.8, haloAlpha).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(haloAlpha * 0.3).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp bright core
    if (isAnchor && !isLight) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 0.85).toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
    }
    ctx.beginPath();
    ctx.arc(x, y, coreRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Travelling light pulses gliding star-to-star along constellation edges
  if (dynamic && data.pulses.length > 0) {
    const headRgb = isLight ? [180, 83, 9] : [255, 255, 255];
    for (let i = 0; i < data.pulses.length; i++) {
      const pulse = data.pulses[i];
      const edge = data.edges[pulse.edge];
      const from = pulse.reversed ? data.stars[edge.b] : data.stars[edge.a];
      const to = pulse.reversed ? data.stars[edge.a] : data.stars[edge.b];

      const fx = from.nx * width;
      const fy = from.ny * height;
      const tx = to.nx * width;
      const ty = to.ny * height;

      // Skip wrap-around segments (star drifted across the screen edge)
      if (Math.abs(fx - tx) > width * 0.4 || Math.abs(fy - ty) > height * 0.4) continue;

      const e = easeInOutSine(Math.max(0, Math.min(1, pulse.t)));
      const hx = fx + (tx - fx) * e;
      const hy = fy + (ty - fy) * e;

      // Tapered fading tail tracing the segment behind the head
      const tailE = Math.max(0, e - 0.2);
      const txail = fx + (tx - fx) * tailE;
      const tyail = fy + (ty - fy) * tailE;
      const tint = palette[pulse.tint];
      const tail = ctx.createLinearGradient(txail, tyail, hx, hy);
      tail.addColorStop(0, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0)`);
      tail.addColorStop(1, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${isLight ? 0.5 : 0.7})`);
      ctx.strokeStyle = tail;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(txail, tyail);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Glowing spark head
      const headR = 2.6;
      const head = ctx.createRadialGradient(hx, hy, 0, hx, hy, headR * 2.4);
      head.addColorStop(0, `rgba(${headRgb[0]}, ${headRgb[1]}, ${headRgb[2]}, ${isLight ? 0.9 : 1})`);
      head.addColorStop(0.4, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${isLight ? 0.55 : 0.8})`);
      head.addColorStop(1, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0)`);
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(hx, hy, headR * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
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
        advancePulses(data, dtSec);
      }
      renderStarfieldFrame(ctx, data, width, height, themeRef.current, elapsedRef.current, animate);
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
      elapsedRef.current,
      false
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
