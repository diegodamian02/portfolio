# Where we are — Stage 12.5

**Updated 2026-12-13. Stage 12.5 is COMPLETE** — steps 1, 2, 2.5, 3 and 4 all closed. **Stage 12.6 is next.** Branch `mobile-v3`. `main` still untouched at `1778e4b`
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

## Done: step 2.5 — a pick raises the DOCK, not the sheet

Not in the original four steps. The owner reported it after trying the strip
on a real phone: *"whenever we select a song we totally skip the animation of
the record player and instead we go to the menu with the turntable and the
pitch fader. I think it would be better to only open the now playing tab when
we select on it and allow the user to keep scrolling thru the site."*

### One line caused both halves

`sections/home.jsx` called `openSheet()` on every pick. That did two things:

1. **Skipped the drop.** The sheet rises in 620ms over the hero, and
   `hero-deck-preview.jsx` *deliberately defers its drop while covered* — which
   is itself a fix for the owner's earlier "popping" report. So the two fixes
   were cancelling each other out: covering the hero was the only reason to
   defer the drop, and deferring the drop was the only reason a pick read as a
   jump-cut to a control panel.
2. **Hijacked the visit.** A pick means "play this", not "take me to the
   player". An `aria-modal` dialog stops the scroll dead and has to be
   dismissed before the site can be read again.

**Stage 12.3's reason for the call was sound at the time** — the deck lived
only inside the sheet, so a pick that left the sheet shut played its whole
choreography offscreen. **12.4's hero deck removed that reason.** The call
outlived its justification by one stage.

### The change

```
client/src/sections/home.jsx    openSheet() removed from the pick;
                                onSelect={setTrack} directly.
                                touchUIRef, useRef, useCallback and the
                                openSheet import all became unused with it.
```

That is the whole product change — no CSS, no new component, nothing added to
the bundle. The dock already showed itself on `track && !sheetOpen`, and the
hero deck already dropped when not covered; both were waiting for the sheet to
stop opening.

**Why nothing broke behind the closed sheet.** `BottomSheet` renders
`{children}` whether or not it is open, and parks itself with a GSAP
`y: sheetHeight()` **transform** — not `display: none`. So the real
`<Turntable>` stays mounted, laid out and *measurable* (the tonearm geometry
reads real numbers), the audio graph loads, and `getActiveDeck()` is
registered. That is what makes the dock's transport work before the sheet has
ever been opened, and it is measured below rather than assumed.

### Verified — `pick-opens-dock.mjs`, NEW, 8/8

```
1  a pick does NOT raise the sheet         false -> false (900ms) -> false (2.7s)
2  control: the pick really loaded         deck EMPTY -> LOADING -> PLAYING
3  the dock appears, record on it          shown false -> true, "Midnight City"
4  the hero deck actually animates         pose changed by 900ms AND by 2.7s
5  ...inside the viewport while it does    top=328 bottom=578 in a 659px viewport
6  the page still scrolls after a pick     scrollY 0 -> 400, body overflow unset
7  control: the dock still opens the sheet sheet -> true, strip present
8  dock transport works, sheet shut        deck PLAYING -> PAUSED, sheet shut
```

Cases 2, 7 and 8 are the controls, and they carry the weight. "The sheet did
not open" is trivially satisfied by a crate that does nothing (2), by a site
where the sheet is broken (7), and by a deck that is mounted but dead (8).
Case 5 is the one that answers the owner's actual complaint: a drop that plays
below the fold is the same bug wearing a different hat.

### Three instruments needed updating, and one of them was lying

- **`hero-deck-timing.mjs` — rewritten.** It drove everything from a crate
  pick, so with the sheet no longer opening, *every* sample came back
  `sheetOpen: false` and assertion A passed as "0 of 0 samples showed
  movement" — exactly the vacuous pass its own header warned about. It now
  opens the sheet the way a visitor does (tap the dock, after the drop has
  played) and measures the **platter park**, which is the half that actually
  misbehaved and the half still reachable from the UI. **2/2, and A is now
  non-vacuous: 5/5 samples genuinely taken with the sheet open.**
- **`pocket-player.mjs` case 4 — inverted.** Was "crate pick raises the sheet";
  now "raises the DOCK and leaves the sheet shut". Case 5 renamed to say the
  drop ran *behind the closed sheet*, which is now the stronger claim. **16/16.**
- **`fader-strip.mjs` — sheet route fixed.** Its helper waited on
  `.sheet-root[data-open]` straight after the pick and timed out, reporting all
  eight cases as broken when only the route had changed. Taps the dock now.
  **8/8.**
