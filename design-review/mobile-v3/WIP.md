# Where we stopped — Stage 12.5, step 1

**Written 2026-11-30, mid-step, at the owner's request to pause.**
Branch `mobile-v3`. `main` still untouched at `1778e4b`.

---

## The one-line version

`pitch-fader.jsx` is **extracted and building**, but **not verified and not
committed** — because the instrument that was supposed to verify it
(`fader-touch.mjs`) turns out to have been broken since Stage 12.3, before any
of this. Fixing the instrument is the next action, not fixing the code.

---

## What is on disk right now, uncommitted

```
M  client/src/components/turntable.jsx       1286 -> ~1180 lines
?? client/src/components/pitch-fader.jsx     NEW, 273 lines
```

Nothing else. No SCSS change at all — the extracted markup keeps the
`turntable-fader*` class names precisely so `main.scss` stays untouched in
step 1. Confirmed by the build: CSS is byte-identical at 88.33 kB.

### The split that was made

`pitch-fader.jsx` owns the **gesture and the geometry**: the Draggable, the
`y <-> percent` mapping (`pitchFromY` / `yFromPitch`), the handle's spring back
to centre, the `<input type="range">`, the keyboard path and its idle timer.
It knows nothing about deck state and never imports `turntable-audio`.

`turntable.jsx` keeps **what a pitch change means**: `applyPitchLive` (the
`setSpin` / `audio.setRate` / `beginSpinLink` decisions), `handlePitchPress`
(links spin), and `settlePitch(startPitch)` — the old `releasePitch`'s audio
half, including the span-division that cancels `setSpin`'s own
`seconds * span` multiplication back out.

Props: `reduced`, `disabled`, `label`, `onPress`, `onPitch`, `onRelease`.

Three things worth knowing before touching it again:

1. **`PITCH_RETURN_SECONDS` and `PITCH_RETURN_EASE` are exported from
   `pitch-fader.jsx` and imported back into `turntable.jsx`.** The spring is
   now split across two files and the halves MUST match — the control tweens
   the handle home over that window, the deck settles platter and audio over
   the same one. Phase 9 instrumentation already caught the version where they
   disagreed.
2. **`PITCH_RANGE` moved entirely into the control.** The deck never needed it
   except in a comment.
3. **Handler props are read through a ref** (`cb.current.onPitch?.()`), so the
   Draggable can keep `dependencies: [reduced]` without going stale. In
   `turntable.jsx` every one of these closures was a `useCallback([reduced])`
   too, so identity only changed in step with that list and nothing COULD go
   stale — across a prop boundary that guarantee is gone, and step 2's second
   call site may well pass an inline arrow. **No behaviour change today.**

### Deliberate, documented divergence (one)

The old `releasePitch` killed the audio proxy tween *before* its `if (!handle)
return` guard. Split in two, the control returns early on a missing handle and
never calls `onRelease`, so the deck's tween is not killed in that branch.
Unreachable — no handle means the component is unmounted, so no release fires
at all — but it is a difference and it is written down rather than hidden.

---

## Verified so far

| | |
|---|---|
| `npm run lint` | **7 errors / 2 warnings — baseline.** Needed a file-level `/* eslint-disable react/prop-types */`, same as `now-playing-meta.jsx`; six destructured props would otherwise have taken it to 13/2 |
| `npm run build` | passes. JS 579.94 -> **580.46 kB** raw, 205.24 -> **205.34** gzipped. CSS **88.33 kB, unchanged** |
| `fader-touch.mjs` | **FAILS — and fails identically without my changes** (see below) |
| `npm run test:chromium` | **NOT RUN YET** |

---

## The blocker: fader-touch.mjs has been broken since Stage 12.3

It times out at `fader-touch.mjs:33`, the assertion that the fader handle is
the topmost element under its own centre.

**I stashed the extraction and ran it against untouched `main`-branch code:
it fails in exactly the same place.** So this is not a regression from the
extraction — the instrument itself is stale.

Almost certainly why: the script drives a **Pixel 7**, which is touch UI, and
**Stage 12.3 moved the deck inside the bottom sheet** on touch UI. The handle
is in the DOM (line 20's `waitForSelector` passes) but it sits inside a
*closed* sheet, so nothing is ever topmost at its centre. The script was
written against a layout that no longer exists on a phone.

This is worth recording as a finding in its own right: **a measurement script
that passed once is not a measurement script that still passes.** It had been
quoted as the verification plan for this very step.

---

## Next actions, in order

1. **Fix `fader-touch.mjs` first, before trusting anything about step 1.**
   Either drive a desktop viewport (where the plinth fader is the shipped,
   unchanged control and the whole point of step 1 is that it is unchanged),
   or open the sheet before measuring. **Desktop is the right answer** — step 1
   is a desktop no-op extraction, so desktop is what needs proving. Keep a
   touch-UI case for step 2, where the strip actually lands.
2. Re-run it and compare against the recorded numbers: **handle 28x14, hit
   area 44x44, 108.2px travel (122.2 track - 14 handle), +5.9% on a 40px
   drag, spring back to 0.**
3. `npm run test:chromium` — expect **139 passed**.
4. `pocket-player.mjs` 16/16, `sheet-gesture.mjs` 4/4, `hero-deck-timing.mjs`
   2/2.
5. Only then commit step 1, and push.
6. Then **step 2**: render the horizontal strip in the sheet, hide the plinth
   fader on touch UI, add the `+0.0%` readout, ticks, centre detent and
   double-tap reset. ~329px of travel against today's 108 (20.6px per 1%).

---

## The rest of the stage, from PLAN.md (AGREED, §10 decisions log)

- **12.5** fader: step 1 extraction *(here)* -> step 2 horizontal strip ->
  step 3 D44 hit-test on the sheet's pull -> step 4 revisit bend-vs-latch.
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
