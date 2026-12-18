import { describe, expect, it } from "vitest";
import { TileMechanism } from "../src/mechanism";

const N = 40;
/** Run the mechanism to `until`, recording the index of every landing. */
const run = (m: TileMechanism, until: number, from = 0) => {
  const seen: number[] = [];
  for (let t = from; t <= until; t += 7) m.advance(t, (i) => seen.push(i));
  return seen;
};

describe("TileMechanism", () => {
  it("flips to the next flap in exactly one step", () => {
    const m = new TileMechanism(N, 100, 6);
    expect(m.retarget(7, 0)).toBe(1);
    expect(run(m, 150)).toEqual([7]);
    expect(m.moving).toBe(false);
  });

  it("flips to the previous flap all the way round, showing every flap (n − 1 steps)", () => {
    const m = new TileMechanism(N, 100, 7);
    expect(m.retarget(6, 0)).toBe(N - 1);
    const seen = run(m, 100 * N);
    expect(seen).toHaveLength(N - 1);
    expect(seen[0]).toBe(8);
    expect(seen.at(-1)).toBe(6);
  });

  it("does not move when the flap does not change", () => {
    const m = new TileMechanism(N, 100, 3);
    expect(m.retarget(3, 0)).toBe(0);
    expect(m.moving).toBe(false);
    expect(run(m, 1000)).toEqual([]);
  });

  it("takes one step per stepMs, no faster and no slower", () => {
    const m = new TileMechanism(N, 100, 0);
    m.retarget(3, 0);
    const times: number[] = [];
    for (let t = 0; t <= 400; t++) m.advance(t, () => times.push(t));
    expect(times).toEqual([100, 200, 300]);
  });

  it("catches up on a late frame without skipping flaps", () => {
    const m = new TileMechanism(N, 100, 0);
    m.retarget(3, 0);
    const seen: number[] = [];
    m.advance(1000, (i) => seen.push(i));
    expect(seen).toEqual([1, 2, 3]);
  });

  it("finishes the falling flap and recalculates from where it lands", () => {
    const m = new TileMechanism(N, 100, 0);
    m.retarget(4, 0);
    const seen: number[] = [];
    for (let t = 0; t <= 150; t += 10) m.advance(t, (i) => seen.push(i)); // 1 landed, 2 falling
    expect(m.retarget(3, 150)).toBe(1);
    for (let t = 160; t <= 1000; t += 10) m.advance(t, (i) => seen.push(i));
    expect(seen).toEqual([1, 2, 3]);
  });

  it("does not reverse: a target just passed goes all the way round", () => {
    const m = new TileMechanism(N, 100, 0);
    m.retarget(2, 0);
    const seen: number[] = [];
    for (let t = 0; t <= 150; t += 10) m.advance(t, (i) => seen.push(i)); // 1 landed, 2 falling
    expect(m.retarget(1, 150)).toBe(N - 1); // the falling flap (2) lands first, then all the way round
    for (let t = 160; t <= 100 * N + 200; t += 10) m.advance(t, (i) => seen.push(i));
    expect(seen.slice(0, 2)).toEqual([1, 2]);
    expect(seen.at(-1)).toBe(1);
    expect(seen).toHaveLength(2 + (N - 1));
  });

  it("jumps without stepping", () => {
    const m = new TileMechanism(N, 100, 0);
    m.retarget(5, 0);
    m.jump(9);
    expect(m.moving).toBe(false);
    expect(m.index).toBe(9);
  });

  it("reports progress of the step in flight", () => {
    const m = new TileMechanism(N, 100, 0);
    expect(m.progress(0)).toBeNull();
    m.retarget(1, 0);
    m.advance(0);
    expect(m.progress(50)).toBe(0.5);
  });

  it("needs a flap", () => {
    expect(() => new TileMechanism(0, 100)).toThrow(/at least one flap/);
  });
});
