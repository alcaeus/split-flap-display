import { TileMechanism } from "./mechanism.js";
import { type Flap, type Reel } from "./reel.js";
import type { Look, Rect } from "./renderer.js";
import { Stage, type StageTile } from "./stage.js";
export interface StepDetail {
    /** The flap that just became visible. */
    flap: Flap;
    id: string;
}
/** Implemented by the board, so a tile can find the stage it draws on. */
export interface StageHost extends HTMLElement {
    readonly stage: Stage;
}
/**
 * `<split-flap-tile value="A">`: one tile that flips forward through its reel to `value`.
 *
 * The reel is the tile's `<split-flap-flap>` children, or the presets named by `reel` (default
 * `alphanumeric`). Size and look come from `--split-flap-*` custom properties. The tile is an
 * ordinary box for layout; its board draws it onto a canvas.
 */
export declare class SplitFlapTile extends HTMLElement implements StageTile {
    #private;
    static observedAttributes: string[];
    rect: Rect;
    look: Look | null;
    /** The flap id the tile is flipping to, or already showing. */
    get value(): string;
    set value(id: string);
    /** The flap id showing now. While the tile is flipping, this is the one that last landed. */
    get current(): string;
    get reel(): Reel;
    get mechanism(): TileMechanism | null;
    /** Resolves once the tile has stopped. */
    settled(): Promise<void>;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string): void;
    /** @internal Draw this tile on `stage`. */
    attach(stage: Stage): void;
    /** @internal */
    landed(index: number): void;
    /** @internal */
    settle(): void;
}
