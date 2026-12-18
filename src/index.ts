import { SplitFlapBoard, SplitFlapRow } from "./board.js";
import { SplitFlapFlap } from "./flap.js";
import { BOARD_CSS } from "./styles.js";
import { SplitFlapTile } from "./tile.js";

export { SplitFlapBoard, SplitFlapFlap, SplitFlapRow, SplitFlapTile };
export { BLANK, COLORS, EMOJI_COLORS, findFlap, forwardSteps, presetReel, tokenize, type Flap, type Reel } from "./reel.js";
export type { StepDetail } from "./tile.js";

/** Register the elements. Runs on import; call it yourself only to register in another registry. */
export function defineSplitFlap(registry: CustomElementRegistry = customElements): void {
  const define = (name: string, ctor: CustomElementConstructor) => registry.get(name) || registry.define(name, ctor);
  define("split-flap-flap", SplitFlapFlap);
  define("split-flap-tile", SplitFlapTile);
  define("split-flap-row", SplitFlapRow);
  define("split-flap-board", SplitFlapBoard);
  if (!document.getElementById("split-flap-styles")) {
    const style = document.createElement("style");
    style.id = "split-flap-styles";
    style.textContent = BOARD_CSS;
    // First in <head>, so any stylesheet of the page overrides it.
    document.head.prepend(style);
  }
}

defineSplitFlap();

declare global {
  interface HTMLElementTagNameMap {
    "split-flap-board": SplitFlapBoard;
    "split-flap-row": SplitFlapRow;
    "split-flap-tile": SplitFlapTile;
    "split-flap-flap": SplitFlapFlap;
  }
}
