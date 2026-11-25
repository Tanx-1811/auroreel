/**
 * The backdrop effect behind the page: one canvas, fixed over the viewport at z-index -1 (above the theme's
 * backdrop on <html>, below the page), never catching the pointer. Drawing: shared/fx-renderer.ts.
 */
import { FxRenderer, type FxConfig } from '../shared/fx-renderer.ts';

export class PageFx {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: FxRenderer | null = null;
  private onResize = () => this.renderer?.resize(innerWidth, innerHeight);

  set(cfg: FxConfig | null) {
    if (!cfg || cfg.effect.kind === 'none') {
      if (!this.canvas) return;
      this.renderer?.stop();
      this.canvas.remove();
      removeEventListener('resize', this.onResize);
      this.canvas = null;
      this.renderer = null;
      return;
    }
    if (!this.canvas) {
      const c = document.createElement('canvas');
      c.dataset.auroreel = 'fx';
      c.setAttribute('aria-hidden', 'true');
      Object.assign(c.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: '100vw',
        height: '100vh',
        zIndex: '-1',
        pointerEvents: 'none',
      } satisfies Partial<CSSStyleDeclaration>);
      this.canvas = c;
      this.renderer = new FxRenderer(c, Math.floor(Math.random() * 1e9));
      addEventListener('resize', this.onResize, { passive: true });
    }
    if (!this.canvas.isConnected) (document.body ?? document.documentElement).append(this.canvas);
    this.renderer!.resize(innerWidth, innerHeight);
    this.renderer!.set(cfg);
  }
}
