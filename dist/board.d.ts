import { Stage } from "./stage.js";
import type { SplitFlapTile } from "./tile.js";
/** `<split-flap-row>`: a line of tiles. It is a flex row by default; style it however you like. */
export declare class SplitFlapRow extends HTMLElement {
}
/**
 * `<split-flap-board>`: a container of tiles with no fixed layout. Arrange the tiles with
 * ordinary markup and CSS; the board only offers helpers to set many of them at once.
 *
 * - `setText()` spreads text over the tiles that have no `name`, one line per `<split-flap-row>`
 *   (or over the board itself if it has no rows).
 * - `set()` sets tiles by their `name` attribute.
 * - `step-ms` and `step-variation` attributes are inherited by the tiles.
 */
export declare class SplitFlapBoard extends HTMLElement {
    #private;
    /** The canvas all tiles of this board are drawn on. */
    get stage(): Stage;
    connectedCallback(): void;
    disconnectedCallback(): void;
    /**
     * Read the tiles' places and looks again. The board does so by itself when it or a tile is
     * resized or its `class` or `style` changes; call this after other style changes.
     */
    refresh(): void;
    /** Every tile in the board, in document order. */
    get tiles(): SplitFlapTile[];
    /**
     * Show text. Each line fills the unnamed tiles of one row, by code point, padded with blanks
     * and cut off when too long. Emoji colour squares select colour flaps. Lines beyond the last
     * row are dropped. Resolves once every tile has stopped.
     */
    setText(text: string | readonly string[]): Promise<void>;
    /** Set tiles by name: `board.set({ operator: "DB", gate: "7" })`. Unknown names throw. */
    set(values: Readonly<Record<string, string>>): Promise<void>;
    /** Resolves once every tile has stopped. */
    settled(): Promise<void>;
}
