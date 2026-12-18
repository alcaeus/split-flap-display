/** What a flap looks like. The board draws it onto a canvas. */
export interface Face {
  /** Identity for the drawing cache: equal keys draw the same picture. */
  readonly key: string;
  /** Solid background, replacing the flap colour. */
  readonly color?: string;
  /** Text, drawn condensed to fit the tile. */
  readonly text?: string;
  /** Image (URL) drawn instead of the text, contained in the tile. */
  readonly src?: string;
}

/** One flap on a reel. */
export interface Flap {
  /** What you set on a tile (`value`) to show this flap. */
  readonly id: string;
  /** Accessible name. Defaults to the id. */
  readonly label: string;
  readonly face: Face;
}

/** An ordered, circular list of flaps. A tile only ever rotates forward through it. */
export type Reel = readonly Flap[];

export const BLANK = " ";

export const COLORS: Readonly<Record<string, string>> = {
  red: "#e2523f",
  orange: "#ee8f3c",
  yellow: "#f2cf4a",
  green: "#5bbd7c",
  blue: "#4b84e4",
  purple: "#9a6bdc",
  white: "#efeee9",
  black: "#121212",
};

/** Emoji colour squares accepted by `SplitFlapBoard.setText()`, mapped to colour ids. */
export const EMOJI_COLORS: Readonly<Record<string, string>> = {
  "🟥": "red",
  "🟧": "orange",
  "🟨": "yellow",
  "🟩": "green",
  "🟦": "blue",
  "🟪": "purple",
  "⬜": "white",
  "⬛": "black",
};

const range = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) out.push(String.fromCharCode(c));
  return out;
};

const text = (id: string, color?: string): Flap => ({
  id,
  label: id,
  face: { key: `t:${id}:${color ?? ""}`, color, text: id === BLANK || color ? undefined : id },
});

const PRESETS: Record<string, () => Flap[]> = {
  /** `[" ", A–Z, 0–9, and . , : - / + ! ? % $ & ']` */
  alphanumeric: () => [BLANK, ...range("A", "Z"), ...range("0", "9"), ...[..."., :-/+!?%$&'"].filter((c) => c !== " ")].map((c) => text(c)),
  digits: () => [BLANK, ...range("0", "9")].map((c) => text(c)),
  /** Blank, then the eight colour flaps. */
  colors: () => [text(BLANK), ...Object.entries(COLORS).map(([id, color]) => ({ ...text(id, color), label: id }))],
};

export const PRESET_NAMES = Object.keys(PRESETS);

/** `"00..23"`: the numbers from 00 to 23, padded to the width of the first. No blank flap. */
function numberRange(spec: string): Flap[] | null {
  const m = /^(\d+)\.\.(\d+)$/.exec(spec);
  if (!m) return null;
  const [from, to] = [Number(m[1]), Number(m[2])];
  if (to < from) throw new Error(`split-flap: reel range "${spec}" ends before it starts`);
  return Array.from({ length: to - from + 1 }, (_, i) => text(String(from + i).padStart(m[1].length, "0")));
}

/**
 * Build a reel from a space-separated list of presets and number ranges, e.g. `"alphanumeric
 * colors"` or `"00..59"`. A flap that is already on the reel is not added twice.
 */
export function presetReel(names: string): Reel {
  const flaps: Flap[] = [];
  for (const name of names.split(/\s+/).filter(Boolean)) {
    const build = PRESETS[name] ?? (() => numberRange(name));
    const added = build();
    if (!added) throw new Error(`split-flap: unknown reel preset "${name}" (expected one of ${PRESET_NAMES.join(", ")}, or a range like 00..59)`);
    for (const flap of added) if (!flaps.some((f) => f.id === flap.id)) flaps.push(flap);
  }
  return flaps;
}

/** Number of forward steps from flap `from` to flap `to` on a reel of `n` flaps. */
export function forwardSteps(from: number, to: number, n: number): number {
  return (((to - from) % n) + n) % n;
}

/** Index of the flap with `id`, or -1. Characters fall back to upper case. */
export function findFlap(reel: Reel, id: string): number {
  const exact = reel.findIndex((flap) => flap.id === id);
  if (exact !== -1) return exact;
  const upper = id.toUpperCase();
  return upper === id ? -1 : reel.findIndex((flap) => flap.id === upper);
}

/** Index of the reel's blank flap: `" "` if present, otherwise the first flap. */
export const blankIndex = (reel: Reel): number => Math.max(0, reel.findIndex((f) => f.id === BLANK));

/**
 * Split text into flap ids, one per tile. Iterates by code point (not UTF-16 unit), maps emoji
 * colour squares to colour ids and drops variation selectors.
 */
export function tokenize(value: string): string[] {
  const out: string[] = [];
  for (const ch of value) {
    if (ch === "\uFE0F" || ch === "\uFE0E") continue;
    out.push(EMOJI_COLORS[ch] ?? ch);
  }
  return out;
}
