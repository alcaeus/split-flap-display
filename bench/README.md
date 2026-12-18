# Bench

One 7 × 22 board with a frame meter, to compare how smoothly a board flips.

```sh
npm run bench
```

Open the printed URL, then **Run 6 cycles**.

- `?impl=dom` (default) is this library.
- `?impl=canvas` runs a board you provide, so you can compare against it. Copy a single-canvas
  `FlapBoard` into `bench/canvas/` (an `index.ts` exporting `FlapBoard(canvas, { rows, cols, theme })`
  with `set(lines)` and `settled()`). The folder is git-ignored.
- `&mode=full` flips every tile to a random character, the worst case. `&mode=text` shows four
  realistic screens.
- `&auto=1` runs at once and leaves the numbers in `window.__result`.

The meter counts requestAnimationFrame gaps while tiles flip: a 60 Hz display needs 16.7 ms, and some
embedded browsers cap at 33 ms (30 fps). Compare the two implementations in the same browser.
