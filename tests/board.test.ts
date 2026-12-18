import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import type { SplitFlapBoard } from "../src/board";
import type { SplitFlapTile } from "../src/tile";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
});
afterEach(() => vi.useRealTimers());

/** Advance by `ms` plus a frame: the board only notices a landed flap on its next frame. */
const run = (ms: number) => vi.advanceTimersByTimeAsync(ms + 40);

const tiles = (n: number, extra = "") => `<split-flap-tile ${extra}></split-flap-tile>`.repeat(n);

const board = (html: string): SplitFlapBoard => {
  document.body.innerHTML = `<split-flap-board step-ms="10" step-variation="0">${html}</split-flap-board>`;
  return document.querySelector("split-flap-board") as SplitFlapBoard;
};

const shown = (el: Element) => Array.from(el.querySelectorAll<SplitFlapTile>("split-flap-tile")).map((t) => t.value);

describe("split-flap-board", () => {
  it("spreads text over the tiles of one row, padding with blanks", async () => {
    const el = board(`<split-flap-row>${tiles(5)}</split-flap-row>`);
    const done = el.setText("HI");
    await run(10 * 50);
    await done;
    expect(shown(el)).toEqual(["H", "I", " ", " ", " "]);
  });

  it("cuts off text longer than the row", () => {
    const el = board(`<split-flap-row>${tiles(3)}</split-flap-row>`);
    el.setText("ABCDEF");
    expect(shown(el)).toEqual(["A", "B", "C"]);
  });

  it("puts one line on each row, wherever the tiles sit in the markup", () => {
    const el = board(
      `<split-flap-row>${tiles(2)}</split-flap-row>
       <split-flap-row><div class="wrap">${tiles(2)}</div></split-flap-row>`,
    );
    el.setText(["AB", "CD"]);
    expect(shown(el)).toEqual(["A", "B", "C", "D"]);
  });

  it("splits a string on line breaks and drops lines beyond the last row", () => {
    const el = board(`<split-flap-row>${tiles(1)}</split-flap-row><split-flap-row>${tiles(1)}</split-flap-row>`);
    el.setText("A\nB\nC");
    expect(shown(el)).toEqual(["A", "B"]);
  });

  it("works on a board without rows", () => {
    const el = board(tiles(4));
    el.setText("ABCD");
    expect(shown(el)).toEqual(["A", "B", "C", "D"]);
  });

  it("maps emoji squares to colour flaps", () => {
    const el = board(`<split-flap-row><split-flap-tile reel="colors"></split-flap-tile></split-flap-row>`);
    el.setText("🟩");
    expect(shown(el)).toEqual(["green"]);
  });

  it("leaves named tiles out of the text flow and sets them by name", () => {
    const el = board(
      `<split-flap-row><split-flap-tile name="logo" reel="digits"></split-flap-tile>${tiles(2)}</split-flap-row>`,
    );
    el.setText("XY");
    el.set({ logo: "7" });
    expect(shown(el)).toEqual(["7", "X", "Y"]);
    expect(() => el.set({ nope: "1" })).toThrow(/no tile named "nope"/);
  });

  it("settled() waits for every tile", async () => {
    const el = board(`<split-flap-row>${tiles(2, 'value="A"')}</split-flap-row>`);
    el.setText("CZ");
    const done = vi.fn();
    void el.settled().then(done);
    await vi.advanceTimersByTimeAsync(30);
    expect(done).not.toHaveBeenCalled();
    await run(10 * 30);
    expect(done).toHaveBeenCalled();
  });

  it("inherits step-ms from the board", async () => {
    const el = board(`<split-flap-row>${tiles(1, 'value="A"')}</split-flap-row>`);
    const t = el.tiles[0];
    t.value = "B";
    await run(10);
    expect(t.current).toBe("B");
  });

  it("describes itself to screen readers as one label", async () => {
    const el = board(
      `<split-flap-row>${tiles(3)}</split-flap-row><split-flap-row>${tiles(2)}</split-flap-row>`,
    );
    el.setText(["HI", "OK"]);
    await run(10 * 50);
    expect(el.getAttribute("aria-label")).toBe("HI / OK");
  });
});
