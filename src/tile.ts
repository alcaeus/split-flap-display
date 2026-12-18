import { flapFromElement } from "./flap.js";
import { BLANK, blankIndex, findFlap, forwardSteps, presetReel, type Flap, type Reel } from "./reel.js";
import { TILE_CSS } from "./styles.js";

export interface StepDetail {
  /** The flap that just became visible. */
  flap: Flap;
  id: string;
}

const DEFAULT_STEP_MS = 120;
const DEFAULT_VARIATION = 0.1;
const FLAP_TAG = "split-flap-flap";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Keyframes of the falling leaf: gravity, then a small rebound after landing. */
const LEAF_KEYFRAMES: Keyframe[] = [
  { transform: "rotateX(0deg)", offset: 0, easing: "cubic-bezier(0.5, 0, 0.9, 0.7)" },
  { transform: "rotateX(-180deg)", offset: 0.7, easing: "ease-out" },
  { transform: "rotateX(-171deg)", offset: 0.84, easing: "ease-in" },
  { transform: "rotateX(-180deg)", offset: 1 },
];
const SHADE_TOP: Keyframe[] = [{ opacity: 0.55 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }];
const SHADE_BOTTOM: Keyframe[] = [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 0.45, offset: 0.7 }, { opacity: 0.45 }];

/**
 * `<split-flap-tile value="A">`: one tile that flips forward through its reel to `value`.
 *
 * The reel is the tile's `<split-flap-flap>` children, or the presets named by `reel` (default
 * `alphanumeric`). Size and look come from `--split-flap-*` custom properties.
 */
export class SplitFlapTile extends HTMLElement {
  static observedAttributes = ["value", "reel"];

