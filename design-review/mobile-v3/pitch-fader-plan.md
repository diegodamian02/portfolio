# Plan — the pitch fader on a phone

**Status: DRAFT, awaiting sign-off. Nothing here is built.**
Written 2026-11-30, after the owner reviewed Stage 12.4 on a real device.

Owner's words:

> I really like how the turntable looks like but i dont like how the slider
> with the pitcher looks and stuff, its really difficult to play with the
> pitch fader and slide the window up and down.

---

## 1. Three complaints, one cause

They sound like three problems. They are one, and that is what makes this
worth doing properly rather than patching.

| | Complaint | Measured |
|---|---|---|
| **A** | "difficult to play with the pitch fader" | **6.8px per 1%** — 108px of travel for the full ±8% |
| **B** | "...and slide the window up and down" | A downward drag moves **both**: pitch −6.8 *and* the sheet +45px (**D44**) |
| **C** | "i dont like how the slider looks" | 18 × 130px slot on a 361px-wide plinth — a 2px track and a 28×14 handle |

The single cause: **the fader is a vertical control, a few millimetres wide,
living inside a vertically-dragged sheet.**

- Vertical means it competes with the sheet's own pull gesture (**B**).
- Living on the plinth caps its length at the plinth's height, which is why it
  is twitchy (**A**).
- A control squeezed into 5% of the plinth's width can only ever look like a
  slot (**C**).

Fix the axis and the location, and all three go at once. Patch them
separately — a hit-test for B, a taller track for A, a restyle for C — and
each fix is constrained by the other two.

---

## 2. Recommendation — a control strip below the deck

Move the pitch fader **off the plinth** and into the sheet as a **horizontal**
control, sitting under the deck and above the track meta. **On phones only.**
Desktop keeps the fader exactly where it is.

```
┌──────────────────────────┐
│ ▭ NOW PLAYING        ⌄   │
│                          │
│   ╭──────────────────╮   │   the deck, unchanged
│   │   ◎   platter    │   │   except the fader slot is gone
│   ╰──────────────────╯   │
│                          │
│  PITCH            +0.0%  │   ← the new strip
│  −8 ──────●────────── +8 │     ~329px of travel
│           ╷RESET         │     double-tap to centre
│                          │
│  ▣  Midnight City        │
│     M83                  │
│  ──────●───────────────  │
│  0:12            0:29    │
└──────────────────────────┘
```

### Why this fixes all three

**B — the gesture conflict disappears rather than being special-cased.** A
horizontal drag is *orthogonal* to the sheet's vertical pull. There is nothing
to arbitrate: `touch-action: pan-y` on the handle hands vertical gestures
straight back to the sheet and claims only horizontal for itself. This is the
same mechanism that already works today in reverse (`pan-x` on the vertical
handle), so it is a known-good pattern in this codebase rather than a new one.

**A — travel roughly triples.** Measured usable width inside the sheet is
**361px**. Less a 32px handle, that is ~**329px of travel for ±8%**, or
**20.6px per 1%** against today's 6.8. A casual thumb drag lands somewhere
musical instead of somewhere arbitrary.

**C — it becomes a control instead of a slot.** With a full row to work in it
can carry a readout (`+2.4%`), real tick marks, a centre detent and a visible
reset. None of that fits in 18px.

### What it costs

- The plinth loses its fader. The owner likes how the turntable looks, so
  **this changes the thing they said they like.** See the open question in §6.
- Pitch stops being "part of the deck" and becomes "part of the player". That
  is a real loss of the object metaphor, and it is the strongest argument for
  the alternative in §5.
- Desktop and mobile diverge in where the control lives.

---

## 3. The work, in order

Each step is independently shippable and independently verifiable. If the
answer after step 2 is "actually, no", nothing after it has been built.

### Step 1 — extract `pitch-fader.jsx` *(no behaviour change)*

The fader logic is ~80 lines inside `turntable.jsx`, depending on `setSpin`,
`audio.setRate` / `beginSpinLink` / `isSpinLinked`, `deckStateRef`, `reduced`,
and the `PITCH_*` constants. Lift it into a component taking:

```
orientation   "vertical" | "horizontal"
onPitch       (percent) => void      per-tick while dragging
onPress       () => void             links the spin
onRelease     () => void             the spring back to 0
```

`turntable.jsx` keeps every decision — what a pitch change *means* is the
deck's business. The component owns only the Draggable, the geometry, the
`<input type="range">` and the keyboard path.

**Why first, and separately:** this is the one step that touches shipped
desktop behaviour, and it should land with *zero* visible change so that if
something breaks, the cause is unambiguous. Mixing it with the redesign would
make a desktop regression look like a mobile feature.

**Verified by:** `fader-touch.mjs` still reporting the same numbers it does
today (handle 28×14, hit area 44×44, 108px travel, +5.9% on a 40px drag,
spring back to 0), plus the existing 139-test suite and lint at 7/2.

