import { flapFromElement } from "./flap.js";
import { TileMechanism } from "./mechanism.js";
import { BLANK, blankIndex, findFlap, presetReel, type Flap, type Reel } from "./reel.js";
import type { Look, Rect } from "./renderer.js";
import { Stage, type StageTile } from "./stage.js";

export interface StepDetail {
  /** The flap that just became visible. */
  flap: Flap;
  id: string;
}

/** Implemented by the board, so a tile can find the stage it draws on. */
export interface StageHost extends HTMLElement {
  readonly stage: Stage;
}

const DEFAULT_STEP_MS = 120;
const DEFAULT_VARIATION = 0.1;
const FLAP_TAG = "split-flap-flap";

/**
 * `<split-flap-tile value="A">`: one tile that flips forward through its reel to `value`.
 *
 * The reel is the tile's `<split-flap-flap>` children, or the presets named by `reel` (default
 * `alphanumeric`). Size and look come from `--split-flap-*` custom properties. The tile is an
 * ordinary box for layout; its board draws it onto a canvas.
 */
export class SplitFlapTile extends HTMLElement implements StageTile {
  static observedAttributes = ["value", "reel"];

  rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  look: Look | null = null;

  #reel: Reel = [];
  #flapElements: Element[] = [];
  #mech: TileMechanism | null = null;
  #stage: Stage | null = null;
  #ownStage: Stage | null = null;
  #connected = false;
  #loaded = false;
  #warned = false;
  #noise = Math.random() * 2 - 1;
  #waiters: Array<() => void> = [];
  #observer: MutationObserver | null = null;

  /** The flap id the tile is flipping to, or already showing. */
  get value(): string {
    return this.#mech ? (this.#reel[this.#mech.target]?.id ?? BLANK) : BLANK;
  }

  set value(id: string) {
    this.setAttribute("value", id);
  }

  /** The flap id showing now. While the tile is flipping, this is the one that last landed. */
  get current(): string {
    return this.#mech ? (this.#reel[this.#mech.index]?.id ?? BLANK) : BLANK;
  }

  get reel(): Reel {
    return this.#reel;
  }

  get mechanism(): TileMechanism | null {
    return this.#mech;
  }

  /** Resolves once the tile has stopped. */
  settled(): Promise<void> {
    return this.#mech?.moving ? new Promise((resolve) => this.#waiters.push(resolve)) : Promise.resolve();
  }

  connectedCallback(): void {
    this.#connected = true;
    const board = this.closest("split-flap-board") as StageHost | null;
    // Tiles of a board are described by the board.
    if (board) this.setAttribute("aria-hidden", "true");
    else this.setAttribute("role", "img");
    // A board that is not upgraded yet attaches its tiles itself when it is.
    if (board?.stage) this.attach(board.stage);
    else if (!board) this.attach((this.#ownStage = new Stage(this)));
    this.#observer = new MutationObserver(() => this.#buildReel(false));
    this.#observer.observe(this, { childList: true });
    this.#buildReel(true);
  }

  disconnectedCallback(): void {
    this.#connected = false;
    this.#observer?.disconnect();
    this.#observer = null;
    this.#stage?.remove(this);
    this.#stage = null;
    this.#ownStage?.dispose();
    this.#ownStage = null;
  }

  attributeChangedCallback(name: string): void {
    if (!this.#connected) return;
    if (name === "reel") this.#buildReel(true);
    else this.#retarget();
  }

  /** @internal Draw this tile on `stage`. */
  attach(stage: Stage): void {
    if (this.#stage === stage) return;
    this.#stage?.remove(this);
    this.#stage = stage;
    stage.add(this);
    stage.redraw(this);
  }

  /** @internal */
  landed(index: number): void {
    const flap = this.#reel[index];
    this.dispatchEvent(new CustomEvent<StepDetail>("split-flap-step", { bubbles: true, composed: true, detail: { flap, id: flap.id } }));
  }

  /** @internal */
  settle(): void {
    this.#waiters.splice(0).forEach((resolve) => resolve());
    if (this.#connected) this.dispatchEvent(new CustomEvent("split-flap-settled", { bubbles: true, composed: true }));
  }

  // ---------------------------------------------------------------------------------------------

  /**
   * (Re)build the reel from the flap children or the preset. A new reel shows its value at once:
   * the parser connects a tile before its children exist, so the first build may be replaced.
   */
  #buildReel(force: boolean): void {
    const flapElements = Array.from(this.children).filter((el) => el.localName === FLAP_TAG);
    if (!force && flapElements.length === this.#flapElements.length && flapElements.every((el, i) => el === this.#flapElements[i])) return;
    this.#flapElements = flapElements;
    this.#reel = flapElements.length > 0 ? flapElements.map(flapFromElement) : presetReel(this.getAttribute("reel")?.trim() || "alphanumeric");
    this.#warned = false;
    this.#loaded = false;
    this.#stage?.stop(this);
    this.#mech = new TileMechanism(this.#reel.length, this.#stepMs(), blankIndex(this.#reel));
    this.#retarget();
    this.#stage?.redraw(this);
  }

  #retarget(): void {
    const mech = this.#mech;
    if (!mech) return;
    const id = this.getAttribute("value");
    if (id === null) return;
    let target = findFlap(this.#reel, id);
    if (target === -1) {
      if (!this.#warned) {
        this.#warned = true;
        console.warn(`split-flap: tile has no flap ${JSON.stringify(id)} on its reel; showing blank instead`);
      }
      target = blankIndex(this.#reel);
    }
    const fresh = !this.#loaded;
    this.#loaded = true;
    this.setAttribute("aria-label", this.#reel[target].label);
    this.dispatchEvent(new CustomEvent("split-flap-change", { bubbles: true, composed: true, detail: { id } }));

    // A first value shows at once, and so does any value with reduced motion.
    if (fresh || this.#reducedMotion()) {
      mech.jump(target);
      this.#stage?.stop(this);
      this.#stage?.redraw(this);
      return;
    }
    if (!mech.inFlight) mech.stepMs = this.#stepMs();
    mech.retarget(target, performance.now());
    if (mech.moving) this.#stage?.start(this);
  }

  #stepMs(): number {
    const read = (attr: string, fallback: number) => {
      const raw = this.getAttribute(attr) ?? this.closest("split-flap-board")?.getAttribute(attr);
      const n = raw === null || raw === undefined ? NaN : Number(raw);
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    };
    return Math.max(1, read("step-ms", DEFAULT_STEP_MS) * (1 + read("step-variation", DEFAULT_VARIATION) * this.#noise));
  }

  #reducedMotion(): boolean {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
}