- **`client/tests/record-crate.spec.js`** asserts the dock and the *absence* of
  `data-open`.

The drop-deferral branch in `hero-deck-preview.jsx` is now unreachable from the
UI (nothing can change the track while the sheet is up) but is **not** dead
code: Stage 13.1's queue advances the track on its own, which can happen with
the sheet open. That is the case it exists for.

### Verified — the rest

| | |
|---|---|
| `pick-opens-dock.mjs` | **8/8** (new) |
| `pocket-player.mjs` | **16/16** |
| `hero-deck-timing.mjs` | **2/2** (rewritten, A non-vacuous) |
| `fader-strip.mjs` | **8/8** |
| `sheet-gesture.mjs` | **4/4** |
| `npm run test:chromium` | **139 passed, 43 skipped** |
| `npm run lint` | **7 errors / 2 warnings — baseline** |
| `npm run build` (A/B on `home.jsx` alone) | JS 580.94 -> **580.86 kB** (the change removes code). CSS **90.60 kB identical** |

`fader-in-sheet.mjs` reports `CONFLICT REPRODUCED`, and it is **pre-existing
and now wrong** — verified by stashing `home.jsx` and re-running (identical
verdict). It tests the *vertical* fader's D44 conflict; the horizontal strip is
supposed to let a downward drag move the sheet, which `fader-strip.mjs` case 4
asserts as a PASS. Recorded as **B79** and the script carries a header banner
so the verdict is not read as a live failure.

---

## Done: step 3 — D44's opt-out on the platter

The deck is a child of `.sheet-scroll` and sits at its top, and
`bottom-sheet.jsx` armed its pull on **any** `pointerdown` from scroll-top. So
a downward scratch on the record was also a downward drag from scroll-top: one
finger turned the platter *and* dragged the sheet, and a long enough pull
dismissed the sheet mid-scratch.

### The change — two lines of behaviour

```
client/src/components/bottom-sheet.jsx   hit-test at arm time in onPointerDown
client/src/components/turntable.jsx      data-sheet-no-pull="" on .turntable-platter
```

```js
if (event.target instanceof Element
    && event.target.closest("[data-sheet-no-pull]")) { mode = null; return; }
```

Three things it deliberately is not, all three recorded in D44 before the
build:

- **not `stopPropagation()`** on the control — Draggable binds at the
  **document** level, so stopping propagation to fix the sheet breaks the
  control instead, trading one broken gesture for another;
- **not a tag-name sniff** for `<button>`/`<input>` — the platter's real target
  is a `<div>`, so that would miss the one control that demonstrates the bug;
- **not opt-in.** Pull-to-dismiss from the content is the default and stays the
  default; a control says so for itself.

**Only the platter.** Inside the sheet there are exactly two drag-capable
things — checked, not assumed: the pitch strip's `Draggable` and the platter's
`onPointerDown`. The tonearm is not draggable. The strip gets **no** opt-out,
because `Draggable` gives it `touch-action: pan-y` from `type: "x"` and a
vertical swipe over a horizontal control *should* dismiss the sheet.

### Verified — `platter-in-sheet.mjs`, NEW, 4/4 — and reverse-tested

```
                                  without the fix   with the fix
1  downward scratch, sheet y      0 -> 140  FAIL    0 -> 0   PASS
2  control: the platter turned    -278deg   PASS    -278deg  PASS
3  control: header still dismisses y -> 300 PASS    y -> 300 PASS
4  the strip still yields to it    y -> 140 PASS    y -> 140 PASS
```

The reverse test (stash both source files, re-run) is the part that makes case
1 mean anything — it reproduces D44's exact 140px figure against unfixed code.
And cases 2–4 passing *identically either way* is what shows the fix is
**surgical** rather than merely effective: "the sheet did not move" is
otherwise satisfied by a dead platter (2) or a pull broken outright (3).

### What the instrument caught about itself

Case 2 failed on the first run with `deck=STOPPED_LOADED`, and the fix was not
at fault. The script paused the deck through the **dock's** transport, but the
dock is hidden while the sheet is up (`shown = track && !sheetOpen`), so the
click did nothing — and `.catch(() => {})` swallowed the error, letting the
12-second preview play out to `STOPPED_LOADED`, which `handleScratchDown`
correctly refuses. It uses the deck's own `.turntable-start-button` now, drives
the state machine explicitly (replay -> PLAYING -> pause -> PAUSED), and
**throws instead of swallowing**, since swallowing is what hid the cause.

The deck is paused before every scratch on purpose: a *playing* platter rotates
on its own, so "the platter moved" would pass without the scratch doing
anything at all.

### Verified — the rest

