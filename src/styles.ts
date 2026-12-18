/** Shadow DOM styles of a tile. Everything a page may change is a `--split-flap-*` property or a `::part()`. */
export const TILE_CSS = /* css */ `
:host {
  display: inline-block;
  width: var(--split-flap-width, 2.4rem);
  height: var(--split-flap-height, 4rem);
  box-sizing: border-box;
  vertical-align: top;
}
:host([hidden]) { display: none; }

.tile {
  position: relative;
  width: 100%;
  height: 100%;
  container-type: size;
}
.stage {
  position: absolute;
  inset: 0;
  perspective: 300cqh;
}

.half {
  position: absolute;
  left: 0;
  right: 0;
  height: 50%;
  overflow: hidden;
  background-color: var(--_color, var(--split-flap-flap-color, #2a2a2a));
  color: var(--split-flap-text-color, #eeede8);
}
.top, .front { top: 0; border-radius: var(--split-flap-radius, 0.2rem) var(--split-flap-radius, 0.2rem) 0 0; }
.bottom, .back { bottom: 0; border-radius: 0 0 var(--split-flap-radius, 0.2rem) var(--split-flap-radius, 0.2rem); }

/* Each half is a slightly curved card: lighter at the outer edge, darker towards the hinge. */
.top::before, .front::before { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(255,255,255,.07), rgba(0,0,0,.10)); z-index: 1; pointer-events: none; }
.bottom::before, .back::before { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(255,255,255,.03), rgba(0,0,0,.22)); z-index: 1; pointer-events: none; }

.face {
  position: absolute;
  left: 0;
  right: 0;
  height: 200%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--split-flap-font-family, "DIN Condensed", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif);
  font-weight: var(--split-flap-font-weight, 700);
  font-size: calc(var(--split-flap-font-scale, 0.68) * 100cqh);
  line-height: 1;
  white-space: nowrap;
}
.top .face, .front .face { top: 0; }
.bottom .face, .back .face { top: -100%; }
.face svg, .face img { width: 80%; height: 80%; object-fit: contain; }

.shade { position: absolute; inset: 0; background: #000; opacity: 0; z-index: 2; pointer-events: none; }

.leaf {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 50%;
  transform-origin: 50% 100%;
  transform-style: preserve-3d;
  will-change: transform;
}
.leaf[hidden] { display: none; }
.leaf .half { top: 0; bottom: auto; height: 100%; backface-visibility: hidden; }
.leaf .back { transform: rotateX(180deg); border-radius: 0 0 var(--split-flap-radius, 0.2rem) var(--split-flap-radius, 0.2rem); }

.hinge {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: max(1px, 2.2cqh);
  transform: translateY(-50%);
  background: var(--split-flap-hinge-color, rgba(0, 0, 0, 0.9));
  z-index: 3;
}
`;

export const BOARD_CSS = /* css */ `
split-flap-board {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: var(--split-flap-gap, 0.25rem);
  padding: var(--split-flap-padding, 0.9rem);
  background: var(--split-flap-board-color, #141414);
  box-sizing: border-box;
}
split-flap-row {
  display: flex;
  flex: 0 0 100%;
  gap: var(--split-flap-gap, 0.25rem);
}
split-flap-flap { display: none; }
`;