**Risk:** moderate. This is live desktop code with real users. **B49** and
**B50** both live in this logic — the release path has been subtly wrong twice
before (a rate mistaken for a duration; `Draggable.update(true, true)`
re-applying a stale position). The extraction must not re-derive either.

### Step 2 — the horizontal strip, behind the touch-UI gate

Render the extracted component horizontally inside the sheet, below the deck.
Hide the plinth's fader on touch UI only. `useTouchUI()` already owns that
decision and `data-pocket-player` already carries it into CSS.

Includes: the `+0.0%` readout, tick marks with a centre detent, and
**double-tap to reset** (the standard idiom, and necessary once the control is
big enough to leave off-centre convincingly).

**Verified by:** a new `fader-strip.mjs` — travel in px per percent, the hit
target at ≥44px, a horizontal drag changing pitch, **and a vertical drag on
the handle moving the sheet instead of the pitch** (the proof that the axes no
longer fight). Plus contrast on the readout in both themes, measured from
computed styles.

### Step 3 — D44's hit-test anyway

Even with the fader moved, `bottom-sheet.jsx` still arms its pull on **any**
pointerdown at scroll-top. The platter's scratch gesture
(`handleScratchDown`) has exactly the same exposure and is *inside* the sheet
at the top — drag the record downward today and the sheet comes with it.

Add the opt-out recorded in **D44**:

```js
if (event.target.closest("[data-sheet-no-pull]")) { mode = null; return; }
```

on the platter and the new strip. Not `stopPropagation()` on the control:
Draggable binds at the document level, so that would break the control instead
of the sheet.

**Verified by:** extending `fader-in-sheet.mjs`, which already reproduces the
conflict, to cover the platter too.

### Step 4 — bend vs latch *(decision, maybe no code)*

**D41**, still open. The fader springs back to 0 on release, making it a pitch
*bend* rather than a 1210's latching fader. The recommendation has been to
**keep the bend**: a visitor cannot leave the track detuned, and a portfolio
that plays a semitone sharp to the next recruiter is a real failure mode.

Worth revisiting *after* step 2 and not before, because the argument changes:
with 3× the travel and a visible reset, latching is far less dangerous than it
is today. Decide on the real thing rather than in the abstract.

---

## 4. What this does **not** touch

- `turntable.jsx`'s scratch engine, tonearm geometry, or audio graph.
- The deck's visual design. The platter, plinth, arm and lid are unchanged.
- Desktop, apart from step 1's no-op extraction.
- `main`. All of this stays on `mobile-v3` until the device pass.

---

## 5. Alternatives considered

**Keep it vertical; just fix D44 and lengthen the track.** Cheapest, and
preserves the object metaphor — the fader stays on the deck where a real one
is. Rejected as the primary plan because the plinth's height caps the travel
at ~130px: that is ~8px per percent, still twitchy, and it leaves complaint
**C** untouched since the slot can only be so wide. Worth reconsidering if the
answer to §6 is "the plinth must keep its fader".

**A rotary knob on the plinth.** Solves the axis conflict (rotation is neither
a vertical nor a horizontal pan) and fits the available space. Rejected: a
knob for pitch is wrong for the object — no turntable has one — and rotary
gestures on touch are notoriously imprecise, which makes complaint **A**
worse, not better.

**Drop the fader on phones entirely.** Honest, and the cheapest of all. The
owner evidently wants to play with it, so this is only a fallback if the strip
proves unsatisfying.

---

## 6. Open question for the owner

**Does the plinth keep a fader?**

The owner likes how the turntable looks, and the fader slot is part of that
look. Moving the control off the plinth leaves a gap on the left of the deck.

- **(a) Remove it.** The plinth is cleaner and the platter becomes the clear
  centre. Honest: there is no control there any more.
- **(b) Leave the slot as a moulded detail**, non-interactive, no handle. Keeps
  the silhouette. Risk: it reads as a broken control, and anything that looks
  draggable and is not is worse than an empty space.
- **(c) Keep a working vertical fader on the plinth *as well*,** with both
  driving the same value. Most faithful, most code, and two controls for one
  value is a synchronisation bug waiting to happen.

**Recommendation: (a).** A control that does nothing is the worst of the
three, and two controls for one value is the second worst.

---

## 7. Sequencing against the rest of Stage 12

The roadmap currently has **12.5 = device pass + ship**. This work belongs
before that, so:

| | | target |
|---|---|---|
| 12.5 | **pitch fader rework** — steps 1–4 above | — |
| 12.6 | device pass on a real iPhone, then **one merge to `main`** | — |

The device pass stays last for the reason it always was: **every frame
measured so far is Chromium.** WebKit is frozen on this Mac (`newPage()`
hangs), so iOS Safari, sustained thermals and 120Hz are all genuinely
unverified. There is no point spending that pass on a control that is about to
be rebuilt.
