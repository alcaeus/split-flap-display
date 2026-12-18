import "../src/index";
import type { SplitFlapBoard } from "../src/board";

const $ = <T extends Element>(sel: string) => document.querySelector(sel) as T;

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
    ${"<split-flap-tile></split-flap-tile>".repeat(10)}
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

const show = (list: Departure[]) => {
  const p = (n: number) => String(n).padStart(2, "0");
  const named: Record<string, string> = {};
  list.forEach(([logo, hour, minute, , status], i) => {
    Object.assign(named, { [`logo${i}`]: logo, [`h${i}`]: p(hour), [`m${i}`]: p(minute), [`status${i}`]: status });
  });
  // Named tiles are set by name; the unnamed destination tiles take one line of text per row.
  void departures.set(named);
  void departures.setText(list.map(([, , , destination]) => destination));
};
let page = 0;
show(timetables[0]);
setInterval(() => show(timetables[++page % timetables.length]), 9000);

// --- Clock -----------------------------------------------------------------------------------

const clock = $<SplitFlapBoard>("#clock");
const tick = () => {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  void clock.set({ h: p(now.getHours()), m: p(now.getMinutes()), s: p(now.getSeconds()) });
};
tick();
setInterval(tick, 1000);

// --- Text ------------------------------------------------------------------------------------

const paper = $<SplitFlapBoard>("#paper");
const messages = [["SPLIT FLAP", "BOARDS"], ["STYLE IT", "WITH CSS"], ["ANY SVG", "ON A FLAP"]];
let m = 0;
const next = () => void paper.setText(messages[m++ % messages.length].map((l) => l.padStart(Math.floor((8 + l.length) / 2)).padEnd(8)));
next();
setInterval(next, 5000);
