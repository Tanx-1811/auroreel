/**
 * Volume boost above 100 % with Web Audio. A media element can be routed
 * through an AudioContext only once and only when its audio is readable
 * (same origin, CORS, or a MediaSource stream — what YouTube, Twitch and the
 * streaming sites use); otherwise the browser would play silence, so those
 * videos are skipped. The context is only created when it can start (after a
 * user gesture), never leaving a video muted.
 */
declare const __RS_E2E__: boolean;

interface Graph {
  ctx: AudioContext;
  gain: GainNode;
}

export type BoostResult = 'ok' | 'unsupported' | 'needs-gesture';

export class VolumeBoost {
  private graphs = new WeakMap<HTMLVideoElement, Graph>();
  /** Every graph built in this page, to switch them all back to 100 % when the tools are turned off. */
  private all = new Set<Graph>();
  private inflight = new WeakMap<HTMLVideoElement, Promise<BoostResult>>();
  private latest = new WeakMap<HTMLVideoElement, number>();

  private readable(v: HTMLVideoElement): boolean {
    const src = v.currentSrc || v.src;
    // No source yet: the player may still pick a cross-origin one, which would then play silently. Wait for it.
    if (!src) return false;
    if (src.startsWith('blob:') || src.startsWith('data:')) return true;
    try {
      return new URL(src, location.href).origin === location.origin || v.crossOrigin !== null;
    } catch {
      return false;
    }
  }

  /**
   * Applies `percent` (100–300) to the video. Calls made while the graph is being built (slider moves) wait for it
   * and then apply the latest value, instead of each trying to build a second graph (which throws).
   */
  async apply(v: HTMLVideoElement, percent: number): Promise<BoostResult> {
    this.latest.set(v, percent);
    const running = this.inflight.get(v);
    if (running) {
      const result = await running;
      const g = this.graphs.get(v);
      if (g) g.gain.gain.value = (this.latest.get(v) ?? percent) / 100;
      return result;
    }
    const job = this.build(v, percent).finally(() => this.inflight.delete(v));
    this.inflight.set(v, job);
    return job;
  }

  /** Every boosted video back to its own volume (the graphs stay: a video can't leave Web Audio). */
  reset() {
    for (const g of this.all) g.gain.gain.value = 1;
  }

  private async build(v: HTMLVideoElement, percent: number): Promise<BoostResult> {
    const existing = this.graphs.get(v);
    if (existing) {
      existing.gain.gain.value = percent / 100;
      if (__RS_E2E__) v.dataset.rsBoost = String(percent);
      if (existing.ctx.state === 'suspended') await existing.ctx.resume().catch(() => undefined);
      return 'ok';
    }
    if (percent <= 100) return 'ok';
    if (!this.readable(v) || v.mediaKeys) return 'unsupported';
    const ctx = new AudioContext();
    await ctx.resume().catch(() => undefined);
    if (ctx.state !== 'running') {
      void ctx.close();
      return 'needs-gesture';
    }
    try {
      const source = ctx.createMediaElementSource(v);
      const gain = ctx.createGain();
      gain.gain.value = percent / 100;
      source.connect(gain).connect(ctx.destination);
      const graph = { ctx, gain };
      this.graphs.set(v, graph);
      this.all.add(graph);
      if (__RS_E2E__) v.dataset.rsBoost = String(percent);
      return 'ok';
    } catch {
      void ctx.close();
      return 'unsupported';
    }
  }

  has(v: HTMLVideoElement) {
    return this.graphs.has(v);
  }
}
