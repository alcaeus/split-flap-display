import type { Face } from "./reel.js";

/** How a tile looks, read from the tile's computed style. */
export interface Look {
  /** Identity for the drawing cache. */
  key: string;
  flapColor: string;
  textColor: string;
  hingeColor: string;
  /** Corner radius, device pixels. */
  radius: number;
  fontFamily: string;
  fontWeight: string;
  /** Glyph height as a fraction of the tile height. */
  fontScale: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Surface = HTMLCanvasElement | OffscreenCanvas;

/** Share of a step spent falling; the rest is the bounce and settle after landing. */
export const LAND_AT = 0.7;
const BOUNCE = 0.2; // radians of rebound after landing

/** Fold angle (0 = flap upright, π = flat on the bottom half) at step progress `p`. */
export function foldAngle(p: number): number {
  if (p < LAND_AT) {
    const q = p / LAND_AT;
    return Math.PI * (0.3 * q + 0.7 * q * q); // released, then gravity accelerates it
  }
  const r = (p - LAND_AT) / (1 - LAND_AT);
  return Math.PI - BOUNCE * Math.sin(Math.PI * r) * (1 - r);
}

interface Picture {
  img: HTMLImageElement;
  ready: boolean;
}
const pictures = new Map<string, Picture>();

/**
 * Renders each flap once per (tile size, look) into an offscreen canvas and composes tiles from
 * their halves. All coordinates are device pixels.
 */
export class FlapRenderer {
  private cache = new Map<string, Surface>();
  private glyphScales = new Map<string, number>();

  /** `onPicture` runs when an image has loaded, so the board can redraw. */
  constructor(private onPicture: () => void) {}

  invalidate(): void {
    this.cache.clear();
    this.glyphScales.clear();
  }

  private picture(src: string): Picture {
    let pic = pictures.get(src);
    if (!pic) {
      const img = new Image();
      pic = { img, ready: false };
      const entry = pic;
      img.onload = () => {
        entry.ready = true;
        for (const cb of waiting.get(src) ?? []) cb();
        waiting.delete(src);
      };
      img.src = src;
      pictures.set(src, pic);
    }
    return pic;
  }

  private image(face: Face, r: Rect, look: Look): Surface {
    const pic = face.src ? this.picture(face.src) : null;
    if (pic && !pic.ready) {
      const list = waiting.get(face.src!) ?? new Set();
      list.add(this.onPicture);
      waiting.set(face.src!, list);
    }
    const key = `${r.w}x${r.h}|${look.key}|${face.key}|${pic?.ready ? 1 : 0}`;
    let img = this.cache.get(key);
    if (!img) {
      img = this.paint(face, r.w, r.h, look, pic?.ready ? pic.img : null);
      this.cache.set(key, img);
    }
    return img;
  }

  private surface(w: number, h: number): Surface {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  private paint(face: Face, w: number, h: number, look: Look, picture: HTMLImageElement | null): Surface {
    const img = this.surface(w, h);
    const ctx = img.getContext("2d") as CanvasRenderingContext2D;
    const half = h / 2;

    ctx.save();
    roundRect(ctx, 0, 0, w, h, look.radius);
    ctx.clip();
    ctx.fillStyle = face.color ?? look.flapColor;
    ctx.fillRect(0, 0, w, h);

    // Each half is a slightly curved card: lighter at the top edge, darker towards the hinge.
    const top = ctx.createLinearGradient(0, 0, 0, half);
    top.addColorStop(0, "rgba(255,255,255,0.07)");
    top.addColorStop(1, "rgba(0,0,0,0.10)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, half);
    const bottom = ctx.createLinearGradient(0, half, 0, h);
    bottom.addColorStop(0, "rgba(255,255,255,0.03)");
    bottom.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = bottom;
    ctx.fillRect(0, half, w, half);

    if (picture) this.drawPicture(ctx, picture, w, h);
    else if (face.text) this.glyph(ctx, face.text, w, h, look);

    // Bevel highlight on the top edge and the hinge split.
    const px = Math.max(1, Math.round(h / 90));
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 0, w, px);
    const hinge = Math.max(1, Math.round(h * 0.022));
    ctx.fillStyle = look.hingeColor;
    ctx.fillRect(0, Math.round(half - hinge / 2), w, hinge);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, Math.round(half + hinge / 2), w, px);
    ctx.restore();
    return img;
  }

  private drawPicture(ctx: CanvasRenderingContext2D, pic: HTMLImageElement, w: number, h: number): void {
    const iw = pic.naturalWidth || 1;
    const ih = pic.naturalHeight || 1;
    const scale = Math.min((w * 0.8) / iw, (h * 0.6) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(pic, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  private glyph(ctx: CanvasRenderingContext2D, text: string, w: number, h: number, look: Look): void {
    ctx.font = `${look.fontWeight} ${h * look.fontScale}px ${look.fontFamily}`;
    // Condense every glyph by the same factor, chosen so the widest letter fits the tile.
    const scaleKey = `${w}x${h}|${look.key}`;
    let glyphScale = this.glyphScales.get(scaleKey);
    if (glyphScale === undefined) {
      glyphScale = Math.min(1, (w * 0.78) / ctx.measureText("W").width);
      this.glyphScales.set(scaleKey, glyphScale);
    }
    const m = ctx.measureText(text);
    const scale = Math.min(glyphScale, (w * 0.86) / m.width);
    ctx.save();
    ctx.translate(w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    ctx.scale(scale, 1);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = look.textColor;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  /** Draw a tile at rest. */
  drawStatic(ctx: CanvasRenderingContext2D, r: Rect, look: Look, face: Face): void {
    ctx.drawImage(this.image(face, r, look), r.x, r.y);
  }

  /** Draw a tile part way through the step from `from` to `to`. */
  drawStep(ctx: CanvasRenderingContext2D, r: Rect, look: Look, from: Face, to: Face, p: number): void {
    const { w, h } = r;
    const half = h / 2;
    const hy = r.y + half;
    const a = foldAngle(p);
    const cos = Math.cos(a);
    const next = this.image(to, r, look);
    const cur = this.image(from, r, look);

    // Behind the leaf: the next flap's top half, and the current flap's bottom half.
    ctx.drawImage(next, 0, 0, w, half, r.x, r.y, w, half);
    ctx.drawImage(cur, 0, half, w, half, r.x, hy, w, half);

    // Shadow cast by the leaf: on the newly revealed top while the leaf is still up, and on the
    // bottom half as the leaf comes down over it.
    ctx.save();
    roundRect(ctx, r.x, r.y, w, h, look.radius);
    ctx.clip();
    if (cos > 0) shade(ctx, r.x, r.y, w, half, 0.55 * cos);
    else shade(ctx, r.x, hy, w, half, 0.45 * -cos);
    ctx.restore();

    if (cos >= 0) {
      // First half of the fall: the current flap's top half folds down towards the viewer.
      const span = half * cos;
      if (span >= 0.5) {
        ctx.drawImage(cur, 0, 0, w, half, r.x, hy - span, w, span);
        shade(ctx, r.x, hy - span, w, span, 0.5 * (1 - cos));
      }
    } else {
      // Second half: the back of the leaf, which is the next flap's bottom half, opens downwards.
      const span = half * -cos;
      if (span >= 0.5) {
        ctx.drawImage(next, 0, half, w, half, r.x, hy, w, span);
        shade(ctx, r.x, hy, w, span, 0.35 * (1 + cos));
      }
    }
  }
}

const waiting = new Map<string, Set<() => void>>();

function shade(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number): void {
  if (alpha <= 0.005 || h <= 0) return;
  ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}
