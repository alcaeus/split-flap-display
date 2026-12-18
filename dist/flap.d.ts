import { type Flap } from "./reel.js";
/**
 * `<split-flap-flap value="DB" color="#e2001a" label="Deutsche Bahn">…</split-flap-flap>`
 *
 * Declares one flap on its tile's reel. The element itself is never shown. What the flap shows is
 * read from it: an `<svg>` or `<img>` child is drawn as an image, otherwise its text is drawn.
 * Without `value`, the text is the id, and an empty flap is the blank. Flaps flip in the order
 * they are written.
 */
export declare class SplitFlapFlap extends HTMLElement {
    get flap(): Flap;
}
export declare function flapFromElement(el: Element): Flap;
