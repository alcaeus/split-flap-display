/**
 * Page-level styles. Tiles are laid out by CSS like any other element; the board draws them on a
 * canvas laid over the board. The custom properties are mapped onto ordinary properties so the
 * browser resolves them (colours, rem, calc()): border colour is the flap, outline colour the hinge.
 */
export const CSS = /* css */ `
split-flap-board {
  position: relative;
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
split-flap-tile {
  position: relative;
  display: inline-block;
  flex: none;
  box-sizing: border-box;
  width: var(--split-flap-width, 2.4rem);
  height: var(--split-flap-height, 4rem);
  vertical-align: top;
  border: 0 solid var(--split-flap-flap-color, #2a2a2a);
  border-radius: var(--split-flap-radius, 0.2rem);
  outline: 0 solid var(--split-flap-hinge-color, rgba(0, 0, 0, 0.9));
  color: var(--split-flap-text-color, #eeede8);
  font-family: var(--split-flap-font-family, "DIN Condensed", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif);
  font-weight: var(--split-flap-font-weight, 700);
  /* Flap content is read by the board, never laid out. */
  font-size: 0;
}
split-flap-flap { display: none; }
.split-flap-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
`;
