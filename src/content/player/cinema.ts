/**
 * Cinema mode: everything but the video goes dark. A fixed overlay covers the
 * page with a rounded hole over the player; the hole is cut with clip-path,
 * which also lets clicks through to the player's own controls. Clicking the
 * dark area or pressing Esc turns it off.
 */
import { elementBox, holePath } from './geometry.ts';

export class Cinema {
  private overlay = document.createElement('div');
  private video: HTMLVideoElement | null = null;
  private raf = 0;
  private lastPath = '';
  /** When the video went missing (detached, hidden, 0×0); 0 while it is there. */
  private missingSince = 0;
  on = false;
  onExit: () => void = () => undefined;

  constructor() {
    this.overlay.dataset.auroreel = 'cinema';
    this.overlay.setAttribute('aria-hidden', 'true');
    Object.assign(this.overlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483000',
      background: '#000',
      opacity: '0',
      transition: 'opacity .35s ease',
      cursor: 'zoom-out',
    } satisfies Partial<CSSStyleDeclaration>);
    this.overlay.addEventListener('click', () => this.onExit());
  }

  setDim(dim: number) {
    if (this.on) this.overlay.style.opacity = String(dim / 100);
    this.overlay.dataset.dim = String(dim);
  }

  setVideo(video: HTMLVideoElement | null) {
    this.video = video;
  }

  enable(dim: number) {
    if (this.on) return;
    this.on = true;
    this.missingSince = 0;
    this.overlay.dataset.dim = String(dim);
    (document.body ?? document.documentElement).append(this.overlay);
    this.track();
    requestAnimationFrame(() => (this.overlay.style.opacity = String(dim / 100)));
  }

  disable() {
    if (!this.on) return;
    this.on = false;
    cancelAnimationFrame(this.raf);
    this.overlay.style.opacity = '0';
    setTimeout(() => {
      if (!this.on) this.overlay.remove();
    }, 350);
  }

  private track = () => {
    this.raf = requestAnimationFrame(this.track);
    const v = this.video;
    let path = 'none';
    if (!document.fullscreenElement) {
      const b = v?.isConnected ? elementBox(v) : null;
      if (!b || b.w <= 0 || b.h <= 0) {
        // The video is gone (the site left the watch page, hid or swapped the player). Without a hole the overlay
        // would black out the whole page; keep the last hole through a brief re-layout, then leave cinema mode.
        const now = performance.now();
        this.missingSince ||= now;
        if (now - this.missingSince > 450) this.onExit();
        return;
      }
      this.missingSince = 0;
      path = holePath(b, innerWidth, innerHeight, 12);
    }
    if (path !== this.lastPath) {
      this.lastPath = path;
      this.overlay.style.clipPath = path;
    }
  };
}
