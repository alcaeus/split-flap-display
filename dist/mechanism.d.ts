/**
 * The mechanical state of one tile, independent of drawing. Time is passed in explicitly
 * (milliseconds, any monotonic clock), which keeps it deterministic and testable.
 *
 * A step is one flap falling. While a step is in flight, `index` still names the flap that is
 * falling; it advances when the step completes. A step that has started always completes.
 */
export declare class TileMechanism {
    readonly size: number;
    stepMs: number;
    index: number;
    target: number;
    /** Start time of the step in flight, or null when the reel is at rest. */
    stepStart: number | null;
    /** Earliest time the next step from rest may begin. */
    startAt: number;
    constructor(size: number, stepMs: number, initial?: number);
    get inFlight(): boolean;
    /** The flap the reel is committed to reaching next: the one landing now, or the current one. */
    get position(): number;
    /** Steps still to come, including the one in flight. */
    get remaining(): number;
    get moving(): boolean;
    /**
     * Point the reel at a new flap. Continues from where it is now: a step in flight finishes and
     * the forward distance is recalculated from the flap it lands on.
     * Returns the number of new steps this adds (the in-flight step is not counted).
     */
    retarget(index: number, now: number): number;
    /** Jump straight to `index` without stepping (first value, reduced motion). */
    jump(index: number): void;
    /**
     * Advance the mechanism to time `now`. Steps run back to back at `stepMs` each, using their
     * logical start times so a late frame never stretches or skips a step.
     */
    advance(now: number, land?: (index: number) => void): void;
    /** Progress of the step in flight, 0..1, or null at rest. */
    progress(now: number): number | null;
}
