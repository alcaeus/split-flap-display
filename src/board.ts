import { BLANK, tokenize } from "./reel.js";
import { Stage } from "./stage.js";
import type { SplitFlapTile } from "./tile.js";

/** `<split-flap-row>`: a line of tiles. It is a flex row by default; style it however you like. */
export class SplitFlapRow extends HTMLElement {}

/**
 * `<split-flap-board>`: a container of tiles with no fixed layout. Arrange the tiles with
 * ordinary markup and CSS; the board only offers helpers to set many of them at once.
 *
 * - `setText()` spreads text over the tiles that have no `name`, one line per `<split-flap-row>`
 *   (or over the board itself if it has no rows).
 * - `set()` sets tiles by their `name` attribute.
 * - `step-ms` and `step-variation` attributes are inherited by the tiles.
 */
export class SplitFlapBoard extends HTMLElement {
  #labelQueued = false;
  #stage: Stage | null = null;

  /** The canvas all tiles of this board are drawn on. */
  get stage(): Stage {
    return (this.#stage ??= new Stage(this));
  }

  connectedCallback(): void {
    this.setAttribute("role", "img");
    this.addEventListener("split-flap-change", this.#onChange);
    // Tiles upgraded before this board could not find its stage. Tiles not upgraded yet will.
    for (const tile of this.tiles) if (typeof tile.attach === "function") tile.attach(this.stage);
    this.#updateLabel();
  }

  disconnectedCallback(): void {
    this.removeEventListener("split-flap-change", this.#onChange);
    this.#stage?.dispose();
    this.#stage = null;
  }

  /**
   * Read the tiles' places and looks again. The board does so by itself when it or a tile is
   * resized or its `class` or `style` changes; call this after other style changes.
   */
  refresh(): void {
    this.stage.refresh();
  }

  /** Every tile in the board, in document order. */
  get tiles(): SplitFlapTile[] {
    return Array.from(this.querySelectorAll<SplitFlapTile>("split-flap-tile"));
  }

  /**
   * Show text. Each line fills the unnamed tiles of one row, by code point, padded with blanks
   * and cut off when too long. Emoji colour squares select colour flaps. Lines beyond the last
   * row are dropped. Resolves once every tile has stopped.
   */
  setText(text: string | readonly string[]): Promise<void> {
    const lines = typeof text === "string" ? text.split("\n") : text;
    const rows = new Map<Element, SplitFlapTile[]>();
    for (const tile of this.tiles) {
      if (tile.hasAttribute("name")) continue;
      const row = tile.closest("split-flap-row") ?? this;
      rows.set(row, [...(rows.get(row) ?? []), tile]);
    }
    [...rows.values()].forEach((tiles, i) => {
      const tokens = tokenize(lines[i] ?? "");
      tiles.forEach((tile, col) => (tile.value = tokens[col] ?? BLANK));
    });
    return this.settled();
  }

  /** Set tiles by name: `board.set({ operator: "DB", gate: "7" })`. Unknown names throw. */
  set(values: Readonly<Record<string, string>>): Promise<void> {
    for (const [name, value] of Object.entries(values)) {
      const tile = this.querySelector<SplitFlapTile>(`split-flap-tile[name="${CSS.escape(name)}"]`);
      if (!tile) throw new Error(`split-flap: no tile named ${JSON.stringify(name)}`);
      tile.value = value;
    }
    return this.settled();
  }

  /** Resolves once every tile has stopped. */
  async settled(): Promise<void> {
    await Promise.all(this.tiles.map((tile) => tile.settled()));
  }

  readonly #onChange = (): void => {
    if (this.#labelQueued) return;
    this.#labelQueued = true;
    queueMicrotask(() => {
      this.#labelQueued = false;
      this.#updateLabel();
    });
  };

  /** One accessible name for the whole board: the text of each row, joined with " / ". */
  #updateLabel(): void {
    const rows = new Map<Element, string>();
    for (const tile of this.tiles) {
      const row = tile.closest("split-flap-row") ?? this;
      rows.set(row, (rows.get(row) ?? "") + (tile.getAttribute("aria-label") ?? ""));
    }
    const label = [...rows.values()].map((r) => r.trim()).filter(Boolean).join(" / ");
    this.setAttribute("aria-label", label || "Split-flap board");
  }
}
