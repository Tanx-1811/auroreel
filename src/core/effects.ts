/**
 * Backdrop effects: particles drifting behind the page (snow, a starry sky, cherry blossoms…) on sites whose
 * themes show a backdrop. Pure maths here — what each effect looks like and how a particle moves; the canvas
 * renderer lives in `shared/fx-renderer.ts`.
 */
import type { ThemeMode } from './themes.ts';

export const EFFECTS = ['none', 'snow', 'stars', 'sakura', 'fireflies', 'bubbles', 'leaves'] as const;
export type EffectId = (typeof EFFECTS)[number];

export interface EffectSettings {
  kind: EffectId;
  /** How many particles, % (10–100). */
  amount: number;
  /** How fast they move, % of the effect's own pace (25–200). */
  speed: number;
}

export const DEFAULT_EFFECTS: EffectSettings = { kind: 'none', amount: 50, speed: 100 };

export type Shape = 'dot' | 'sparkle' | 'petal' | 'glow' | 'bubble' | 'leaf';

export interface EffectSpec {
  shape: Shape;
  /** Particles per million px² of screen at amount 100. */
  density: number;
  /** Size range, px (radius or half-length). */
  size: [number, number];
  /** Vertical speed range, px/s at depth 1 (negative rises). */
  fall: [number, number];
  /** Steady sideways drift, px/s. */
  drift: number;
  /** Side-to-side sway, px. */
  sway: number;
  /** Spin range, rad/s (either way). */
  spin: number;
  /** Opacity pulses (stars, fireflies). */
  twinkle: boolean;
}

const SPECS: Record<Exclude<EffectId, 'none'>, EffectSpec> = {
  snow: { shape: 'dot', density: 95, size: [1, 3.4], fall: [28, 62], drift: 6, sway: 14, spin: 0, twinkle: false },
  stars: { shape: 'sparkle', density: 110, size: [0.7, 2.6], fall: [0, 0], drift: 2, sway: 0, spin: 0, twinkle: true },
  sakura: { shape: 'petal', density: 34, size: [4, 8], fall: [26, 48], drift: 18, sway: 26, spin: 1.6, twinkle: false },
  fireflies: {
    shape: 'glow',
    density: 30,
    size: [1.6, 3.2],
    fall: [-9, 9],
    drift: 0,
    sway: 22,
    spin: 0,
    twinkle: true,
  },
  bubbles: {
    shape: 'bubble',
    density: 26,
    size: [4, 13],
    fall: [-46, -22],
    drift: 0,
    sway: 16,
    spin: 0,
    twinkle: false,
  },
  leaves: { shape: 'leaf', density: 22, size: [6, 10], fall: [30, 56], drift: 14, sway: 34, spin: 1.3, twinkle: false },
};

export function effectSpec(kind: EffectId): EffectSpec | null {
  return kind === 'none' ? null : SPECS[kind];
}

/** Colours for an effect over a dark or a light page (`accent`: the theme's, as #rrggbb). */
export function effectColors(kind: EffectId, mode: ThemeMode, accent: string): string[] {
  const dark = mode === 'dark';
  switch (kind) {
    case 'snow':
      return dark ? ['#ffffff', '#eef4ff'] : ['#9fb3d1', '#b7c6de'];
    case 'stars':
      return dark ? ['#ffffff', '#fff3c4', accent] : [accent, '#e0a100', '#8a94a6'];
    case 'sakura':
      return dark ? ['#ffc6d6', '#ffb0c7', '#ffe0ea', '#ff9cba'] : ['#f9a8c0', '#f48fb1', '#f7b6c9'];
    case 'fireflies':
      return dark ? ['#ffe066', '#d8ff70', '#fff3a8'] : ['#e0a800', '#8fbf1a'];
    case 'bubbles':
      return dark ? ['#bfe8ff', '#e6f6ff', accent] : [accent, '#5aa9d6'];
    case 'leaves':
      return ['#e8590c', '#f08c00', '#c92a2a', '#d9480f', '#e8a317'];
    default:
      return [];
  }
}

