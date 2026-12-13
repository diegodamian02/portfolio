# Plan — the rest of Stage 12, and Stage 13

**Status: AGREED. Signed off by the owner 2026-11-30. Nothing here is built yet.**
Every question in §10 is answered. Supersedes the sequencing in
`pitch-fader-plan.md`, which stays as the detailed annex for the fader itself
(§2 below).

**Next action: Stage 12.5, step 1** — extract `pitch-fader.jsx` from
`turntable.jsx` with zero behaviour change.

---

## 0. A correction before anything else

The hero-background artifact said the dot-matrix canvas is "the only element
always in motion" and told the owner to "watch this frame keep moving" at
rest. **That is wrong**, and the plan below is built on the measurement
rather than on that claim.

Measured on the running build, iPhone 15 Pro, counting lit canvas pixels:

| | canvas state | lit pixels | % of canvas |
|---|---|---|---|
| At rest | `idle` | **0** | 0% |
| Playing, sheet open | `playing` | 300,838 | 29% |
| Playing, sheet shut | `playing` | 398,268 | **38%** |

`skyline-background.jsx` already stops its rAF loop and calls
`skyline.clear()` when the deck is not playing. **Option 01 — "earn the
motion" — is already implemented.** There is nothing to build there.

So the owner's complaint has to mean something else, and their own words say
what: *"too busy with the title, subtitle, platter and search box"* — four
**foreground** elements, named individually. The background only joins in
while a record plays, and then it takes **38% of the screen**.

Two separate problems, then:

- **Density at rest** — four stacked elements, 454px of a 659px screen.
  Fixed by the resize (§3).
- **Density while playing** — the above, plus a matrix lighting 38% of the
  screen behind all of it. Fixed by toning the matrix, not by gating it (§4).

---

## 1. Sequence

| Stage | What | Depends on |
|---|---|---|
| **12.5** | Pitch fader → horizontal strip in the sheet | — |
| **12.6** | Hero composure: resize, matrix intensity, note particles | — |
| **12.7** | Real-device pass on iPhone, then **one merge to `main`** | 12.5, 12.6 |
| **13.1** | The queue | merge |
| **13.2** | Sessions in the database | 13.1 |

**Why the queue sits after the merge.** Stage 12 has one job: get the Pocket
Player onto `main`. The branch is five commits deep and unmerged, the site is
live and being used for a job search, and **every frame measured so far is
Chromium** — WebKit is frozen on this Mac, so iOS Safari is genuinely
unverified. Adding a queue and an analytics schema before that merge means
shipping all of it at once, untested on the one browser that matters most.

**CONFIRMED by the owner, 2026-11-30:** merge first, then the queue. The live
site gets the Pocket Player sooner, and the queue is built on ground that has
actually been tested on an iPhone.

---

## 2. Stage 12.5 — the pitch fader strip

Unchanged from `pitch-fader-plan.md`, which has the full reasoning. Summary:

- **Step 1** — extract `pitch-fader.jsx` from `turntable.jsx`, **no behaviour
  change**, so a desktop regression cannot be mistaken for a mobile feature.
  **B49** and **B50** both live in this logic; the extraction must not
  re-derive either.
- **Step 2** — render it horizontally in the sheet, below the deck. ~329px of
  travel against today's 108 (**20.6px per 1%**, up from 6.8), with a `+0.0%`
  readout, ticks, a centre detent and double-tap to reset.
- **Step 3** — **D44**'s hit-test on the sheet's pull, which the platter's
  scratch gesture needs regardless of where the fader ends up.
- **Step 4** — revisit bend-vs-latch (**D41**) on the real thing.

**Confirmed by the owner:** the plinth's fader is **removed** on phones
(option (a)). Desktop keeps it exactly as it is.

---

## 3. Stage 12.6a — the resize

The part that actually answers "too busy". Numbers measured on a 393×659
screen today.

