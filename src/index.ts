import { SplitFlapBoard, SplitFlapRow } from "./board.js";
import { SplitFlapFlap } from "./flap.js";
import { CSS } from "./styles.js";
import { SplitFlapTile } from "./tile.js";

export { SplitFlapBoard, SplitFlapFlap, SplitFlapRow, SplitFlapTile };
export { BLANK, COLORS, EMOJI_COLORS, findFlap, forwardSteps, presetReel, tokenize, type Face, type Flap, type Reel } from "./reel.js";
export { TileMechanism } from "./mechanism.js";
export type { StepDetail } from "./tile.js";
export { Stage } from "./stage.js";

/** Register the elements. Runs on import; call it yourself only to register in another registry. */
export function defineSplitFlap(registry: CustomElementRegistry = customElements): void {
  const define = (name: string, ctor: CustomElementConstructor) => registry.get(name) || registry.define(name, ctor);
  // Boards first, so the tiles inside an existing board find their stage as they upgrade.
  define("split-flap-board", SplitFlapBoard);
  define("split-flap-row", SplitFlapRow);
  define("split-flap-flap", SplitFlapFlap);
  define("split-flap-tile", SplitFlapTile);
  if (!document.getElementById("split-flap-styles")) {
    const style = document.createElement("style");
    style.id = "split-flap-styles";
    style.textContent = CSS;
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
