import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import type { SplitFlapTile } from "../src/tile";

const tile = (attrs = "", inner = ""): SplitFlapTile => {
  document.body.innerHTML = `<split-flap-tile step-ms="100" step-variation="0" ${attrs}>${inner}</split-flap-tile>`;
  return document.querySelector("split-flap-tile") as SplitFlapTile;
};

beforeEach(() => {
  vi.useFakeTimers();
  // Fake timers drive the fallback path, which is also what browsers without Web Animations take.
  (HTMLElement.prototype as { animate?: unknown }).animate = undefined;
});
afterEach(() => vi.useRealTimers());

const steps = (el: SplitFlapTile) => {
  const seen: string[] = [];
  el.addEventListener("split-flap-step", (e) => seen.push((e as CustomEvent).detail.id));
  return seen;
};

describe("split-flap-tile", () => {
  it("shows its initial value at once", () => {
    const el = tile('value="B"');
    expect(el.current).toBe("B");
    expect(el.value).toBe("B");
  });

  it('flips "6" to "7" in exactly one step', async () => {
    const el = tile('value="6"');
    const seen = steps(el);
    el.value = "7";
    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual(["7"]);
    expect(el.current).toBe("7");
  });

  it('flips "7" to "6" all the way round, showing every flap on the way', async () => {
    const el = tile('value="7"');
    const seen = steps(el);
    el.value = "6";
    await vi.advanceTimersByTimeAsync(100 * 50);
    expect(seen).toHaveLength(el.reel.length - 1);
    expect(seen.at(-1)).toBe("6");
    expect(seen[0]).toBe("8");
  });

  it("does not move when the value does not change", async () => {
    const el = tile('value="A"');
    const seen = steps(el);
    el.value = "A";
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen).toEqual([]);
  });

  it("finishes the falling flap, then recalculates from where it lands", async () => {
    const el = tile('value="A"');
    const seen = steps(el);
    el.value = "E";
    await vi.advanceTimersByTimeAsync(150); // B has landed, C is falling
    el.value = "D";
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen).toEqual(["B", "C", "D"]);
  });

  it("goes all the way round for a target it has just passed", async () => {
    const el = tile('value="A"');
    const seen = steps(el);
    el.value = "C";
    await vi.advanceTimersByTimeAsync(150); // B landed, C falling
    el.value = "B";
    await vi.advanceTimersByTimeAsync(100 * 50);
    expect(seen.slice(0, 2)).toEqual(["B", "C"]);
    expect(seen).toHaveLength(2 + el.reel.length - 1);
    expect(seen.at(-1)).toBe("B");
  });

  it("settled() resolves when the tile stops", async () => {
    const el = tile('value="A"');
    el.value = "C";
    const done = vi.fn();
    void el.settled().then(done);
    await vi.advanceTimersByTimeAsync(150);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toHaveBeenCalled();
  });

  it("falls back to the blank flap and warns once when the value is not on the reel", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = tile('value="A"');
    el.value = "é";
    await vi.advanceTimersByTimeAsync(100 * 50);
    el.value = "ü";
    await vi.advanceTimersByTimeAsync(100 * 50);
    expect(el.current).toBe(" ");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("matches lower case to upper case flaps", () => {
    const el = tile('value="a"');
    expect(el.current).toBe("A");
  });

  it("uses a preset reel", async () => {
    const el = tile('reel="digits" value="5"');
    expect(el.reel.map((f) => f.id).join("")).toBe(" 0123456789");
    el.value = "0";
    await vi.advanceTimersByTimeAsync(100 * 20);
    expect(el.current).toBe("0");
  });

  it("builds its reel from <split-flap-flap> children, in order, with SVG content", async () => {
    const el = tile(
      'value="a"',
      `<split-flap-flap value=" "></split-flap-flap>
       <split-flap-flap value="a" label="Operator A"><svg viewBox="0 0 1 1"><rect width="1" height="1"/></svg></split-flap-flap>
       <split-flap-flap value="b" color="#e2001a">B</split-flap-flap>`,
    );
    await vi.advanceTimersByTimeAsync(0); // the parser connects a tile before its children exist
    expect(el.reel.map((f) => f.id)).toEqual([" ", "a", "b"]);
    expect(el.current).toBe("a");
    const root = el.shadowRoot!;
    expect(root.querySelector(".top .face svg")).not.toBeNull();
    expect(el.getAttribute("aria-label")).toBe("Operator A");
    el.value = "b";
    await vi.advanceTimersByTimeAsync(100);
    expect(root.querySelector(".top .face")?.textContent).toBe("B");
    expect((root.querySelector(".top") as HTMLElement).style.getPropertyValue("--_color")).toBe("#e2001a");
  });

  it("rebuilds when flaps are added", async () => {
    const el = tile('value="a"', `<split-flap-flap value="a"></split-flap-flap>`);
    el.insertAdjacentHTML("beforeend", `<split-flap-flap value="b"></split-flap-flap>`);
    await vi.advanceTimersByTimeAsync(0);
    expect(el.reel.map((f) => f.id)).toEqual(["a", "b"]);
    expect(el.value).toBe("a");
  });

  it("jumps straight to the target with reduced motion, without steps", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const el = tile('value="A"');
    const seen = steps(el);
    el.value = "Z";
    await vi.advanceTimersByTimeAsync(0);
    expect(el.current).toBe("Z");
    expect(seen).toEqual([]);
    vi.unstubAllGlobals();
  });

  it("is an image labelled with its flap when standalone, and hidden from screen readers in a board", () => {
    expect(tile('value="A"').getAttribute("role")).toBe("img");
    document.body.innerHTML = `<split-flap-board><split-flap-tile value="A"></split-flap-tile></split-flap-board>`;
    expect(document.querySelector("split-flap-tile")?.getAttribute("aria-hidden")).toBe("true");
  });
});
