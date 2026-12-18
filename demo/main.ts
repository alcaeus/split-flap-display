import "../src/index";
import type { SplitFlapBoard } from "../src/board";

const $ = <T extends Element>(sel: string) => document.querySelector(sel) as T;
const tiles = (n: number) => "<split-flap-tile></split-flap-tile>".repeat(n);

/** Build `rows` rows of `cols` text tiles. */
function fill(board: SplitFlapBoard, rows: number, cols: number): void {
  board.innerHTML = Array.from({ length: rows }, () => `<split-flap-row>${tiles(cols)}</split-flap-row>`).join("");
}

/** Centre a line on `width` tiles. Odd leftovers lean left. */
const centre = (line: string, width: number) => {
  const chars = [...line];
  const left = Math.max(0, Math.floor((width - chars.length) / 2));
  return " ".repeat(left) + line;
};

// --- Hero ------------------------------------------------------------------------------------

const hero = $<SplitFlapBoard>("#hero");
const mobile = matchMedia("(max-width: 760px)");
const scenes = [
  ["", "SPLIT FLAP", "BOARDS ARE", "JUST MARKUP", ""],
  ["TODAY", "", "REVENUE $18,420", "DEPLOYS 32", "UPTIME 99.99% 🟩"],
  ["", "STYLE IT", "WITH CSS", "", "🟥🟧🟨🟩🟦🟪"],
  ["NEXT TRAIN", "", "07:35 AIRPORT", "PLATFORM 4", "ON TIME 🟩"],
  ["", "ANY SVG ON", "ANY FLAP", "", "NO SOUND, NO", "DEPENDENCIES"],
];
let sceneIndex = 0;
let heroCols = 0;

function layoutHero(): void {
  const cols = mobile.matches ? 12 : 18;
  if (cols === heroCols) return;
  heroCols = cols;
  hero.style.setProperty("--cols", String(cols));
  fill(hero, 6, cols);
  void showScene();
}

function showScene(): Promise<void> {
  const scene = scenes[sceneIndex % scenes.length];
  // Lines too long for the board are cut off; the scenes are written to fit 12 tiles or more.
  const lines = scene.map((l) => centre(l, heroCols));
  while (lines.length < 6) lines.push("");
  // A one-row top margin gives the board the look of a header-less board.
  return hero.setText(lines);
}

mobile.addEventListener("change", layoutHero);
layoutHero();
setInterval(() => {
  if (document.hidden) return;
  sceneIndex++;
  void showScene();
}, 7000);
hero.addEventListener("click", () => {
  sceneIndex++;
  void showScene();
});

// --- Tiles in, text out ----------------------------------------------------------------------

const hello = $<SplitFlapBoard>("#hello");
const helloChips = document.getElementById("hello-chips")!;
setTimeout(() => void hello.setText("HELLO"), 600);
helloChips.addEventListener("click", (event) => {
  const chip = (event.target as HTMLElement).closest<HTMLButtonElement>(".chip");
  if (!chip) return;
  helloChips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === chip));
  void hello.setText(chip.dataset.text!);
});

// --- Departures ------------------------------------------------------------------------------

// Made-up operators; any markup works inside a flap.
const logos = `
  <split-flap-flap value=" "></split-flap-flap>
  <split-flap-flap value="north" label="Northern Line"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#e2523f"/><rect x="8" y="17" width="24" height="6" fill="#fff"/></svg></split-flap-flap>
  <split-flap-flap value="coast" label="Coast Express"><svg viewBox="0 0 40 40"><path d="M4 30 Q20 4 36 30Z" fill="#4b84e4"/><rect x="4" y="30" width="32" height="4" fill="#fff"/></svg></split-flap-flap>
  <split-flap-flap value="alpine" label="Alpine Rail"><svg viewBox="0 0 40 40"><path d="M2 32 L15 8 L22 20 L27 13 L38 32Z" fill="#5bbd7c"/></svg></split-flap-flap>
  <split-flap-flap value="metro" label="City Metro"><svg viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="30" rx="6" fill="#f2cf4a"/><text x="20" y="28" text-anchor="middle" font-size="22" font-weight="700" fill="#222" font-family="sans-serif">M</text></svg></split-flap-flap>`;

