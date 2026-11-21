'use client';

import React, { useEffect, useRef } from 'react';
import { SurfaceClarity, Theme, usePreferences } from '@/context/PreferencesContext';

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

interface ParallaxOffset {
  x: number;
  y: number;
}

interface StarfieldData {
  stars: StarNode[];
  edges: ConstellationEdge[];
  adjacency: number[][]; // star index -> edge indices touching it (for relay)
  pulses: LightPulse[];
  bloom: Float32Array; // transient arrival-flare strength per star (decays each frame)
}

const MIN_PULSES = 6;
const MAX_PULSES = 10;
const PULSE_MIN_DURATION = 1.6;
const PULSE_MAX_DURATION = 2.9;

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Spatial luminance weighting: preserves delicate constellation glow in the
 * outer viewport margins and top atmospheric aura while attenuating stars and
 * lines behind central data tables.
 */
function computeZoneAttenuation(nx: number, ny: number): number {
  const distFromCenterX = Math.abs(nx - 0.5) * 2; // 0 at center, 1 at edges
  const outerWingWeight = smoothstep(0.34, 0.86, distFromCenterX);
  const topAuraWeight = 1 - smoothstep(0.06, 0.28, ny);
  const perimeterWeight = Math.max(outerWingWeight, topAuraWeight * 0.92);
  return 0.30 + 0.70 * perimeterWeight;
}

