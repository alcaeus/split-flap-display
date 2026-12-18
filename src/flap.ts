import { BLANK, type Face, type Flap } from "./reel.js";

/**
 * `<split-flap-flap value="DB" color="#e2001a" label="Deutsche Bahn">…</split-flap-flap>`
 *
 * Declares one flap on its tile's reel. The element itself is never shown. What the flap shows is
 * read from it: an `<svg>` or `<img>` child is drawn as an image, otherwise its text is drawn.
 * Without `value`, the text is the id, and an empty flap is the blank. Flaps flip in the order
 * they are written.
 */
export class SplitFlapFlap extends HTMLElement {
  get flap(): Flap {
    return flapFromElement(this);
  }
}

const blobUrls = new Map<string, string>();

/** A `data:`-free URL for an SVG element, so it can be drawn with `drawImage`. */
function svgUrl(svg: Element): string {
  const clone = svg.cloneNode(true) as SVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // Without a size, an SVG image has no intrinsic size to scale from.
  const box = svg.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  if (box?.length === 4) {
    if (!clone.hasAttribute("width")) clone.setAttribute("width", String(box[2]));
    if (!clone.hasAttribute("height")) clone.setAttribute("height", String(box[3]));
  }
  const markup = new XMLSerializer().serializeToString(clone);
  let url = blobUrls.get(markup);
  if (!url) {
    url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    blobUrls.set(markup, url);
  }
  return url;
}

export function flapFromElement(el: Element): Flap {
  const content = el.textContent?.trim() ?? "";
  const id = el.getAttribute("value") ?? (content || BLANK);
  const color = el.getAttribute("color") ?? undefined;
  const media = el.querySelector("svg, img");
  const src = media ? (media.localName === "img" ? (media as HTMLImageElement).src : svgUrl(media)) : undefined;
  const text = src || color ? undefined : content || undefined;
  const face: Face = { key: `f:${color ?? ""}:${src ?? ""}:${text ?? ""}`, color, text, src };
  return { id, label: el.getAttribute("label") ?? (id === BLANK ? "" : content || id), face };
}
