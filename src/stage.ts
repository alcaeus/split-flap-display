import type { TileMechanism } from "./mechanism.js";
import { FlapRenderer, type Look, type Rect } from "./renderer.js";
import type { Reel } from "./reel.js";

/** What a stage needs from a tile. */
export interface StageTile extends HTMLElement {
  readonly mechanism: TileMechanism | null;
  readonly reel: Reel;
  /** Position and size on the canvas, device pixels. Set by the stage. */
  rect: Rect;
  look: Look | null;
  /** Called by the stage for a flap that has just landed. */
  landed(index: number): void;
  /** Called by the stage when the tile has stopped. */
  settle(): void;
}

function readLook(el: Element, dpr: number): Look {
  const cs = getComputedStyle(el);
  // The tile's own stylesheet maps the custom properties onto properties whose computed values
  // are resolved colours and lengths: border colour is the flap, outline colour the hinge.
  const look = {
    flapColor: cs.borderTopColor,
    textColor: cs.color,
    hingeColor: cs.outlineColor,
    radius: (parseFloat(cs.borderTopLeftRadius) || 0) * dpr,
    fontFamily: cs.fontFamily,
    fontWeight: cs.fontWeight,
    fontScale: parseFloat(cs.getPropertyValue("--split-flap-font-scale")) || 0.68,
  };
  return { ...look, key: Object.values(look).join("|") };
}

/**
 * Draws every tile of a host (a board, or a lone tile) onto one canvas laid over it. The tiles stay
 * ordinary elements that CSS lays out; the stage reads where they are and paints into those spots.
 * One canvas keeps hundreds of flipping tiles cheap: no per-tile layers, no per-frame layout.
 */
export class Stage {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly renderer = new FlapRenderer(() => this.relayout());
  private readonly tiles = new Set<StageTile>();
  private readonly moving = new Set<StageTile>();
  private readonly dirty = new Set<StageTile>();
  private readonly cleanup: Array<() => void> = [];
  private readonly resize: ResizeObserver | null;
  private readonly styles: MutationObserver | null;
  private scheduled: { raf?: number; timer?: ReturnType<typeof setTimeout> } | null = null;
  private layoutDirty = true;
  private disposed = false;

  constructor(private readonly host: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.className = "split-flap-canvas";
    // No 2D context (a DOM without canvas, such as in tests): the mechanics still run, nothing is drawn.
    this.ctx = this.canvas.getContext?.("2d") ?? null;
    host.append(this.canvas);

    this.resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.relayout()) : null;
    this.resize?.observe(host);
    // A class or inline style change anywhere in the board can change how tiles look.
    this.styles = typeof MutationObserver === "function" ? new MutationObserver(() => this.refresh()) : null;
    this.styles?.observe(host, { attributes: true, attributeFilter: ["class", "style"], subtree: true });

