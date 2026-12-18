import { describe, expect, it } from "vitest";
import { blankIndex, findFlap, forwardSteps, presetReel, tokenize } from "../src/reel";

describe("forwardSteps", () => {
  it("counts forward distance", () => {
    expect(forwardSteps(6, 7, 40)).toBe(1);
  });
  it("wraps around the end of the reel", () => {
    expect(forwardSteps(7, 6, 40)).toBe(39);
  });
  it("is zero for the same flap", () => {
    expect(forwardSteps(3, 3, 40)).toBe(0);
  });
});

describe("presets", () => {
  it("builds the alphanumeric reel with a leading blank", () => {
    const reel = presetReel("alphanumeric");
    expect(reel.map((f) => f.id).join("")).toBe(" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-/+!?%$&'");
    expect(blankIndex(reel)).toBe(0);
  });
  it("combines presets without duplicating the blank", () => {
    const reel = presetReel("digits colors");
    expect(reel.filter((f) => f.id === " ")).toHaveLength(1);
    expect(reel.at(-1)).toMatchObject({ id: "black", face: { color: "#121212" } });
  });
  it("builds zero-padded number ranges for wide tiles", () => {
    const reel = presetReel("00..23");
    expect(reel).toHaveLength(24);
    expect(reel[0].id).toBe("00");
    expect(reel[7].id).toBe("07");
    expect(blankIndex(reel)).toBe(0);
    expect(() => presetReel("5..1")).toThrow(/ends before/);
  });
  it("rejects unknown presets", () => {
    expect(() => presetReel("nope")).toThrow(/unknown reel preset/);
  });
});

describe("findFlap", () => {
  const reel = presetReel("alphanumeric colors");
  it("matches exactly, then falls back to upper case", () => {
    expect(reel[findFlap(reel, "A")].id).toBe("A");
    expect(reel[findFlap(reel, "a")].id).toBe("A");
    expect(reel[findFlap(reel, "green")].id).toBe("green");
    expect(findFlap(reel, "é")).toBe(-1);
  });
});

describe("tokenize", () => {
  it("iterates by code point and maps emoji squares to colour ids", () => {
    expect(tokenize("A🟩B")).toEqual(["A", "green", "B"]);
  });
  it("keeps astral characters whole and drops variation selectors", () => {
    expect(tokenize("😀\uFE0F")).toEqual(["😀"]);
  });
});
