import { forwardSteps } from "./reel.js";

/**
 * The mechanical state of one tile, independent of drawing. Time is passed in explicitly
 * (milliseconds, any monotonic clock), which keeps it deterministic and testable.
 *
 * A step is one flap falling. While a step is in flight, `index` still names the flap that is
 * falling; it advances when the step completes. A step that has started always completes.
 */
export class TileMechanism {
  index: number;
  target: number;
  /** Start time of the step in flight, or null when the reel is at rest. */
  stepStart: number | null = null;
  /** Earliest time the next step from rest may begin. */
  startAt = 0;

  constructor(
    readonly size: number,
    public stepMs: number,
    initial = 0,
  ) {
    if (size === 0) throw new Error("A reel needs at least one flap");
    this.index = this.target = initial;
  }

  get inFlight(): boolean {
    return this.stepStart !== null;
  }

  /** The flap the reel is committed to reaching next: the one landing now, or the current one. */
  get position(): number {
    return this.inFlight ? (this.index + 1) % this.size : this.index;
  }

  /** Steps still to come, including the one in flight. */
  get remaining(): number {
    return (this.inFlight ? 1 : 0) + forwardSteps(this.position, this.target, this.size);
  }

  get moving(): boolean {
    return this.remaining > 0;
  }

  /**
   * Point the reel at a new flap. Continues from where it is now: a step in flight finishes and
   * the forward distance is recalculated from the flap it lands on.
   * Returns the number of new steps this adds (the in-flight step is not counted).
   */
  retarget(index: number, now: number): number {
    this.target = index;
    if (!this.inFlight) this.startAt = now;
    return forwardSteps(this.position, this.target, this.size);
  }

  /** Jump straight to `index` without stepping (first value, reduced motion). */
  jump(index: number): void {
    this.index = this.target = index;
    this.stepStart = null;
  }

  /**
   * Advance the mechanism to time `now`. Steps run back to back at `stepMs` each, using their
   * logical start times so a late frame never stretches or skips a step.
   */
  advance(now: number, land?: (index: number) => void): void {
    for (;;) {
      if (this.stepStart !== null) {
        const end = this.stepStart + this.stepMs;
        if (now < end) return;
        this.index = (this.index + 1) % this.size;
        this.stepStart = null;
        land?.(this.index);
        if (this.index === this.target) return;
        this.stepStart = end;
      } else {
        if (this.index === this.target || now < this.startAt) return;
        this.stepStart = this.startAt;
      }
    }
  }

  /** Progress of the step in flight, 0..1, or null at rest. */
  progress(now: number): number | null {
    if (this.stepStart === null) return null;
    return Math.min(1, Math.max(0, (now - this.stepStart) / this.stepMs));
  }
}
