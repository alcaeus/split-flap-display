import { BLANK, type Flap } from "./reel.js";

/**
 * `<split-flap-flap value="DB" color="#e2001a" label="Deutsche Bahn">…</split-flap-flap>`
 *
 * Declares one flap on its tile's reel. The element itself is never shown: its child nodes (text,
 * `<svg>`, `<img>`, anything) are cloned onto the tile's faces. Without `value`, the text content
 * is the id, and an empty flap is the blank. Flaps flip in the order they are written.
 */
export class SplitFlapFlap extends HTMLElement {
  connectedCallback(): void {
    this.hidden = true;
  }

  get flap(): Flap {
    return flapFromElement(this);
  }
}

export function flapFromElement(el: Element): Flap {
  const id = el.getAttribute("value") ?? (el.textContent?.trim() || BLANK);
  const color = el.getAttribute("color") ?? undefined;
  return {
    id,
    color,
    label: el.getAttribute("label") ?? (id === BLANK ? "" : el.textContent?.trim() || id),
    content: Array.from(el.childNodes),
  };
}
