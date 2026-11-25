/**
 * Draws a backdrop effect (core/effects.ts) on a canvas: behind the page (content script) or in the studio's
 * preview. ~30 frames a second; nothing is drawn while the tab is hidden (no animation frames) or a video is full
 * screen, and a single still frame is drawn when the system asks for less motion. No extension APIs here.
 */
import {
  alphaOf,
  effectColors,
  effectSpec,
  particleCount,
  seeded,
  spawn,
  step,
  swayOffset,
  type EffectSettings,
  type EffectSpec,
  type Particle,
  type Random,
} from '../core/effects.ts';
import type { ThemeMode } from '../core/themes.ts';

export interface FxConfig {
  effect: EffectSettings;
  mode: ThemeMode;
  /** The theme's accent, #rrggbb. */
  accent: string;
}

const FRAME_MS = 1000 / 30;

/** A soft round sprite (firefly glow, bubble) per colour, drawn once and stamped with drawImage. */
function sprite(kind: 'glow' | 'bubble', color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  if (kind === 'glow') {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(0.18, color);
    grad.addColorStop(0.45, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  } else {
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(32, 32, 28, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = `${color}22`;
    g.fill();
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(32, 32, 19, Math.PI * 1.1, Math.PI * 1.45);
    g.stroke();
  }
  return c;
}

export class FxRenderer {
  private ctx: CanvasRenderingContext2D | null;
  private particles: Particle[] = [];
  private spec: EffectSpec | null = null;
  private cfg: FxConfig | null = null;
  private colors: string[] = [];
  private sprites: HTMLCanvasElement[] = [];
  private rand: Random;
  private raf = 0;
  private last = 0;
  private w = 0;
  private h = 0;
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private canvas: HTMLCanvasElement;
  /** More particles than the area alone gives (a small preview should look like the full page). */
  private boost: number;

  constructor(canvas: HTMLCanvasElement, seed = 7, boost = 1) {
    this.canvas = canvas;
    this.boost = boost;
    this.ctx = canvas.getContext('2d');
    this.rand = seeded(seed);
    this.still.addEventListener('change', () => this.restart());
  }

  /** Shows an effect, or stops (null / 'none'). */
  set(cfg: FxConfig | null) {
    const same = JSON.stringify(cfg) === JSON.stringify(this.cfg);
    this.cfg = cfg;
    if (same && (this.raf || !cfg)) return;
    this.spec = cfg ? effectSpec(cfg.effect.kind) : null;
    if (!cfg || !this.spec) {
      this.stop();
      return;
    }
    this.colors = effectColors(cfg.effect.kind, cfg.mode, cfg.accent);
    this.sprites =
      this.spec.shape === 'glow' || this.spec.shape === 'bubble'
        ? this.colors.map((c) => sprite(this.spec!.shape as 'glow' | 'bubble', c))
        : [];
    this.particles = [];
    this.restart();
  }

  /** The drawing area changed size (css px). */
  resize(w: number, h: number) {
    const dpr = Math.min(1.5, globalThis.devicePixelRatio || 1);
    if (Math.round(w) === this.w && Math.round(h) === this.h) return;
    this.w = Math.round(w);
    this.h = Math.round(h);
    this.canvas.width = Math.max(1, Math.round(this.w * dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * dpr));
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fill();
    if (!this.raf) this.draw();
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.particles = [];
    this.ctx?.clearRect(0, 0, this.w, this.h);
  }

  private restart() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!this.spec || !this.cfg) return;
    this.fill();
    this.draw();
    if (!this.still.matches) this.raf = requestAnimationFrame(this.frame);
  }

  /** Tops the particle count up (or trims it) for the current size and amount. */
  private fill() {
    const spec = this.spec;
    const cfg = this.cfg;
    if (!spec || !cfg || !this.w || !this.h) return;
    const n = Math.round(particleCount(spec, cfg.effect.amount, this.w, this.h) * this.boost);
    if (this.particles.length > n) this.particles.length = n;
    while (this.particles.length < n)
      this.particles.push(spawn(spec, this.w, this.h, this.rand, true, this.colors.length));
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (now - this.last < FRAME_MS) return;
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const spec = this.spec;
    const cfg = this.cfg;
    if (!spec || !cfg) return;
    if (document.fullscreenElement) return;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]!;
      if (!step(p, spec, dt, this.w, this.h, cfg.effect.speed))
        this.particles[i] = spawn(spec, this.w, this.h, this.rand, false, this.colors.length);
    }
    this.draw();
  };

  private draw() {
    const ctx = this.ctx;
    const spec = this.spec;
    if (!ctx || !spec) return;
    ctx.clearRect(0, 0, this.w, this.h);
    for (const p of this.particles) {
      const x = p.x + swayOffset(p, spec);
      const s = p.size * (0.55 + 0.45 * p.z);
      ctx.globalAlpha = alphaOf(p, spec);
      const color = this.colors[p.tone % this.colors.length]!;
      switch (spec.shape) {
        case 'dot':
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, p.y, s, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'sparkle':
          ctx.fillStyle = color;
          ctx.beginPath();
          if (s > 1.5) {
            const r = s * 2.6;
            ctx.moveTo(x, p.y - r);
            ctx.quadraticCurveTo(x, p.y, x + r, p.y);
            ctx.quadraticCurveTo(x, p.y, x, p.y + r);
            ctx.quadraticCurveTo(x, p.y, x - r, p.y);
            ctx.quadraticCurveTo(x, p.y, x, p.y - r);
          } else ctx.arc(x, p.y, s, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'glow':
        case 'bubble': {
          const img = this.sprites[p.tone % this.sprites.length];
          if (!img) break;
          const d = spec.shape === 'glow' ? s * 9 : s * 2;
          ctx.drawImage(img, x - d / 2, p.y - d / 2, d, d);
          break;
        }
        case 'petal':
        case 'leaf': {
          ctx.save();
          ctx.translate(x, p.y);
          ctx.rotate(p.rot);
          // Turning over as it falls: the width breathes.
          ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(p.phase * 1.4)), 1);
          ctx.fillStyle = color;
          ctx.beginPath();
          if (spec.shape === 'petal') {
            ctx.moveTo(0, -s);
            ctx.bezierCurveTo(s * 0.95, -s * 0.75, s * 0.8, s * 0.65, 0, s);
            ctx.bezierCurveTo(-s * 0.8, s * 0.65, -s * 0.95, -s * 0.75, 0, -s);
            ctx.fill();
          } else {
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.85, -s * 0.15, 0, s);
            ctx.quadraticCurveTo(-s * 0.85, -s * 0.15, 0, -s);
            ctx.fill();
            ctx.strokeStyle = 'rgba(60,20,0,.35)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.8);
            ctx.lineTo(0, s * 1.25);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}