| Element | Now | Proposed | Why |
|---|---|---|---|
| Name | 40px type | **31px** | Still the largest thing on screen; stops dominating a 393px width |
| Tagline | 17.6px | unchanged | Already quiet — the one line doing no harm |
| Search field | **72px tall** | **52px** | Clears the 44px touch floor and stops being the biggest block on the page |
| Deck preview | 250px tall | **200px** | Keeps the object legible, returns 50px |
| Row gap | 28px | 20px | Tighter grouping reads as composed rather than scattered |

**Recovers roughly 95px — about one sixth of the screen — with nothing
removed.** `#home fits its screen` and the horizontal-overflow check in the
Playwright suite both cover this already, so the regression net exists.

The search field is the outlier worth saying out loud: **at 72px it is taller
than the name**, which inverts the hierarchy of the page.

**CONFIRMED: the full table above**, not the conservative subset. Content goes
from 454px of 659 to roughly 359px.

---

## 4. Stage 12.6b — the matrix while playing

Not a gate (it is already gated). An **intensity** problem: 38% of the screen
lit, behind text, a search field and a deck.

Three levers, in order of how cheap they are to try:

1. **Lower the ceiling.** Cap column height so the matrix occupies the lower
   band rather than reaching behind the name and tagline.
2. **Thin the grid.** Fewer, smaller dots. The column count is derived from
   measured width, so this is one constant.
3. **Keep it clear of the text.** `skyline-background.jsx` already has a
   notion of zones it avoids (there is an existing comment about a zone
   "sized to an open panel"), so the mechanism exists.

**Measure the same way, not by eye:** lit-pixel percentage at rest and
playing, before and after. Target roughly **15–20%** while playing, against
38% today. A number, so the change can be argued about.

**CONFIRMED: tone it to 15–20%,** via levers 1 and 2 — a lower ceiling so the
matrix sits in a band, and a thinner grid. Lever 3 (carving a hole behind the
text) was offered as an alternative and not chosen, which is the better
outcome: a cut-out tracks the text's position and breaks the moment the
resize in §3 moves it. A lower ceiling does not care where the text is.

---

## 5. Stage 12.6c — notes from the deck

> "some cool note animations coming out of the record player once its
> running, something very subtle"

**Shape.** A small pool of musical glyphs drifting up and away from the hero
deck's platter while a record plays. Slow, low-contrast, few.

**Rules, all of which come from something already learned on this project:**

- **Only while `DECK.PLAYING`.** Not during LOADING — the record is still in
  the air.
- **Only when the hero is on screen.** This is **D45**'s lesson, and it would
  be embarrassing to repeat it one stage later: the hero deck used to run its
  whole drop behind the sheet. Notes must not emit behind the sheet either,
  and must stop when the hero scrolls away.
- **Nothing at all under `prefers-reduced-motion`.** Drifting particles are
  exactly what that setting is for.
- **A hard cap of about 4 concurrent glyphs**, recycled from a pool rather
  than created and destroyed. Creating DOM per note is how this kind of
  effect quietly becomes the most expensive thing on the page.

**Colour: the track's wax hue** — `var(--wax-N)` from `cardHueFor(track.id)`,
the same value already driving the crate spine, the deck label and the dock
artwork. **DECIDED by the owner, against my recommendation of neutral grey.**

My objection was that the skyline canvas is *also* per-song coloured, so two
tinted systems would fight in one hero. §4's answer removes it: the skyline is
being confined to a lower band at 15–20% lit, and the notes rise from the
platter, so they occupy different parts of the screen. The two decisions
happen to make each other work — worth noting, because if §4 is ever reverted
to a full-height matrix, the notes should go grey with it.

**Implementation.** Pooled absolutely-positioned spans driven by GSAP, which
is already loaded and already drives the deck. Not a new canvas (another
compositor layer) and not drawn into the skyline canvas (that couples two
unrelated features, and the skyline is per-song-coloured).

