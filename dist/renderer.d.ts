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
/** Share of a step spent falling; the rest is the bounce and settle after landing. */
export declare const LAND_AT = 0.7;
/** Fold angle (0 = flap upright, π = flat on the bottom half) at step progress `p`. */
export declare function foldAngle(p: number): number;
/**
 * Renders each flap once per (tile size, look) into an offscreen canvas and composes tiles from
 * their halves. All coordinates are device pixels.
 */
export declare class FlapRenderer {
    private onPicture;
    private cache;
    private glyphScales;
    /** `onPicture` runs when an image has loaded, so the board can redraw. */
    constructor(onPicture: () => void);
    invalidate(): void;
    private picture;
    private image;
    private surface;
    private paint;
    private drawPicture;
    private glyph;
    /** Draw a tile at rest. */
    drawStatic(ctx: CanvasRenderingContext2D, r: Rect, look: Look, face: Face): void;
    /** Draw a tile part way through the step from `from` to `to`. */
    drawStep(ctx: CanvasRenderingContext2D, r: Rect, look: Look, from: Face, to: Face, p: number): void;
}