function wrapCoord(value: number, span: number): number {
  if (span <= 0) return value;
  return ((value % span) + span) % span;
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

  // 5 calm constellation clusters framing the outer viewport & top aura (36 stars total)
  const clusters: ReadonlyArray<{ cx: number; cy: number; count: number; depth: number }> = [
    { cx: 0.10, cy: 0.18, count: 7, depth: 0.86 },
    { cx: 0.90, cy: 0.20, count: 7, depth: 0.82 },
    { cx: 0.50, cy: 0.09, count: 7, depth: 0.76 },
    { cx: 0.12, cy: 0.76, count: 8, depth: 0.88 },
    { cx: 0.88, cy: 0.78, count: 7, depth: 0.84 },
  ];

  const pickColor = (r: number): 0 | 1 | 2 => {
    if (r < 0.54) return 0;
    if (r < 0.80) return 1;
    return 2;
  };

  clusters.forEach((cluster, clusterId) => {
    const startIdx = stars.length;
    // Shared ultra-slow cluster drift so constellation geometry stays intact
    const angle = rand() * Math.PI * 2;
    const speed = 0.00038 + rand() * 0.00038;
    const cvx = Math.cos(angle) * speed;
    const cvy = Math.sin(angle) * speed;

    for (let i = 0; i < cluster.count; i++) {
      const theta = (i / cluster.count) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      const dist = 0.02 + rand() * 0.062;
      const nx = (cluster.cx + Math.cos(theta) * dist + 1) % 1;
      const ny = (cluster.cy + Math.sin(theta) * dist * 1.1 + 1) % 1;

      stars.push({
        nx,
        ny,
        vx: cvx + (rand() - 0.5) * 0.00009,
        vy: cvy + (rand() - 0.5) * 0.00009,
        radius: 0.7 + rand() * 0.95, // 0.7px - 1.65px
        phase: rand() * Math.PI * 2,
        twinkleSpeed: 0.42 + rand() * 0.58,
        depth: cluster.depth + (rand() - 0.5) * 0.04,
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
        radius: 0.55 + rand() * 1.0, // 0.55px - 1.55px
        phase: rand() * Math.PI * 2,
        twinkleSpeed: 0.38 + rand() * 0.62,
        depth: 0.35 + rand() * 0.35,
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
  const seedCount = Math.min(MIN_PULSES + 1, edgeOrder.length);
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
  const decay = Math.exp(-dtSec * 2.5);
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
    data.bloom[arriveStar] = Math.min(1.1, data.bloom[arriveStar] + 0.85);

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

function getProjectedStarCoords(
  s: StarNode,
  width: number,
  height: number,
  parallax: ParallaxOffset
): { x: number; y: number } {
  const x = wrapCoord(s.nx * width + parallax.x * s.depth, width);
  const y = wrapCoord(s.ny * height + parallax.y * s.depth, height);
  return { x, y };
}

function renderStarfieldFrame(
  ctx: CanvasRenderingContext2D,
  data: StarfieldData,
  width: number,
  height: number,
  theme: Theme,
  surfaceClarity: SurfaceClarity,
  elapsedSec: number,
  parallax: ParallaxOffset,
  dynamic: boolean
): void {
  const isLight = theme === 'light';
  const palette = isLight ? LIGHT_PALETTE : DARK_PALETTE;
  const clarityMultiplier =
    surfaceClarity === 'translucent' ? 1.12 : surfaceClarity === 'solid' ? 0.85 : 1.0;

  ctx.clearRect(0, 0, width, height);

  // 0. Delicate upper-sky atmospheric aura wash (never noisy behind data tables)
  const auraRadius = Math.max(width * 0.55, 420);
  const auraCenterY = Math.min(height * 0.06, 64);
  const topAura = ctx.createRadialGradient(
    width * 0.5,
    auraCenterY,
    0,
    width * 0.5,
    auraCenterY,
    auraRadius
  );
  if (isLight) {
    topAura.addColorStop(0, `rgba(180, 83, 9, ${(0.028 * clarityMultiplier).toFixed(4)})`);
    topAura.addColorStop(0.55, `rgba(180, 83, 9, ${(0.010 * clarityMultiplier).toFixed(4)})`);
    topAura.addColorStop(1, 'rgba(180, 83, 9, 0)');
  } else {
    topAura.addColorStop(0, `rgba(245, 197, 24, ${(0.036 * clarityMultiplier).toFixed(4)})`);
    topAura.addColorStop(0.55, `rgba(245, 197, 24, ${(0.012 * clarityMultiplier).toFixed(4)})`);
    topAura.addColorStop(1, 'rgba(245, 197, 24, 0)');
  }
  ctx.fillStyle = topAura;
  ctx.fillRect(0, 0, width, Math.min(height, auraRadius + auraCenterY));

  // 1. Faint constellation lines between close cluster neighbors
  ctx.lineWidth = 0.75;
  const maxEdgePx = Math.min(width, height) * 0.24;

  for (let i = 0; i < data.edges.length; i++) {
    const edge = data.edges[i];
    const a = data.stars[edge.a];
    const b = data.stars[edge.b];

    const posA = getProjectedStarCoords(a, width, height, parallax);
    const posB = getProjectedStarCoords(b, width, height, parallax);

    const dx = posA.x - posB.x;
    const dy = posA.y - posB.y;
    if (Math.abs(dx) > width * 0.4 || Math.abs(dy) > height * 0.4) continue;
    if (Math.hypot(dx, dy) > maxEdgePx) continue;

    const avgTwinkle =
      0.5 +
      0.25 * Math.sin(elapsedSec * a.twinkleSpeed + a.phase) +
      0.25 * Math.sin(elapsedSec * b.twinkleSpeed + b.phase);

    const zone =
      (computeZoneAttenuation(posA.x / Math.max(width, 1), posA.y / Math.max(height, 1)) +
        computeZoneAttenuation(posB.x / Math.max(width, 1), posB.y / Math.max(height, 1))) *
      0.5;

    const lineAlpha =
      (isLight ? 0.02 + avgTwinkle * 0.018 : 0.03 + avgTwinkle * 0.026) *
      zone *
      clarityMultiplier;

    const rgb = palette[edge.tint];
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${lineAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(posA.x, posA.y);
    ctx.lineTo(posB.x, posB.y);
    ctx.stroke();
  }

  // 2. Twinkling stars & gentle ambient motes (weighted toward outer viewport & top aura)
  for (let i = 0; i < data.stars.length; i++) {
    const s = data.stars[i];
    const { x, y } = getProjectedStarCoords(s, width, height, parallax);
    const zone = computeZoneAttenuation(x / Math.max(width, 1), y / Math.max(height, 1));
    const isAnchor = s.clusterId >= 0;
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * s.twinkleSpeed + s.phase);
    const bloom = dynamic ? data.bloom[i] : 0;

    // Anchor stars shimmer delicately in outer edges; field motes remain atmospheric
    const baseAlpha = isAnchor
      ? isLight
        ? (0.24 + wave * 0.24) * s.depth * zone
        : (0.42 + wave * 0.36) * s.depth * zone
      : isLight
        ? (0.06 + wave * 0.1) * s.depth * zone
        : (0.12 + wave * 0.32) * s.depth * zone;
    const alpha = Math.min(1, (baseAlpha + bloom * 0.34 * zone) * clarityMultiplier);

    const rgb = palette[s.colorIndex];
    const coreRadius = s.radius * (isAnchor ? 1.18 : 0.95) + bloom * 1.25;

    // Soft multi-stop bloom halo on anchor stars (lightweight radial gradient, no shadowBlur)
    if (isAnchor || bloom > 0.02) {
      const haloR = coreRadius * (2.4 + bloom * 3.2);
      const haloAlpha =
        ((isLight ? 0.08 : 0.16) * (0.5 + wave * 0.5) + bloom * 0.32) *
        zone *
        clarityMultiplier;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
      halo.addColorStop(
        0,
        `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(0.68, haloAlpha).toFixed(3)})`
      );
      halo.addColorStop(
        0.5,
        `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(haloAlpha * 0.28).toFixed(3)})`
      );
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

      const posFrom = getProjectedStarCoords(from, width, height, parallax);
      const posTo = getProjectedStarCoords(to, width, height, parallax);

      // Skip wrap-around segments (star drifted across the screen edge)
      if (
        Math.abs(posFrom.x - posTo.x) > width * 0.4 ||
        Math.abs(posFrom.y - posTo.y) > height * 0.4
      ) {
        continue;
      }

      const e = easeInOutSine(Math.max(0, Math.min(1, pulse.t)));
      const hx = posFrom.x + (posTo.x - posFrom.x) * e;
      const hy = posFrom.y + (posTo.y - posFrom.y) * e;
      const zone = computeZoneAttenuation(hx / Math.max(width, 1), hy / Math.max(height, 1));

      // Tapered fading tail tracing the segment behind the head
      const tailE = Math.max(0, e - 0.18);
      const txail = posFrom.x + (posTo.x - posFrom.x) * tailE;
      const tyail = posFrom.y + (posTo.y - posFrom.y) * tailE;
      const tint = palette[pulse.tint];
      const tail = ctx.createLinearGradient(txail, tyail, hx, hy);
      tail.addColorStop(0, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0)`);
      tail.addColorStop(
        1,
        `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${((isLight ? 0.34 : 0.48) * zone * clarityMultiplier).toFixed(3)})`
      );
      ctx.strokeStyle = tail;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(txail, tyail);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Soft spark head
      const headR = 2.1;
      const head = ctx.createRadialGradient(hx, hy, 0, hx, hy, headR * 2.3);
      head.addColorStop(
        0,
        `rgba(${headRgb[0]}, ${headRgb[1]}, ${headRgb[2]}, ${((isLight ? 0.72 : 0.85) * zone * clarityMultiplier).toFixed(3)})`
      );
      head.addColorStop(
        0.45,
        `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${((isLight ? 0.38 : 0.56) * zone * clarityMultiplier).toFixed(3)})`
      );
      head.addColorStop(1, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0)`);
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(hx, hy, headR * 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * 60fps ambient twinkling constellation starfield canvas.
 * Frames the outer viewport & top atmospheric aura with subtle depth parallax,
 * automatically pauses when hidden or prefers-reduced-motion is active,
 * and unmounts cleanly when disabled via PreferencesContext.
 */
export const StarfieldBackground: React.FC = () => {
  const { starfieldEnabled, theme, surfaceClarity } = usePreferences();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<Theme>(theme);
  const clarityRef = useRef<SurfaceClarity>(surfaceClarity);
  themeRef.current = theme;
  clarityRef.current = surfaceClarity;

  const elapsedRef = useRef<number>(0);
  const starfieldRef = useRef<StarfieldData | null>(null);
  const targetParallaxRef = useRef<ParallaxOffset>({ x: 0, y: 0 });
  const currentParallaxRef = useRef<ParallaxOffset>({ x: 0, y: 0 });
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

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

    const syncTargetParallax = () => {
      if (motionQuery?.matches) {
        targetParallaxRef.current = { x: 0, y: 0 };
        return;
      }
      const scrollFactor = Math.min(window.scrollY || 0, 2400) * -0.012;
      targetParallaxRef.current = {
        x: pointerNormRef.current.x * -7,
        y: pointerNormRef.current.y * -5 + scrollFactor,
      };
    };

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

        // Smoothly damp parallax toward scroll + pointer target
        const lerp = 1 - Math.exp(-dtSec * 6.5);
        currentParallaxRef.current.x +=
          (targetParallaxRef.current.x - currentParallaxRef.current.x) * lerp;
        currentParallaxRef.current.y +=
          (targetParallaxRef.current.y - currentParallaxRef.current.y) * lerp;
      } else {
        currentParallaxRef.current.x = targetParallaxRef.current.x;
        currentParallaxRef.current.y = targetParallaxRef.current.y;
      }

      renderStarfieldFrame(
        ctx,
        data,
        width,
        height,
        themeRef.current,
        clarityRef.current,
        elapsedRef.current,
        currentParallaxRef.current,
        animate
      );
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
      syncTargetParallax();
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

    const handleScroll = () => {
      syncTargetParallax();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (motionQuery?.matches || width <= 0 || height <= 0) return;
      pointerNormRef.current = {
        x: (e.clientX / width - 0.5) * 2,
        y: (e.clientY / height - 0.5) * 2,
      };
      syncTargetParallax();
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
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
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
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (motionQuery) {
        motionQuery.removeEventListener('change', handleMotionChange);
      }
    };
  }, [starfieldEnabled]);

  // Repaint static starframe immediately when theme or clarity toggles while animation is paused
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
      surfaceClarity,
      elapsedRef.current,
      currentParallaxRef.current,
      false
    );
  }, [theme, surfaceClarity, starfieldEnabled]);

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