export interface Particle {
  x: number;
  y: number;
  /** Depth, 0.45 (far: smaller, slower, fainter) – 1 (near). */
  z: number;
  size: number;
  /** Vertical speed, px/s at depth 1. */
  vy: number;
  rot: number;
  /** Spin, rad/s. */
  vr: number;
  /** Phase of sway, flutter and twinkle. */
  phase: number;
  /** Index into the colour list. */
  tone: number;
}

export type Random = () => number;

/** Small seeded generator (mulberry32), so previews and tests are repeatable. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r: Random, [lo, hi]: [number, number]) => lo + (hi - lo) * r();

/** How many particles fill a `w` × `h` area. */
export function particleCount(spec: EffectSpec, amount: number, w: number, h: number): number {
  const n = (spec.density * (w * h)) / 1_000_000;
  return Math.max(4, Math.min(220, Math.round((n * Math.min(100, Math.max(10, amount))) / 100)));
}

/**
 * A new particle. `anywhere`: placed at random over the whole area (the first frame); otherwise it enters
 * from the edge it moves away from (top for falling ones, bottom for rising ones).
 */
export function spawn(spec: EffectSpec, w: number, h: number, r: Random, anywhere: boolean, colors: number): Particle {
  const z = 0.45 + 0.55 * r();
  const vy = between(r, spec.fall);
  const size = between(r, spec.size);
  const margin = size * 3 + spec.sway;
  let y = r() * h;
  if (!anywhere && vy > 0) y = -margin;
  else if (!anywhere && vy < 0) y = h + margin;
  return {
    x: r() * (w + 2 * margin) - margin,
    y,
    z,
    size,
    vy,
    rot: r() * Math.PI * 2,
    vr: (r() * 2 - 1) * spec.spin,
    phase: r() * Math.PI * 2,
    tone: Math.floor(r() * Math.max(1, colors)),
  };
}

/** Moves a particle by `dt` seconds at `speed` %. Returns false once it has left the area (to be spawned again). */
export function step(p: Particle, spec: EffectSpec, dt: number, w: number, h: number, speed: number): boolean {
  const k = (Math.min(200, Math.max(25, speed)) / 100) * dt;
  p.y += p.vy * p.z * k;
  p.x += spec.drift * p.z * k;
  p.rot += p.vr * k;
  p.phase += k * (spec.twinkle ? 1.7 : 1.1);
  const margin = p.size * 3 + spec.sway + 4;
  if (Math.abs(p.vy) < 10) {
    // Wanderers (stars, fireflies) wrap around instead of leaving.
    if (p.y < -margin) p.y = h + margin;
    else if (p.y > h + margin) p.y = -margin;
  } else if ((p.vy > 0 && p.y > h + margin) || (p.vy < 0 && p.y < -margin)) return false;
  if (p.x > w + margin) p.x = -margin;
  else if (p.x < -margin) p.x = w + margin;
  return true;
}

/** Where to draw it: the sway is an offset, not part of the path (so it never drifts off for good). */
export function swayOffset(p: Particle, spec: EffectSpec): number {
  return Math.sin(p.phase) * spec.sway * p.z;
}

/** Opacity, 0–1: fainter far away; stars and fireflies pulse. */
export function alphaOf(p: Particle, spec: EffectSpec): number {
  const base = 0.35 + 0.6 * p.z;
  if (!spec.twinkle) return base;
  const pulse = 0.5 + 0.5 * Math.sin(p.phase * (spec.shape === 'glow' ? 1.3 : 2.1) + p.tone);
  return base * (spec.shape === 'glow' ? 0.15 + 0.85 * pulse : 0.35 + 0.65 * pulse);
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v))) : d;

export function parseEffects(raw: unknown): EffectSettings {
  const r = isObj(raw) ? raw : {};
  return {
    kind: EFFECTS.includes(r.kind as EffectId) ? (r.kind as EffectId) : DEFAULT_EFFECTS.kind,
    amount: num(r.amount, 10, 100, DEFAULT_EFFECTS.amount),
    speed: num(r.speed, 25, 200, DEFAULT_EFFECTS.speed),
  };
}