| | |
|---|---|
| `platter-in-sheet.mjs` | **4/4** (new, reverse-tested) |
| `pick-opens-dock.mjs` | **8/8** |
| `pocket-player.mjs` | **16/16** |
| `fader-strip.mjs` | **8/8** |
| `sheet-gesture.mjs` | **4/4** |
| `hero-deck-timing.mjs` | **2/2** |
| `npm run test:chromium` | **139 passed, 43 skipped** |
| `npm run lint` | **7 errors / 2 warnings — baseline** |
| `npm run build` | JS 580.86 -> **580.97 kB** (the hit-test). CSS **90.60 kB unchanged** |

**D44 is now closed** in FINDINGS.md, in two halves a stage apart: the fader
half *dissolved* when step 2 made the control horizontal, and only the platter
half took the prescribed fix.

---

## Done: step 4 — bend vs latch (D41), decided on the phone

**A decision, not a build, and it came out as "no change".** The owner tried
the strip on the real device and kept the **bend**: release the fader and it
springs back to 0 over `PITCH_RETURN_SECONDS` (0.4s).

This was deliberately left to be decided *here* rather than argued on paper,
because step 2 changed the facts the original argument rested on — the strip
has **3x the travel** (18.8px per 1%, up from 6.8), a live `+0.0%` readout and
a visible scale, so "fine values are unholdable at 6.8px per 1%" stopped being
true. Re-asked on that basis; the owner still chose the bend.

**So no code changed, and `PITCH_RETURN_SECONDS` / `PITCH_RETURN_EASE` keep
their split across `pitch-fader.jsx` and `turntable.jsx`** — the control tweens
the handle home over that window, the deck settles platter and audio over the
same one, and the halves must stay in agreement (step 1 note 1).

### Double-tap-to-reset is CUT, not deferred

It was listed in `pitch-fader-plan.md` and held out of step 2 pending exactly
this decision. The reasoning then was that a control returning itself to 0 in
400ms has nothing for a reset gesture to do; with the bend confirmed, that
reasoning stands. **It is not outstanding work** — anyone reading the old plan
should not go looking for it.

Recorded as **decision 15** in PLAN.md §10, and **D41 is closed** in
FINDINGS.md.

---

## Stage 12.5 — the whole stage, in one place

| Step | What | Outcome |
|---|---|---|
| 1 | `pitch-fader.jsx` extracted | no behaviour change; `fader-touch.mjs` byte-identical |
| 2 | horizontal strip in the sheet | **6.8 -> 18.8px per 1%**; `fader-strip.mjs` 8/8 |
| 2.5 | a pick raises the **dock**, not the sheet | reversed 12.3; `pick-opens-dock.mjs` 8/8 |
| 3 | `[data-sheet-no-pull]` on the platter | **D44 closed**; `platter-in-sheet.mjs` 4/4, reverse-tested |
| 4 | bend vs latch | **bend kept**; D41 closed, double-tap **cut** |

Two of the four steps came from the owner on a real phone rather than from the
plan, and both were things no instrument had caught: the pick that skipped the
drop, and — earlier in the stage — the fader being "really difficult to play
with". That is the argument for 12.7's real-device pass being a step in its own
right rather than a formality.

Three instruments were wrong at some point in this stage, each in a different
way, and all three were caught by a control rather than by inspection:

- `fader-touch.mjs` printed `+/-8%` from a **hardcoded constant** — exposed by
  halving `PITCH_RANGE` and watching the reading halve while the label did not.
- `hero-deck-timing.mjs` started passing **vacuously** (0 of 0 samples) the
  moment the pick stopped opening the sheet.
- `platter-in-sheet.mjs` **swallowed its own setup error** with
  `.catch(() => {})` and blamed the deck's state.

`fader-in-sheet.mjs` is superseded (**B79**) and `fader-touch.mjs` was stale
for two stages (**B77**). The lesson is cheap to state and was expensive to
learn three times: **an assertion without a control is not a measurement.**

---

## Next: Stage 12.6 — the hero resize and the skyline

From PLAN.md §3 and §4, all AGREED:

- **The resize table** — name 40 -> 31, search 72 -> 52, deck 250 -> 200,
  gap 28 -> 20.
- **The skyline toned down** — 38% lit -> **15-20%**, via a lower ceiling and a
  thinner grid, not an opacity change.
- **Wax-coloured note particles** — the track's own hue (decision 9, against my
  recommendation). **Cut if `perf-trace.mjs` at 4x CPU throttle shows frame
  loss** — that is a measured gate, not a judgement call, and the hero already
  runs the skyline canvas.

Then **12.7**: the real-device pass, and **one merge to `main`**.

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