**The risk, stated plainly.** Stage 12.1 measured the deck at **~402 frames
per 6.7s — a clean 60Hz with zero dropped frames at 4× CPU throttle, and
nothing spare.** Notes are additive load on a hero that also runs the skyline
and the deck. So: build it, then run `perf-trace.mjs` at 4× throttle with
notes on and off. **If the frame count moves, the notes lose** — they are a
flourish, and the deck is the product.

---

## 6. The mini-player — the agreed model

The owner's description, 2026-11-30, against what the code already does:

| Piece | Owner's words | Status |
|---|---|---|
| The sheet | "the bottom window is going to be the mini-player… what song is currently playing and also what songs are queued in order" | half built — meta ships, the queue list is 13.1 |
| The crate | "the search box is only going to open the crate to look up songs and add them to the queue" | built as lookup; queueing is 13.1 |
| Platter at rest | "static when the song is paused or nothing has been played, then it will start spinning once the song is selected" | **already built** |
| Pitch → speed | "the record would start spinning faster when the pitch increments or go slower when it decays" | **already built** |
| Transport | "skip or go back to the beginning of the track" | new — §6.3 |

### 6.1 Two of these already exist, and one is subtler than it looks

**Platter at rest.** Selecting a track runs the drop choreography and calls
`startAudio()` at needle contact, so selection *is* playback; `handleTransport`
on PLAYING calls `spinDown()`, which ramps the spin tween to `timeScale 0`.
Static when paused or empty, spinning once selected — exactly as described,
today, on both decks.

**Pitch → platter speed.** `turntable.jsx:902` is
`setSpin(1 + pitch / 100, PITCH_DRAG_SECONDS, "power2.out")`, and the audio
**rides the platter** rather than the reverse: `setSpin`'s `onUpdate` calls
`audio.followSpin(tween.timeScale())`. That ordering is the whole reason it
feels mechanical instead of like two things being set to the same number from
outside.

**12.5's extraction must not invert it.** B49 and B50 both lived in this exact
path — a rate mistaken for a duration, and a stale position re-applied. The
fader component gets the Draggable and the geometry; `turntable.jsx` keeps
every decision about what a pitch change *means*.

### 6.2 The crate is a browse-and-play library — CONFIRMED

Resolved by the owner, 2026-11-30, against my misreading of the previous
message:

> no so the crate is a browse and play library, i was talking about the box
> below to use as a miniplayer when you can visualize your songs in queue and
> whats currently playing

So "the search box is only going to open the crate" was never about *limiting*
the crate to queueing. It was describing a division of labour:

| Surface | Job |
|---|---|
| **The crate** | browse and play — dig, tap a row, the record changes |
| **The sheet (the mini-player)** | see what is on and what is queued, in order |

Last turn's split therefore stands unchanged: **tap the row plays now, the `+`
appends.** The `role="listbox"` → grid re-pattern in §7 stays on the critical
path, because the `+` lives in the crate row.

**What "play now" does to a live queue — DECIDED: insert after the current
position and jump to it.** The queue survives, playback resumes down the list
once the interrupting record ends, and a mis-tap costs one record rather than
a list someone spent a minute building.

```
BEFORE                tap "Redbone"      AFTER
1 Teardrop                               1 Teardrop
2 Midnight  ◀ playing     ──▶            2 Midnight
3 Nightcall                              3 Redbone   ◀ playing now
4 Flashing                               4 Nightcall  ◀ resumes here
5 Oblivion                               5 Flashing
                                         6 Oblivion
```

Rejected: *replace the queue* (one rule, but it destroys the list) and
*append and play from the end* (now-playing sitting at the bottom of its own
list, and the tapped record never playing again in order).

### 6.3 Transport — measured before deciding

`dock-transport-space.mjs`, iPhone 15 Pro:

```
dock         369 x 66px   (flex, padding 0 8px, gap 8px)
open button  299px  = art 42 + meta 241
transport    44 x 44

title "Everybody Wants To Rule The World (Remastered)"
      box 241px / ink 358px -> already CLIPPED today

+1 control (play + next)         meta 241 -> 189px
+2 controls (prev + play + next) meta 241 -> 137px
```

