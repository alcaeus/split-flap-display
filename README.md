# split-flap-display

Split-flap (Solari) boards as web components. There is no fixed grid: a board is markup, you lay
the tiles out with CSS, and a flap can show text, a colour, or an SVG or image such as a logo. No
dependencies, no framework, no sound.

The tiles are ordinary elements, so CSS places them. The board paints them all onto **one canvas**
laid over it, which keeps a screen full of flipping tiles smooth.

```html
<split-flap-board id="board" step-ms="100">
  <split-flap-row>
    <split-flap-tile></split-flap-tile><split-flap-tile></split-flap-tile>
    <split-flap-tile></split-flap-tile><split-flap-tile></split-flap-tile>
  </split-flap-row>
</split-flap-board>

<script type="module">
  import "split-flap-display";
  document.getElementById("board").setText("DONE");
</script>
```

Not published to npm; install it from GitHub. The built `dist/` is committed, so no build step runs
on install:

```sh
npm install git+https://github.com/alcaeus/split-flap-display.git
```

Append a tag to pin a release, e.g. `git+https://github.com/alcaeus/split-flap-display.git#v0.1.0`.
Use the `git+https://` URL rather than the `github:` shorthand: npm writes the shorthand into
lockfiles as `git+ssh://`, which fails on CI machines without an SSH key.

To work on the package itself, clone it and run the demo, with a departure board, a clock and a
custom look:

```sh
npm run dev
```

## Elements

| Element | Role |
|---|---|
| `<split-flap-tile>` | One tile. Flips forward through its reel to `value`. |
| `<split-flap-flap>` | One flap on a tile's reel. Its children are what the flap shows. |
| `<split-flap-board>` | A container of tiles with helpers to set many at once. |
| `<split-flap-row>` | A line of tiles. Optional; a board without rows is one line. |

Importing the package registers all four. The board and the row are flex containers you can
restyle, and tiles may sit anywhere inside a board (in wrappers, in a grid, next to plain text). A
tile outside a board draws itself.

### Tile

```html
<split-flap-tile value="A"></split-flap-tile>                 <!-- A–Z, 0–9 and symbols -->
<split-flap-tile reel="digits" value="7"></split-flap-tile>
<split-flap-tile reel="00..23" value="07"></split-flap-tile>  <!-- one wide tile for two digits -->
<split-flap-tile reel="colors" value="green"></split-flap-tile>
```

- `value`: the flap to show. A tile shows its first `value` at once and flips on every change.
  Lower case falls back to upper case. A value that is not on the reel flips to the blank flap and
  warns once. Set it as an attribute or as `tile.value`.
- `reel`: presets and number ranges, separated by spaces. `alphanumeric` (default:
  blank, `A–Z`, `0–9` and `. , : - / + ! ? % $ & '`), `digits`, `colors` (blank and eight colour flaps), or a range such
  as `00..59`, padded to the width of the first number. Ranges have no blank flap.
- `step-ms` (default 90) and `step-variation` (default 0.1, each tile is a fixed random amount
  faster or slower). A tile uses its own attributes, then those of its board.
- `name`: lets `board.set()` find the tile and keeps it out of `setText()`.

`tile.current` is the flap showing now, `tile.settled()` resolves when the tile stops. It
dispatches `split-flap-change` when its value changes, `split-flap-step` each time a flap lands
(`detail.id`, `detail.flap`) and `split-flap-settled` when it stops. They bubble.

#### The flip rule

Going from flap `c` to flap `t` on a reel of `n` flaps takes exactly `(t − c + n) % n` steps: always
forward, wrapping round the end; zero steps means no movement; every flap in between is shown for
one step. If a new value arrives mid-flip, the flap that is falling finishes and the distance is
recalculated from where it lands, so a flap the tile just passed means going all the way round.

#### Custom flaps

Write the flaps yourself, in the order they should flip:

```html
<split-flap-tile name="operator" value="coast">
  <split-flap-flap value=" "></split-flap-flap>
  <split-flap-flap value="coast" label="Coast Express">
    <svg viewBox="0 0 40 40"><path d="M4 30 Q20 4 36 30Z" fill="#4b84e4"/></svg>
  </split-flap-flap>
  <split-flap-flap value="alert" color="#e2523f">!</split-flap-flap>
</split-flap-tile>
```

- `value` is the id (default: the flap's text; an empty flap is the blank). `label` is its name for
  screen readers. `color` sets a solid background.
- What a flap shows is read from it, because the board draws it on a canvas: an `<svg>` or `<img>`
  child is drawn as an image, contained in the tile; otherwise its text is drawn, condensed to fit.
  Other HTML is not rendered. An SVG is drawn on its own, so it cannot use `currentColor` or page CSS:
  give it explicit colours.
- Adding or removing flaps rebuilds the reel, and the tile then shows its `value` at once.

### Board

```ts
await board.setText(["HARBOUR", "SEAVIEW"]); // or "HARBOUR\nSEAVIEW"
await board.set({ operator: "coast" });       // tiles by name
await board.settled();
board.tiles;                                  // every tile, in document order
```

- `setText()` gives each `<split-flap-row>` one line (the board itself is the row if it has none),
  spread over the tiles without a `name` by code point, padded with blanks and cut off when too
  long. 🟥🟧🟨🟩🟦🟪⬜⬛ select the matching colour flaps. Lines beyond the last row are dropped.
- `set()` sets tiles by `name` and throws on a name it cannot find.
- The board gives screen readers one label, the text of each row joined with ` / `, and hides its
  tiles. A tile outside a board is an image with its flap's label.

## Styling

Size and look are custom properties, set on a tile, a board, or anything above them:

| Property | Default |
|---|---|
| `--split-flap-width` / `--split-flap-height` | `2.4rem` / `4rem` |
| `--split-flap-flap-color` | `#2a2a2a` |
| `--split-flap-text-color` | `#eeede8` |
| `--split-flap-hinge-color` | `rgba(0, 0, 0, 0.9)` |
| `--split-flap-font-family` / `-weight` / `-scale` | condensed sans, `700`, `0.68` (glyph height / tile height) |
| `--split-flap-radius` | `0.2rem` |
| `--split-flap-board-color`, `--split-flap-gap`, `--split-flap-padding` | board background and spacing |

A wide tile is just a wider `--split-flap-width`, such as the clock in the demo. The tile's
stylesheet maps the properties onto ordinary ones (the flap colour is its `border-color`, the hinge
its `outline-color`, the radius its `border-radius`, the text its `color`), so `rem`, `calc()` and
`var()` all work, and each tile can look different. The board and tile styles are in a
`<style id="split-flap-styles">` first in `<head>`, so yours win.

The board reads the tiles' places and looks when it or a tile is resized and when a `class` or
`style` attribute changes. After any other change that affects them, such as a media query that
you toggle in script, call `board.refresh()`.

Browsers with `prefers-reduced-motion: reduce` get tiles that jump straight to their value.

## Development

```sh
npm run dev         # demo
npm run bench       # frame meter: see bench/README.md
npm test            # Vitest in happy-dom
npm run typecheck
npm run build       # dist/ (ES module + types)
```

`dist/` is committed so the package installs from git without a build. Run `npm run build` and
commit `dist/` with every change to `src/`; CI fails when the committed `dist/` is out of date.

## Not here yet

- Sound. The flip emits `split-flap-step` for every landing flap, which is the hook a sound add-on
  would use.
- Framework wrappers. The elements work in React, Vue and Svelte as they are.
