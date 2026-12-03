# Where we are — Stage 12.5

**Updated 2026-12-03.** Steps 1 and 2 done; steps 3 and 4 remain. Branch `mobile-v3`. `main` still untouched at `1778e4b`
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

## Done: step 2 — the horizontal strip in the sheet

The control the owner asked for: pitch off the plinth, into the sheet, below
the deck. Screenshots in `design-review/screenshots/mobile-v3-strip-{dark,light}.png`
and `-strip-detail-{dark,light}.png`.

### The three complaints, answered with numbers

| | Complaint | Was | Now |
|---|---|---|---|
| A | "really difficult to play with" | 108.2px travel, **6.8px per 1%** | 301px travel, **18.8px per 1%** |
| B | "...and slide the window up and down" | one finger moved pitch **and** the sheet (D44) | vertical moves the sheet only, horizontal moves pitch only |
| C | "i dont like how the slider looks" | a 2px track in an 18px slot | a full-width strip with a label, a live `+0.0%` readout, ticks, a centre detent and a scale |

**B is the one that matters, and it is structural rather than arbitrated.**
Draggable writes `touch-action` inline from its `type`, so `type: "x"` gives
the handle `pan-y` and the browser keeps vertical gestures. Measured: a 140px
downward drag *on the fader handle* moves the sheet 0 → 140px while pitch
stays at 0.0.

There is deliberately **no `data-sheet-no-pull`** on the strip, and the first
draft had one. `bottom-sheet.jsx` arms on pointerdown at scroll-top but only
commits to a pull once `dy >= PULL_THRESHOLD`, so a horizontal drag leaves it
"undecided" and the sheet never moves — and a genuinely vertical swipe over
the strip *should* dismiss the sheet. The platter still needs the opt-out,
which is step 3.

### How it is wired

- `turntable.jsx` calls `useTouchUI()` and renders **exactly one** fader:
  `fader("vertical")` inside the plinth, or `fader("horizontal")` as a
  **sibling** of the plinth. One `fader()` definition, two call sites, so the
  wiring cannot drift between them.
- `.turntable` becomes a flex column when the strip is present, and the 7:5
  box moves to `.turntable-plinth`. Every absolutely-positioned deck part is a
  child of the plinth, so all of their percentage geometry still resolves
  against the box it always did.
- The CSS is keyed on `:has(> [data-orientation="horizontal"])`, **not** a
  media query. `useTouchUI()` is the decision and the strip's presence *is*
  that decision — a breakpoint repeated in CSS would be a second source of
  truth free to disagree, which is exactly how the galaxy-tab test broke in
  12.3 (`usesHamburger()` at <=900 against a JS gate at <=768).
- The readout is written as `textContent` from the control's one
  value-changed funnel, never React state: it fires every frame of a drag.

### Verified — `fader-strip.mjs`, 8/8

```
1   one fader, horizontal, below the plinth    faders=1, plinth slot gone
1b  fits the sheet column, nothing clipped     361px in a 361px column
2   travel and a 44px target                   handle 32x24, hit 44x44,
                                               301px travel = 18.8px per 1%
3   horizontal drag moves PITCH only           +60px -> 3.2%, sheet y unchanged
4   vertical drag moves the SHEET only         140px down -> sheet 0->140,
                                               pitch 0->0, touch-action pan-y
5   the readout tracks, spring included        +0.0% -> -2.7% -> +0.0%
6   readout contrast, both themes              6.35:1 dark, 4.64:1 light
7   keyboard on the new axis, self-centres     6x ArrowRight -> +0.6%,
                                               handle +11px, back to 0
```

Plus, unchanged: `fader-touch.mjs` desktop output **byte-identical to step 1**,
`test:chromium` **139 passed**, `pocket-player.mjs` 16/16, `sheet-gesture.mjs`
4/4, `hero-deck-timing.mjs` 2/2, lint **7/2**, build CSS 88.33 -> 90.57 kB.

### Two things the instrument caught that looking would not have

- **The readout was at 3.52:1 in light theme.** The vertical fader sits in a
  recessed near-black slot, which is right for a plinth moulding and wrong
  the moment text sits on it — and it measured 7.8:1 in *dark*, which is how
  a failure like this hides. The strip has its own surface now. Light is
  **4.64:1**: it passes AA with very little headroom, and 6% tint is as dark
  as that panel can go.
- **Then the contrast check itself was wrong.** It took "the first
  non-transparent background" as the backdrop, so a 6%-alpha panel was read
  as opaque — reporting a near-white backdrop inside a dark theme. It
  composites the ancestor chain now.

### Deferred out of step 2, on purpose

**Double-tap to reset.** The plan listed it, and it is meaningless while the
fader is a pitch *bend*: it springs back to 0 on release, so a control that
resets itself in 400ms does not need a reset button. It belongs with **step
4**, where bend-vs-latch (D41) is decided. If that goes to latch, the reset
becomes necessary; if it stays a bend, it never was.

---

## Next: step 3 — D44's hit-test on the platter

`bottom-sheet.jsx` still arms its pull on **any** pointerdown at scroll-top,
and the platter's scratch gesture (`handleScratchDown`) is inside the sheet at
the top with real vertical travel — drag the record downward today and the
sheet comes with it. Add the opt-out D44 records:

```js
if (event.target.closest("[data-sheet-no-pull]")) { mode = null; return; }
```

on the platter. **Not** `stopPropagation()` on the control: Draggable binds at
the document level, so that would break the control instead of the sheet.
Verified by extending `fader-in-sheet.mjs`, which already reproduces the
conflict, to cover the platter.

Then **step 4** — revisit bend-vs-latch (D41) on the real thing, now that
there is 3x the travel and a visible scale.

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
