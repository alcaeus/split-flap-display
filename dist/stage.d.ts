import type { TileMechanism } from "./mechanism.js";
import { type Look, type Rect } from "./renderer.js";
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
/**
 * Draws every tile of a host (a board, or a lone tile) onto one canvas laid over it. The tiles stay
 * ordinary elements that CSS lays out; the stage reads where they are and paints into those spots.
 * One canvas keeps hundreds of flipping tiles cheap: no per-tile layers, no per-frame layout.
 */
export declare class Stage {
    private readonly host;
    readonly canvas: HTMLCanvasElement;
    private readonly ctx;
    private readonly renderer;
    private readonly tiles;
    private readonly moving;
    private readonly dirty;
    private readonly cleanup;
    private readonly resize;
    private readonly styles;
    private scheduled;
    private layoutDirty;
    private disposed;
    constructor(host: HTMLElement);
    add(tile: StageTile): void;
    remove(tile: StageTile): void;
    /** The tile has a flip to run. */
    start(tile: StageTile): void;
    /** The tile has stopped on its own (reduced motion, new reel). */
    stop(tile: StageTile): void;
    /** Draw the tile again on the next frame. */
    redraw(tile: StageTile): void;
    dispose(): void;
    /** Read the tiles' places and looks again. Call after a style change the board cannot see, such as a media query. */
    refresh(): void;
    private relayout;
    private watchPixelRatio;
    /** Read every tile's place and look, resize the canvas, and paint everything. */
    private layout;
    private paint;
    private schedule;
    private unschedule;
    private readonly frame;
}