**Recommendation: the dock gets play + next. The sheet owns the full set.**

137px of title on a 393px screen is about fifteen characters — and the dock's
whole job is telling you what is on. 189px keeps it readable. This is also the
convention every phone player landed on independently (art, title, play, next
in the bar; everything else one tap deeper), which is weak evidence on its own
but is at least evidence that the squeeze is real and not mine.

**"Back to the beginning" vs "previous track" — CONFIRMED: one smart button,**
with the standard rule: **restart if more than ~2s has elapsed, otherwise go
to the previous track.** 2s rather than the usual 3s because these are 29-second
previews — 3s is a tenth of the track. `turntable-audio.getElapsed()` already
reports position from the AudioContext clock, so the threshold is readable
without new plumbing.

### 6.4 `+` is silent until play is pressed — DECIDED

> yes the very first + does not make a sound until play button has been hit

So the exception I recommended is **rejected**: `+` never starts playback, not
even on a deck that has never held a record. `+` is one thing only — it puts a
record in the queue.

That leaves the objection I raised standing, and it has to be answered
visually instead of audibly, or the first `+` on a fresh page load is
indistinguishable from a dead button. Three pieces of feedback, none of them
sound:

1. The `+` flips to a check for ~900ms (already agreed).
2. **The dock appears**, in a stopped state, showing the first queued track
   and a ready play button. Today the dock only appears once a track is
   loaded; it will need to appear on a non-empty queue too.
3. The dock's play button then starts the queue from `index 0`.

So the state "a queue exists, nothing has played" becomes real and needs
designing — it does not exist today. The deck stays static through all of it,
which is consistent with §6.1: the platter spins when a record is *selected*,
and queueing does not select.

---

## 7. Stage 13.1 — the queue

### The model

`player-state.js` grows from `{ track, sheetOpen }` to:

```
queue      []        ordered tracks
index      -1        position within it; -1 means NOTHING SELECTED YET
sheetOpen  false
track                DERIVED: index >= 0 ? queue[index] : null
```

`track` stays a derived read so every existing consumer — the deck's `track`
prop, the dock, the sheet's meta — keeps working untouched. The whole drop
choreography already keys off `track.id` changing, so advancing the index
drops the next record with no new animation code.

**`index` starts at −1, and that is a direct consequence of §6.4.** The
obvious model is `index: 0`, and it would be wrong: `track` is derived from
the queue, `turntable.jsx`'s `useGSAP` effect fires on `track.id` changing,
and that effect calls `startAudio()` at needle contact. So with `index: 0`
the first `+` would set `track`, drop the record and **play it** — exactly the
behaviour the owner just ruled out. `−1` keeps "there is a queue" and "a
record is on the deck" as separate facts, and pressing play is what moves
`index` from −1 to 0.

This is the kind of thing worth writing down before coding rather than
discovering: the auto-play is not in the queue code at all, it is in a GSAP
effect two components away.

Actions: `enqueue`, `playNow`, `next`, `previous`, `removeAt`, `clear`.

**At the end of the queue**, the advance stops rather than looping: the deck
lands in `STOPPED_LOADED` on the last track, which is what it already does
today when a preview ends. Stated as a default, not asked — looping 29-second
previews forever on a portfolio is a worse failure than stopping.

### Who advances

The deck already publishes the signal. `turntable.jsx` line 288 subscribes to
`audio.onEnded()` and sets `DECK.STOPPED_LOADED`, so the edge
**PLAYING → STOPPED_LOADED** means "the preview finished on its own" —
distinct from PAUSED, which is a transport press.

One subscriber, in one place, advances the index on that edge. **Not the
deck**: `turntable.jsx` must not learn what a queue is, or the single-writer
discipline that has held since Stage 7b starts to erode.

### What a crate tap means — DECIDED by the owner

> we might need to add an extra button like three dots which would give the
> chance to add to queue or maybe like a circle with a check selected that
> when you press it it add to the queue on the right side of the song track,
> when you tap on the song it changes automatically