const departures = $<SplitFlapBoard>("#departures");
departures.innerHTML = Array.from({ length: 5 }, (_, i) => `
  <split-flap-row>
    <split-flap-tile name="logo${i}">${logos}</split-flap-tile>
    <split-flap-tile name="h${i}" reel="00..23" value="00"></split-flap-tile>
    <split-flap-tile name="m${i}" reel="00..59" value="00"></split-flap-tile>
    <span class="gap"></span>
    ${tiles(10)}
    <span class="gap"></span>
    <split-flap-tile name="status${i}" reel="colors"></split-flap-tile>
  </split-flap-row>`).join("");

type Departure = [logo: string, hour: number, minute: number, destination: string, status: string];
const timetables: Departure[][] = [
  [
    ["north", 7, 5, "HARBOUR", "green"],
    ["coast", 7, 12, "SEAVIEW", "orange"],
    ["alpine", 7, 20, "ZERMATT", "green"],
    ["metro", 7, 24, "CENTRAL", "red"],
    ["north", 7, 31, "WESTGATE", "green"],
  ],
  [
    ["metro", 7, 35, "AIRPORT", "green"],
    ["alpine", 7, 42, "INNSBRUCK", "green"],
    ["coast", 7, 50, "LIGHTHOUSE", "orange"],
    ["north", 7, 54, "OLD TOWN", "green"],
    ["metro", 8, 1, "STADIUM", "red"],
  ],
];
const pad2 = (n: number) => String(n).padStart(2, "0");
let page = 0;
function showDepartures(): void {
  const list = timetables[page++ % timetables.length];
  const named: Record<string, string> = {};
  list.forEach(([logo, hour, minute, , status], i) => {
    Object.assign(named, { [`logo${i}`]: logo, [`h${i}`]: pad2(hour), [`m${i}`]: pad2(minute), [`status${i}`]: status });
  });
  void departures.set(named);
  // Named tiles are set by name; the unnamed destination tiles take one line per row.
  void departures.setText(list.map(([, , , destination]) => destination));
}
setTimeout(showDepartures, 900);
setInterval(() => !document.hidden && showDepartures(), 10000);

// --- Clock -----------------------------------------------------------------------------------

const clock = $<SplitFlapBoard>("#clock");
const tick = () => {
  const now = new Date();
  void clock.set({ h: pad2(now.getHours()), m: pad2(now.getMinutes()), s: pad2(now.getSeconds()) });
};
tick();
setInterval(() => !document.hidden && tick(), 1000);

// --- Make it yours ---------------------------------------------------------------------------

const themed = $<SplitFlapBoard>("#themed");
const THEMED_COLS = 14;
const THEMED_ROWS = 3;
fill(themed, THEMED_ROWS, THEMED_COLS);
const say = $<HTMLInputElement>("#say");

/** Wrap words onto lines of at most `width`; words longer than a line are cut. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const raw of text.toUpperCase().split(/\s+/).filter(Boolean)) {
    const word = [...raw].slice(0, width).join("");
    if (line && [...line].length + 1 + [...word].length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
const sayIt = () => {
  const lines = wrap(say.value, THEMED_COLS).slice(0, THEMED_ROWS);
  const top = Math.floor((THEMED_ROWS - lines.length) / 2);
  const padded = [...Array(top).fill(""), ...lines].map((l) => centre(l, THEMED_COLS));
  void themed.setText(padded);
};
let typing: ReturnType<typeof setTimeout>;
say.addEventListener("input", () => {
  clearTimeout(typing);
  typing = setTimeout(sayIt, 250);
});
setTimeout(sayIt, 700);

const themes = document.getElementById("themes")!;
themes.addEventListener("click", (event) => {
  const chip = (event.target as HTMLElement).closest<HTMLButtonElement>(".chip");
  if (!chip) return;
  themes.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === chip));
  themed.className = `themed ${chip.dataset.theme}`;
});

// --- Reels -----------------------------------------------------------------------------------

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Run `show(i)` forever, waiting for the board to settle and a pause between scenes. */
function loop(board: SplitFlapBoard, pause: number, start: number, show: (i: number) => Promise<void> | void): void {
  let i = 0;
  void (async () => {
    await sleep(start);
    for (;;) {
      if (!document.hidden) await show(i++);
      await board.settled();
      await sleep(pause);
    }
  })();
}

