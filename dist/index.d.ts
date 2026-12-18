import { SplitFlapBoard, SplitFlapRow } from "./board.js";
import { SplitFlapFlap } from "./flap.js";
import { SplitFlapTile } from "./tile.js";
export { SplitFlapBoard, SplitFlapFlap, SplitFlapRow, SplitFlapTile };
export { BLANK, COLORS, EMOJI_COLORS, findFlap, forwardSteps, presetReel, tokenize, type Face, type Flap, type Reel } from "./reel.js";
export { TileMechanism } from "./mechanism.js";
export type { StepDetail } from "./tile.js";
export { Stage } from "./stage.js";
/** Register the elements. Runs on import; call it yourself only to register in another registry. */
export declare function defineSplitFlap(registry?: CustomElementRegistry): void;
declare global {
    interface HTMLElementTagNameMap {
        "split-flap-board": SplitFlapBoard;
        "split-flap-row": SplitFlapRow;
        "split-flap-tile": SplitFlapTile;
        "split-flap-flap": SplitFlapFlap;
    }
}
