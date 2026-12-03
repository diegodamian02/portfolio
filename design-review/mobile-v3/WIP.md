# Where we are — Stage 12.5

**Updated 2026-12-03.** Branch `mobile-v3`. `main` still untouched at `1778e4b`
until one merge at the end of Stage 12.

---

## Done: step 1 — `pitch-fader.jsx` extracted, no behaviour change

```
client/src/components/pitch-fader.jsx     NEW, 273 lines
client/src/components/turntable.jsx       1286 -> 1180 lines
design-review/mobile-v3/fader-touch.mjs   fixed (B77)
```

### The split

**`pitch-fader.jsx` owns the gesture and the geometry** — the Draggable, the
`y <-> percent` mapping, the handle's spring back to centre, the
`<input type="range">`, the keyboard path and its idle timer. It knows nothing
about deck state and never imports `turntable-audio`.

**`turntable.jsx` keeps what a pitch change means** — `applyPitchLive` (the
`setSpin` / `audio.setRate` / `beginSpinLink` decisions), `handlePitchPress`
(links spin), and `settlePitch(startPitch)`, the old `releasePitch`'s audio
half including the span division that cancels `setSpin`'s own `seconds * span`
multiplication back out.

Props: `reduced`, `disabled`, `label`, `onPress`, `onPitch`, `onRelease`.

Three things to know before touching it:

1. **`PITCH_RETURN_SECONDS` and `PITCH_RETURN_EASE` are exported from the
   control and imported back into `turntable.jsx`.** The spring is split across
   two files and the halves must match — the control tweens the handle home
   over that window, the deck settles platter and audio over the same one.
   Phase 9 instrumentation already caught the version where they disagreed.
2. **`PITCH_RANGE` moved entirely into the control.** The deck never needed it.
3. **Handler props are read through a ref** so the Draggable keeps
   `dependencies: [reduced]` without going stale. No behaviour change today —
   in `turntable.jsx` all of these were `useCallback([reduced])` too — but
   step 2's second call site may pass an inline arrow.

One deliberate, documented divergence: the old `releasePitch` killed the audio
proxy tween *before* its `if (!handle) return` guard. Split in two, the control
returns early on a missing handle and never calls `onRelease`, so the deck's
tween is not killed in that branch. Unreachable (no handle means unmounted, so
no release fires at all) but it is a difference.

### Verified

| | |
|---|---|
| `fader-touch.mjs` before vs after | **byte-identical output** |
| …and a control | halving `PITCH_RANGE` moved the reading 3.3 -> 1.6, so the instrument is not blind |
| `npm run test:chromium` | **139 passed, 0 failed** |
| `pocket-player.mjs` | **16/16** |
| `sheet-gesture.mjs` | **4/4** |
| `hero-deck-timing.mjs` | **2/2** |
| `npm run lint` | **7 errors / 2 warnings — baseline** |
| `npm run build` | JS 579.94 -> 580.46 kB raw, 205.24 -> 205.34 gzip. **CSS 88.33 kB unchanged** |

CSS unchanged is the load-bearing number: the extracted markup keeps the
`turntable-fader*` class names precisely so `main.scss` is untouched in step 1.

Desktop geometry, for comparison against step 2's strip:

```
handle 28x14   track 2x207.3   193.3px travel for +/-8%   = 12.1px per percent
touch-action computed: pan-x (authored none; Draggable writes it inline)
40px drag -> pitch 3.3, springs back to 0, page does not scroll
```

---

## Next: step 2 — the horizontal strip in the sheet

1. Render `PitchFader` horizontally inside the sheet, below the deck. Needs an
   `orientation` prop — **deliberately not added in step 1**, because a branch
   nothing exercises is how bugs ship.
2. Hide the plinth's fader on touch UI only (`useTouchUI()` /
   `data-pocket-player` already carry that decision into CSS). Owner confirmed
   option (a): the plinth loses its fader on phones, desktop unchanged.
3. Add the `+0.0%` readout, tick marks with a centre detent, double-tap reset.
4. Target **~329px of travel** inside the sheet's 361px — 20.6px per 1%
   against the phone's current 6.8.
5. New `fader-strip.mjs`: travel per percent, hit target >=44px, a horizontal
   drag changing pitch, **and a vertical drag on the handle moving the sheet
   instead of the pitch** — the proof the axes no longer fight. Plus readout
   contrast in both themes from computed styles.
6. This is also where `fader-touch.mjs DEVICE=<phone>` becomes runnable: it
   needs the sheet opened first, which needs a picked track, which needs
   mocked API routes (copy the pattern from `pocket-player.mjs`).

Then **step 3** — D44's `[data-sheet-no-pull]` hit-test on the platter and the
new strip; and **step 4** — revisit bend-vs-latch (D41) on the real thing.

---

## The rest of the stage, from PLAN.md (AGREED, §10 decisions log)

- **12.6** hero: full resize table (name 40->31, search 72->52, deck 250->200,
  gap 28->20); skyline toned 38% -> 15-20% lit via lower ceiling + thinner
  grid; wax-coloured note particles, cut if `perf-trace.mjs` at 4x throttle
  shows frame loss.
- **12.7** real-device pass on the iPhone, then **one merge to `main`**.
- **13.1** the queue. `index` starts at **-1**, not 0 — `track` is derived from
  the queue and `turntable.jsx`'s `useGSAP` effect auto-plays on `track.id`
  changing, so `index: 0` would make the first `+` play something. Order:
  store -> advance on PLAYING->STOPPED_LOADED -> queue list in the sheet ->
  **crate re-patterned listbox -> grid** (the risky step, ships alone) ->
  the per-row `+` -> transport (next in dock, full set in sheet).
- **13.2** sessions in the database.