const cardWords = ["HELLO", "BOARD", "FLIP!", "$9.99", "12:45", "A/B-C"];
const alnum = $<SplitFlapBoard>("#card-alnum");
loop(alnum, 1800, 500, (i) => alnum.setText(cardWords[i % cardWords.length]));

const digits = $<SplitFlapBoard>("#card-digits");
const numbers = ["2026", "0042", "1999", "0007", "3141"];
loop(digits, 1800, 900, (i) => digits.setText(numbers[i % numbers.length]));

const colours = $<SplitFlapBoard>("#card-colors");
const bars = ["🟩🟩🟩🟩🟩", "🟩🟩🟧🟧🟥", "🟦🟦🟪🟪⬜", "🟥🟥🟥⬛⬛", "🟨🟧🟥🟪🟦"];
loop(colours, 1800, 1300, (i) => colours.setText(bars[i % bars.length]));

const range = $<SplitFlapBoard>("#card-range");
const pairs = [["07", "45"], ["12", "00"], ["23", "59"], ["00", "30"]];
loop(range, 1800, 1700, (i) => range.set({ a: pairs[i % pairs.length][0], b: pairs[i % pairs.length][1] }));

const combined = $<SplitFlapBoard>("#card-combined");
const mixed = ["OK🟩🟩🟩", "WAIT🟧", "STOP🟥", "GO 🟦🟦", "A1🟪🟪🟪"];
loop(combined, 1800, 2100, (i) => combined.setText(mixed[i % mixed.length]));

const custom = $<SplitFlapBoard>("#card-custom");
custom.querySelector("split-flap-tile")!.innerHTML = logos;
const operators = ["north", "coast", "alpine", "metro", " "];
loop(custom, 1500, 2500, (i) => custom.set({ logo: operators[i % operators.length] }));

// --- Speed -----------------------------------------------------------------------------------

const speedBoard = $<SplitFlapBoard>("#speedboard");
const speed = $<HTMLInputElement>("#speed");
const speedOut = $<HTMLOutputElement>("#speed-out");
const speedNote = $<HTMLElement>("#speed-note");
const SPEED_COLS = 14;
const SPEED_ROWS = 3;
speedBoard.innerHTML = Array.from(
  { length: SPEED_ROWS },
  () => `<split-flap-row>${'<split-flap-tile reel="alphanumeric colors"></split-flap-tile>'.repeat(SPEED_COLS)}</split-flap-row>`,
).join("");

const speedScenes = [
  ["", "HELLO WORLD", ""],
  ["TRAIN 42", "PLATFORM 7", "ON TIME 🟩"],
  ["", "ZXY 987 QWE", ""],
  ["GATE B12", "BOARDING", "🟧🟧🟧🟧🟧"],
];
let speedScene = 0;
const showSpeedScene = () => speedBoard.setText(speedScenes[speedScene++ % speedScenes.length].map((l) => centre(l, SPEED_COLS)));

const describeSpeed = () => {
  const ms = Number(speed.value);
  const flaps = speedBoard.tiles[0]?.reel.length ?? 0;
  speedOut.textContent = `${ms} ms`;
  const lap = ((flaps - 1) * ms) / 1000;
  speedNote.textContent = `${flaps} flaps on this reel: the longest trip, one flap short of a full lap, takes ${lap.toFixed(1)} s. ${
    ms === 120 ? "120 ms is the default." : ms < 120 ? "Faster than the default." : "Slower than the default."
  }`;
};
speed.addEventListener("input", () => {
  // Tiles read the speed from the board each time they start a flip, so it applies to the next one.
  speedBoard.setAttribute("step-ms", speed.value);
  describeSpeed();
});
$("#speed-flip").addEventListener("click", () => void showSpeedScene());
describeSpeed();
loop(speedBoard, 1500, 800, () => showSpeedScene());