    if (typeof matchMedia === "function") this.watchPixelRatio();
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts) {
      const refresh = () => this.relayout();
      fonts.addEventListener("loadingdone", refresh);
      this.cleanup.push(() => fonts.removeEventListener("loadingdone", refresh));
    }
  }

  add(tile: StageTile): void {
    if (this.tiles.has(tile)) return;
    this.tiles.add(tile);
    this.resize?.observe(tile);
    this.relayout();
  }

  remove(tile: StageTile): void {
    this.tiles.delete(tile);
    this.moving.delete(tile);
    this.dirty.delete(tile);
    this.resize?.unobserve(tile);
    this.relayout();
  }

  /** The tile has a flip to run. */
  start(tile: StageTile): void {
    this.moving.add(tile);
    this.schedule();
  }

  /** The tile has stopped on its own (reduced motion, new reel). */
  stop(tile: StageTile): void {
    if (this.moving.delete(tile)) tile.settle();
  }

  /** Draw the tile again on the next frame. */
  redraw(tile: StageTile): void {
    this.dirty.add(tile);
    this.schedule();
  }

  dispose(): void {
    this.disposed = true;
    this.unschedule();
    this.resize?.disconnect();
    this.styles?.disconnect();
    this.cleanup.forEach((fn) => fn());
    this.canvas.remove();
    this.tiles.clear();
    this.moving.clear();
    this.dirty.clear();
  }

  // ---------------------------------------------------------------------------------------------

  /** Read the tiles' places and looks again. Call after a style change the board cannot see, such as a media query. */
  refresh(): void {
    this.layoutDirty = true;
    this.schedule();
  }

  private relayout(): void {
    this.refresh();
  }

  private watchPixelRatio(): void {
    const query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const onChange = () => {
      query.removeEventListener("change", onChange);
      if (this.disposed) return;
      this.relayout();
      this.watchPixelRatio();
    };
    query.addEventListener("change", onChange);
    this.cleanup.push(() => query.removeEventListener("change", onChange));
  }

  /** Read every tile's place and look, resize the canvas, and paint everything. */
  private layout(): void {
    this.layoutDirty = false;
    const { host, canvas } = this;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(host.clientWidth * dpr);
    const height = Math.round(host.clientHeight * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const box = host.getBoundingClientRect();
    // getBoundingClientRect includes transforms; the canvas does not, so undo any scale.
    const sx = host.offsetWidth ? box.width / host.offsetWidth : 1;
    const sy = host.offsetHeight ? box.height / host.offsetHeight : 1;
    for (const tile of this.tiles) {
      const r = tile.getBoundingClientRect();
      tile.rect = {
        x: Math.round(((r.left - box.left) / sx - host.clientLeft) * dpr),
        y: Math.round(((r.top - box.top) / sy - host.clientTop) * dpr),
        w: Math.round((r.width / sx) * dpr),
        h: Math.round((r.height / sy) * dpr),
      };
      tile.look = readLook(tile, dpr);
    }
    this.renderer.invalidate();
    this.dirty.clear();
    this.ctx?.clearRect(0, 0, canvas.width, canvas.height);
    const now = performance.now();
    for (const tile of this.tiles) this.paint(tile, now, false);
  }

  private paint(tile: StageTile, now: number, clear: boolean): void {
    const { ctx } = this;
    const { rect, look, mechanism: mech } = tile;
    if (!ctx || !look || !mech || rect.w <= 0 || rect.h <= 0 || tile.reel.length === 0) return;
    if (clear) ctx.clearRect(rect.x, rect.y, rect.w, rect.h);
    const p = mech.progress(now);
    const from = tile.reel[mech.index].face;
    if (p === null) this.renderer.drawStatic(ctx, rect, look, from);
    else this.renderer.drawStep(ctx, rect, look, from, tile.reel[(mech.index + 1) % mech.size].face, p);
  }

  private schedule(): void {
    if (this.scheduled || this.disposed) return;
    // rAF keeps running in a visible but unfocused tab; fall back to timers while hidden so the
    // mechanics (and settled()) still progress.
    if (typeof document !== "undefined" && document.hidden) {
      this.scheduled = { timer: setTimeout(this.frame, 50) };
    } else {
      this.scheduled = { raf: requestAnimationFrame(this.frame) };
    }
  }

  private unschedule(): void {
    if (!this.scheduled) return;
    if (this.scheduled.raf !== undefined) cancelAnimationFrame(this.scheduled.raf);
    if (this.scheduled.timer !== undefined) clearTimeout(this.scheduled.timer);
    this.scheduled = null;
  }

  private readonly frame = (): void => {
    this.scheduled = null;
    if (this.disposed) return;
    if (this.layoutDirty) this.layout();
    const now = performance.now();

    const stopped: StageTile[] = [];
    for (const tile of this.moving) {
      const mech = tile.mechanism!;
      mech.advance(now, (index) => tile.landed(index));
      this.dirty.add(tile);
      if (!mech.moving) {
        this.moving.delete(tile);
        stopped.push(tile);
      }
    }
    for (const tile of this.dirty) this.paint(tile, now, true);
    this.dirty.clear();

    if (this.moving.size > 0 || this.layoutDirty) this.schedule();
    for (const tile of stopped) tile.settle();
  };
}