So, settled, and the opposite of the earlier recommendation:

| Gesture | Action |
|---|---|
| **Tap the row** | **play now** — swaps the record immediately |
| **Tap the control on the right** | **append to queue**, nothing else changes |

This is better than the append-by-default it replaces, for a reason worth
writing down: it makes both actions *explicit and visible*. The alternative
hid "play now" behind a long-press, which is undiscoverable and on a phone
competes with the OS text-selection and context-menu timers. Two visible
targets beat one visible target and one secret one.

The accepted cost: a mis-tap while something is playing kills the current
record. These are 29-second previews, so the cost of being wrong is small —
not worth a confirmation step.

### The control itself — measured before designing

`crate-row-space.mjs`, iPhone 15 Pro, 393×659:

```
crate list width  361px
row               355 x 60px   (min-height 58, padding 10/14/10/18, gap 12)
grid columns      40px  253px  6px      sleeve | meta | cue

titles as drawn today
  fits     253px column /  98px of text  "Midnight City"
  fits     253px column /  65px of text  "Redbone"
  CLIPPED  253px column / 368px of text  "Everybody Wants To Rule The World (Remastered)"

cost to the title column
  44px button + 12px gap -> 253 -> 197px  (-22.1%)  titles newly clipped: 0/3
```

**Space is not the problem.** A full 44px target leaves 197px for a title
that typically needs 65–98px. Long titles already ellipsise today, so nothing
changes in kind. (First pass of this script reported "2 of 3 newly clipped"
by reading `scrollWidth` — which equals the box width whenever text fits,
because the title is a stretched flex child. It now measures the ink with a
`Range`.)

**Of the owner's two sketches, the circle wins.** Three dots means a menu:
two taps and a popover, for one action. And the popover has nowhere to live —
the crate bin is `overflow: hidden` to clip its chipboard texture (there is a
comment in `main.scss` saying a sideways pull gets cropped), so a row-anchored
menu either clips or needs its own portal. A menu is worth it at three
actions, not at one.

**But a `+` that flips to a check, not a check that stays lit.** A persistent
check is *state*, and state has to answer "is this track in the queue?" —
which stops being true the moment the track plays and leaves the queue, or
the moment someone queues the same track twice. Keeping it honest means every
crate row subscribes to queue membership, so each queue mutation re-renders
the whole result list. A `+` that becomes a check for ~900ms and returns is an
*action confirmation*: no subscription, no "already queued" rule to explain,
and queueing something twice is just allowed.

### The part that is actually expensive: the row's semantics

Read from the live DOM, not from the JSX:

```
input   role="combobox"   aria-activedescendant present: true
list    <ul role="listbox">
li      role="presentation"
row     <button role="option">
```

The row **is** the option. A second control cannot simply go inside it, and
the reason is measured rather than quoted from a spec — the first guess here
("nested buttons are a parse error") was wrong:

