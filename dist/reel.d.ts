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
export declare const BLANK = " ";
export declare const COLORS: Readonly<Record<string, string>>;
/** Emoji colour squares accepted by `SplitFlapBoard.setText()`, mapped to colour ids. */
export declare const EMOJI_COLORS: Readonly<Record<string, string>>;
export declare const PRESET_NAMES: string[];
/**
 * Build a reel from a space-separated list of presets and number ranges, e.g. `"alphanumeric
 * colors"` or `"00..59"`. A flap that is already on the reel is not added twice.
 */
export declare function presetReel(names: string): Reel;
/** Number of forward steps from flap `from` to flap `to` on a reel of `n` flaps. */
export declare function forwardSteps(from: number, to: number, n: number): number;
/** Index of the flap with `id`, or -1. Characters fall back to upper case. */
export declare function findFlap(reel: Reel, id: string): number;
/** Index of the reel's blank flap: `" "` if present, otherwise the first flap. */
export declare const blankIndex: (reel: Reel) => number;
/**
 * Split text into flap ids, one per tile. Iterates by code point (not UTF-16 unit), maps emoji
 * colour squares to colour ids and drops variation selectors.
 */
export declare function tokenize(value: string): string[];
