export {};
/**
 * One 7 × 22 board, the same text, the same frame meter.
 *   ?impl=dom|canvas   &mode=full|text   &auto=1 runs at once and exposes window.__result
 *
 * `dom` is this library. `canvas` is a single-canvas board you drop into `bench/canvas/` to compare
 * against (see the README); it is not part of this repository.
 */
const params = new URLSearchParams(location.search);
const impl = params.get("impl") === "canvas" ? "canvas" : "dom";
let mode = params.get("mode") === "text" ? "text" : "full";
const ROWS = 7;
const COLS = 22;

const $ = (id: string) => document.getElementById(id)!;
$(`impl-${impl}`).classList.add("on");
const frame = $("frame");

interface Board {
  set(lines: string[]): Promise<void>;
  tiles: number;
}

async function createBoard(): Promise<Board> {
  if (impl === "canvas") {
    const found = import.meta.glob("./canvas/index.ts");
    const load = found["./canvas/index.ts"];
    if (!load) {
      $("stats").textContent = "No bench/canvas/index.ts found. See bench/README.md for how to add a board to compare with.";
      throw new Error("no canvas implementation");
    }
    const { FlapBoard } = (await load()) as { FlapBoard: new (canvas: HTMLCanvasElement, options: object) => { set(l: string[]): number; settled(): Promise<void> } };
    const canvas = document.createElement("canvas");
    frame.append(canvas);
    const board = new FlapBoard(canvas, { rows: ROWS, cols: COLS, theme: { padding: 14, gap: 4 } });
    return {
      tiles: ROWS * COLS,
      set: (lines) => {
        board.set(lines);
        return board.settled();
      },
    };
  }
  await import("../src/index");
  const board = document.createElement("split-flap-board");
  board.setAttribute("step-ms", "120");
  board.innerHTML = Array.from({ length: ROWS }, () => `<split-flap-row>${"<split-flap-tile></split-flap-tile>".repeat(COLS)}</split-flap-row>`).join("");
  frame.append(board);
  return { tiles: ROWS * COLS, set: (lines) => board.setText(lines) };
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
let seed = 1;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const randomScene = () =>
  Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join(""));

const centre = (s: string) => " ".repeat(Math.floor((COLS - s.length) / 2)) + s;
const textScenes = [
  ["", "TODAY AT A GLANCE", "", "REVENUE $18,420", "DEPLOYS 32", "UPTIME 99.99% 🟩", ""],
  ["", "NEXT TRAIN", "", "07:35 AIRPORT", "PLATFORM 4", "ON TIME 🟩", ""],
  ["", "SPLIT FLAP", "BOARDS ARE", "JUST MARKUP", "", "🟥🟧🟨🟩🟦🟪", ""],
  ["", "STANDUP 09:30", "DESIGN CRIT 10:15", "1:1 JESS 11:00", "LUNCH 12:00", "", ""],
].map((s) => s.map(centre));
const scene = (i: number) => (mode === "full" ? randomScene() : textScenes[i % textScenes.length]);

interface Result {
  impl: string;
  mode: string;
  tiles: number;
  cycles: number;
  frames: number;
  avgFps: number;
  p50: number;
  p95: number;
  p99: number;
  worst: number;
  over20: number;
  busyMs: number;
  longTasks: number;
  longTaskMs: number;
  cycleMs: number[];
}

/** Frame deltas from a rAF loop, plus how long the main thread was blocked per frame. */
function meter() {
  const deltas: number[] = [];
  let last = performance.now();
  let running = true;
  const tick = (now: number) => {
    deltas.push(now - last);
    last = now;
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    stop: () => {
      running = false;
      return deltas.slice(1);
    },
  };
}

const q = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;

async function run(board: Board, cycles: number): Promise<Result> {
  seed = 1;
  await board.set(scene(0));
  await new Promise((r) => setTimeout(r, 500));
  const cycleMs: number[] = [];
  const m = meter();
  let longTasks = 0;
  let longTaskMs = 0;
  const observer = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      longTasks++;
      longTaskMs += e.duration;
    }
  });
  try {
    observer.observe({ entryTypes: ["longtask"] });
  } catch {
    /* not supported */
  }
  const t0 = performance.now();
  for (let i = 1; i <= cycles; i++) {
    const c0 = performance.now();
    await board.set(scene(i));
    cycleMs.push(Math.round(performance.now() - c0));
    $("live").textContent = `cycle ${i}/${cycles}`;
    await new Promise((r) => setTimeout(r, 300));
  }
  const deltas = m.stop();
  observer.disconnect();
  const total = performance.now() - t0;
  // Only frames while something was flipping count; the pauses between cycles are idle.
  const flipping = deltas.filter((d) => d < 1000);
  const sorted = [...flipping].sort((a, b) => a - b);
  return {
    impl,
    mode,
    tiles: board.tiles,
    cycles,
    frames: flipping.length,
    avgFps: Math.round((flipping.length / total) * 1000),
    p50: +q(sorted, 0.5).toFixed(1),
    p95: +q(sorted, 0.95).toFixed(1),
    p99: +q(sorted, 0.99).toFixed(1),
    worst: +Math.max(...sorted).toFixed(1),
    over20: Math.round((sorted.filter((d) => d > 20).length / sorted.length) * 100),
    busyMs: Math.round(total),
    longTasks,
    longTaskMs: Math.round(longTaskMs),
    cycleMs,
  };
}

const show = (r: Result) => {
  $("stats").textContent =
    `${r.impl} · ${r.mode} · ${r.tiles} tiles · ${r.cycles} cycles\n` +
    `frames:        ${r.frames}\n` +
    `avg fps:       ${r.avgFps}\n` +
    `frame ms:      p50 ${r.p50}   p95 ${r.p95}   p99 ${r.p99}   worst ${r.worst}\n` +
    `frames > 20ms: ${r.over20}%   (a 60 Hz display needs ≤ 16.7; many embedded browsers cap at 30 fps)\n` +
    `long tasks:    ${r.longTasks} (${r.longTaskMs} ms blocked the main thread for over 50 ms each)\n` +
    `cycle time ms: ${r.cycleMs.join(", ")}  (a full flip needs ~13 steps × 120 ms ≈ 1.6 s)`;
};

const board = await createBoard();
(document.getElementById(`mode-${mode}`) as HTMLElement).classList.add("on");
document.querySelectorAll<HTMLAnchorElement>("[data-mode]").forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set("mode", a.dataset.mode!);
    location.href = url.toString();
  }),
);
const go = async () => {
  ($("run") as HTMLButtonElement).disabled = true;
  const r = await run(board, 6);
  show(r);
  (window as unknown as { __result: Result }).__result = r;
  ($("run") as HTMLButtonElement).disabled = false;
  $("live").textContent = "done";
};
$("run").addEventListener("click", go);
if (params.get("auto")) void go();