- Chrome **keeps** a button nested inside a button, via both the fragment
  parser and `appendChild` (React's path).
- What it actually does is fire **both** handlers, inner then outer: *queue,
  then play*. Every add-to-queue would also switch the record.
- `stopPropagation` fixes that one. It does not fix `role="option"` holding a
  focusable descendant — `aria-activedescendant` addresses the option itself,
  so the inner button is invisible to the documented keyboard model.

So the control has to be a **sibling** of the row, and a `role="listbox"` may
not contain one of those either. **The widget's ARIA pattern has to change**,
and `record-crate.jsx` is shipped desktop code.

The dock already solved the same problem, and the comment in
`player-dock.jsx` says so: its transport button is a **sibling** of the
open-the-sheet button, not a child, precisely because nesting them would be
invalid. That shape works there because the dock is a plain flex row with no
ARIA pattern to honour. The crate has one.

**Recommendation: combobox with a *grid* popup** — the standard ARIA answer to
"rows with per-row actions", and already an APG pattern:

```
<ul role="grid">
  <li role="row">
    <span role="gridcell"><button> sleeve · title · artist </button></span>
    <span role="gridcell"><button aria-label="Add to queue">+</button></span>
  </li>
```

Up/Down still move between rows, Left/Right move between the two cells,
`aria-activedescendant` still points at one id, and the input keeps
`role="combobox"`. One tab stop, as today — not 2N.

The alternative, if that rewrite looks too expensive to put inside Stage 13.1:
**keep the listbox exactly as it is and queue only from the sheet.** Cheaper,
and it costs the thing the owner actually asked for — building a queue up
front while digging. Noted, not recommended.

**This moves 13.1's risk from the data model to the crate.** The queue store
is straightforward; re-patterning a live combobox that both themes and both
input modes depend on is the part that can regress, so it gets its own step
and its own before/after run of `record-crate.spec.js` (4 tests) plus the
keyboard path.

### Where it lives, and what can be done to it

The sheet, below the track meta — the space that is currently empty and that
I previously said should not hold a tracklist "because it implies a queue
this player does not have". With a queue, it does.

**Editing — DECIDED: remove only, one `✕` per row. No drag-to-reorder.**

```
UP NEXT
──────────────────────────────
▣  Nightcall               ✕
   Kavinsky
──────────────────────────────
▣  Flashing Lights         ✕
   Kanye West
──────────────────────────────
```

The reason is the one this stage has spent its whole life on: a vertical drag
inside a vertically-dragged sheet is **D44 again**, and it would be the third
claimant on the same gesture after the sheet's pull and the platter's scratch.
A row `✕` is a tap, and a tap has no axis to fight over.

It also means the queue list needs **no gesture code at all** — it is a list
of rows with a button each, which is a far cheaper thing to get right than
reorder-with-inertia inside a scroll container inside a draggable sheet.

Rejected: a read-only list, which would make a mis-tapped `+` unfixable
except by clearing everything.

### 13.1 in order

| Step | What | Risk |
|---|---|---|
| 1 | `player-state` grows `queue`/`index`, `track` derived. No UI. | low — existing consumers untouched |
| 2 | One subscriber advances on PLAYING → STOPPED_LOADED | low, but it is the only new writer |
| 3 | The queue list in the sheet, below the meta | low |
| 4 | **Crate re-patterned listbox → grid**, no queue button yet | **the real risk; ships separately** |
| 5 | The per-row `+` control, `+` → check → `+` | low once step 4 holds |
| 6 | Transport: `next` in the dock, `prev`/`next` + restart in the sheet | low; the dock's sibling-button shape already exists |

Step 4 landing on its own, with no new feature attached, is the same
discipline as 12.5's step 1: if desktop regresses, the cause is unambiguous.

Steps 1–3 and 6 are a working queue with no crate changes at all. That is the
fallback if step 4 turns out to be a bigger job than it looks: you could queue
from the sheet and skip through it, just not build one while digging.

### The one thing to prove on a device

**iOS autoplay.** Advancing starts a new `AudioBufferSourceNode` with **no
user gesture**. It should work, because the AudioContext was unlocked by the
first tap and stays running — but "should" is doing a lot of work there, and
this is exactly the class of thing that works in Chromium and not on an
iPhone. First thing to check in the device pass.

---

## 8. Stage 13.2 — sessions

Mostly already built, which is worth knowing before designing anything:

- `lib/telemetry.js` already beacons `/api/events/play` and
  `/api/events/search-click`, fire-and-forget.
- `server/db.js` already stores them.
- **Stage 9.1** built an owner dashboard at `/admin` — on an unmerged branch
  (`stage9-owner-dashboard`), still needing `ADMIN_KEY` set on Railway.

So this is "add a session id and group by it", not new infrastructure:

1. A session id generated per page load, held in `sessionStorage`, sent with
   every beacon.
2. The queue makes it meaningful — a session becomes an ordered list of what
   someone actually played, not scattered rows.
3. Surface it on the existing `/admin` page.

**Read `stage9-owner-dashboard` before designing the schema.** It may already
have fields this would duplicate.

**Privacy, decided now rather than later:** a session id is a random value in
`sessionStorage` that dies with the tab. No cookie, no fingerprint, no
cross-session linking, nothing that identifies a person. The question being
answered is "what does a visit sound like", not "who was this".

---

## 9. What would make me change this plan

- **If the resize alone fixes the hero**, §4 and §5 are optional. Do §3 first
  and look at it before committing to the rest.
- **If the notes cost frames**, they are cut. Stated in §5 and meant.
- **If iOS Safari fails the device pass**, everything after 12.7 waits. There
  is no point queueing tracks on a player that does not run on the owner's
  own phone.

---

## 10. Decisions log

Everything that was open is now answered. Dated 2026-11-30.

| | Question | Decision |
|---|---|---|
| 1 | Crate tap: append or interrupt? | **Interrupt** — tap plays now, a per-row `+` appends |
| 2 | The per-row control's shape | **Circle `+` → check → `+`**, not a menu, not persistent state |
| 3 | Play-now against a live queue | **Insert after current, jump to it** |
| 4 | Queue list editing | **Remove only, one `✕` per row.** No reorder |
| 5 | Does `+` ever start playback? | **No.** Silent until play is pressed |
| 6 | End of queue | **Stop**, don't loop (my default, not asked) |
| 7 | Dock transport | **play + next.** Full set in the sheet |
| 8 | Back control | **One smart button** — restart if >2s elapsed, else previous |
| 9 | Notes colour | **The track's wax hue** (against my recommendation — see §5) |
| 10 | Hero resize | **The full measured table** in §3 |
| 11 | The skyline while playing | **Tone to 15–20% lit**, lower ceiling + thinner grid |
| 12 | Sequencing | **Merge first, then the queue** |
| 13 | Plinth keeps a fader on phones? | **No** — removed on touch UI, desktop unchanged |
| 14 | Does a crate pick open the sheet? | **No** — it loads the deck and raises the dock; the sheet opens only on a deliberate tap |
| 15 | Pitch bend or latch? (D41) | **Bend** — springs back to 0 in 0.4s. Double-tap-to-reset is **cut**, not deferred |

Two of these went against my recommendation (3 was mine, 9 was not), and one
of mine was simply wrong (`+` starting an empty deck, §6.4).

**14 was added mid-stage, on 2026-12-13, and it reverses Stage 12.3.** The
owner's report: *"whenever we select a song we totally skip the animation of
the record player and instead we go to the menu with the turntable and the
pitch fader. I think it would be better to only open the now playing tab when
we select on it and allow the user to keep scrolling thru the site."*

Both halves were the same cause — `sections/home.jsx` called `openSheet()` on
every pick:

- **The drop was skipped, not shown.** The sheet rises in 620ms over the hero,
  and `hero-deck-preview.jsx` deliberately defers its drop while covered. That
  deferral is itself a fix (the owner's earlier "popping" report), so the two
  fixes were cancelling each other: covering the hero was the only reason the
  drop had to be deferred, and deferring it was the only reason a pick looked
  like a jump-cut to a control panel.
- **It hijacked the visit.** A pick means "play this", not "take me to the
  player". An `aria-modal` dialog stops the scroll dead.

12.3's original justification was sound *at the time*: the deck lived only
inside the sheet, so a pick that left the sheet shut played the whole
choreography offscreen. **12.4's hero deck removed that justification** by
giving the drop somewhere visible to land. The `openSheet()` call outlived its
reason by one stage.

### Still genuinely undecided

Nothing blocking. Two things deliberately left to be decided **on the real
thing** rather than on paper:

- ~~**Pitch bend vs latch** (D41, §2 step 4)~~ — **decided 2026-12-13: a bend.**
  Re-asked on the real phone once the strip existed, exactly as planned; the
  owner kept the bend even with 3× the travel. Double-tap-to-reset is cut.
- **Whether the notes survive** (§5) — they are cut if `perf-trace.mjs` at 4×
  throttle shows frame loss.