  #reel: Reel = [];
  #index = 0;
  #target = 0;
  #running = false;
  #loaded = false;
  #connected = false;
  #warned = false;
  #noise = Math.random() * 2 - 1;
  #waiters: Array<() => void> = [];
  #observer: MutationObserver | null = null;
  #leaf!: HTMLElement;
  #faces!: { top: HTMLElement; bottom: HTMLElement; front: HTMLElement; back: HTMLElement };
  #shades!: { top: HTMLElement; bottom: HTMLElement };

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = /* html */ `
      <style>${TILE_CSS}</style>
      <div class="tile" part="tile">
        <div class="stage">
          <div class="half top" part="half top"><div class="face" part="face"></div><div class="shade"></div></div>
          <div class="half bottom" part="half bottom"><div class="face" part="face"></div><div class="shade"></div></div>
          <div class="leaf" part="leaf" hidden>
            <div class="half front" part="half front"><div class="face" part="face"></div></div>
            <div class="half back" part="half back"><div class="face" part="face"></div></div>
          </div>
        </div>
        <div class="hinge" part="hinge"></div>
      </div>`;
    const q = (sel: string) => root.querySelector(sel) as HTMLElement;
    this.#leaf = q(".leaf");
    this.#faces = { top: q(".top .face"), bottom: q(".bottom .face"), front: q(".front .face"), back: q(".back .face") };
    this.#shades = { top: q(".top .shade"), bottom: q(".bottom .shade") };
  }

  /** The flap id the tile is flipping to, or already showing. */
  get value(): string {
    return this.#reel[this.#target]?.id ?? BLANK;
  }

  set value(id: string) {
    this.setAttribute("value", id);
  }

  /** The flap id showing now. While the tile is flipping, this is the one that last landed. */
  get current(): string {
    return this.#reel[this.#index]?.id ?? BLANK;
  }

  get reel(): Reel {
    return this.#reel;
  }

  /** Resolves once the tile has stopped. */
  settled(): Promise<void> {
    return this.#running ? new Promise((resolve) => this.#waiters.push(resolve)) : Promise.resolve();
  }

  connectedCallback(): void {
    this.#connected = true;
    this.#observer = new MutationObserver(() => this.#buildReel());
    this.#observer.observe(this, { childList: true });
    this.#buildReel();
    // Tiles of a board are described by the board.
    if (this.closest("split-flap-board")) this.setAttribute("aria-hidden", "true");
    else this.setAttribute("role", "img");
  }

  disconnectedCallback(): void {
    this.#connected = false;
    this.#observer?.disconnect();
    this.#observer = null;
  }

  attributeChangedCallback(name: string): void {
    if (!this.#connected) return;
    if (name === "reel") this.#buildReel();
    else this.#retarget();
  }

  // ---------------------------------------------------------------------------------------------

  /**
   * (Re)build the reel from the flap children or the preset. A new reel shows its value at once:
   * the parser connects a tile before its children exist, so the first build may be replaced.
   */
  #buildReel(): void {
    const flaps = Array.from(this.children).filter((el) => el.localName === FLAP_TAG);
    this.#reel = flaps.length > 0 ? flaps.map(flapFromElement) : presetReel(this.getAttribute("reel") ?? "alphanumeric");
    this.#warned = false;
    this.#loaded = false;
    this.#index = this.#target = blankIndex(this.#reel);
    this.#showStatic(this.#index);
    this.#retarget();
  }

  #retarget(): void {
    if (this.#reel.length === 0) return;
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
    this.#target = target;
    this.setAttribute("aria-label", this.#reel[target].label);
    this.dispatchEvent(new CustomEvent("split-flap-change", { bubbles: true, composed: true, detail: { id } }));
    if (fresh || this.#reducedMotion()) {
      if (fresh || !this.#running) {
        this.#index = target;
        this.#showStatic(target);
      }
      return;
    }
    void this.#run();
  }

  async #run(): Promise<void> {
    if (this.#running) return;
    this.#running = true;
    try {
      // A target that moves mid-flip is picked up here: the falling flap finishes, then the
      // distance is recalculated from where it lands.
      while (this.#connected && forwardSteps(this.#index, this.#target, this.#reel.length) > 0) {
        await this.#step();
      }
    } finally {
      this.#running = false;
      this.#leaf.hidden = true;
      this.#waiters.splice(0).forEach((resolve) => resolve());
      if (this.#connected) this.dispatchEvent(new CustomEvent("split-flap-settled", { bubbles: true, composed: true }));
    }
  }

  async #step(): Promise<void> {
    const from = this.#index;
    const to = (from + 1) % this.#reel.length;
    const ms = this.#stepMs();
    const reel = this.#reel;

    this.#paint(this.#faces.front, from);
    this.#paint(this.#faces.back, to);
    this.#paint(this.#faces.top, to);
    this.#paint(this.#faces.bottom, from);
    this.#leaf.hidden = false;

    const animations =
      typeof this.#leaf.animate === "function"
        ? [
            this.#leaf.animate(LEAF_KEYFRAMES, { duration: ms }),
            this.#shades.top.animate(SHADE_TOP, { duration: ms }),
            this.#shades.bottom.animate(SHADE_BOTTOM, { duration: ms }),
          ]
        : [];
    if (animations.length > 0) await Promise.all(animations.map((a) => a.finished.catch(() => undefined)));
    else await sleep(ms);
    if (reel !== this.#reel) return; // the reel was rebuilt mid-flip; the new one starts from rest

    this.#index = to;
    this.#showStatic(to);
    this.#leaf.hidden = true;
    const flap = this.#reel[to];
    this.dispatchEvent(new CustomEvent<StepDetail>("split-flap-step", { bubbles: true, composed: true, detail: { flap, id: flap.id } }));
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

  #showStatic(index: number): void {
    this.#paint(this.#faces.top, index);
    this.#paint(this.#faces.bottom, index);
  }

  #paint(face: HTMLElement, index: number): void {
    const flap = this.#reel[index];
    face.replaceChildren(...(flap?.content ?? []).map((node) => node.cloneNode(true)));
    const half = face.parentElement as HTMLElement;
    if (flap?.color) half.style.setProperty("--_color", flap.color);
    else half.style.removeProperty("--_color");
  }
}
