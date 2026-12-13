# Design Review — diegodamian.com

**Captured:** 2026-08-08 · **Build:** commit `ba70f10` · **Screenshots:** `design-review/screenshots/`

This document is written to be **self-contained**. It can be pasted into a chat that
has no access to this repository. Screenshots are separate image files in
`screenshots/` — attach the relevant ones alongside it.

> **Scope:** this file covers *design* — what's wrong and what should change. For
> project state and the changelog, see [`STATUS.md`](./STATUS.md). For **order of
> work**, see [`ROADMAP.md`](./ROADMAP.md).
>
> **§8 (open questions) is now answered and §9 (sequencing) is superseded** —
> `ROADMAP.md` is authoritative for both.
>
> **§1 is also dated, not current** (caught 2026-08-17, not fixed here — a full
> rewrite of the site snapshot is a bigger task than this pass): it still describes
> the turntable as inert with nothing playing, true when this file was captured
> (2026-08-08) but not since Stage 1. Multiple sections it describes have also been
> substantially rebuilt since (`#my-taste` is no longer "records as vinyl," Experience
> is a pinned filmstrip, not the original timeline). For the CURRENT site state, use
> `ROADMAP.md` §0 — kept live, not a point-in-time capture. §2–7's individual bug/
> problem entries are still each individually dated and marked FIXED/superseded where
> applicable, so those stay reliable read one at a time; it's §1's own single "here's
> what the site is today" framing that no longer holds as a whole.

---

## 1. What the site is

A single-page React portfolio for Diego Damian, a software engineer (Rutgers CS,
minor in Music Technology). The organising idea is **"welcome to my playground"**,
expressed as a working turntable in the hero: search a record crate for any song,
drop it on the platter, and a 30-second preview plays.

**Current reality:** the turntable is built and looks excellent, but it is inert.
The audio engine, drop animation, platter spin, and scratch interaction are all
unbuilt. Searching returns results and places artwork on a motionless disc. Nothing
plays.

### Page structure

One scrolling page, six anchored sections (Stage 3 Task 4 split the old
`#about` — portrait/name/bio/facts, then a separate `#timeline` — work
history — see `STATUS.md`):

| Anchor | Contents |
|---|---|
| `#home` | Turntable hero + record-crate search input |
| `#about` | Calm intro card: portrait, name, one-line bio, fact chips |
| `#timeline` | Full-bleed scroll-revealed work-experience panels (formerly lived at `#about`) |
| `#my-taste` | Diego's top Spotify tracks and artists (read-only, server-cached) |
| `#projects` | Expandable project list |
| `#connect` | Contact form (now working, sends via Resend) |

### Stack and constraints

- **React 18** + **Vite 6**, plain **SCSS** (one 1,980-line `main.scss`), no CSS framework
- **GSAP 3.15** with `ScrollTrigger`, `SplitText`, `Draggable`, `InertiaPlugin` — all
  registered, but only SplitText is currently used (in the intro animation)
- Theming via CSS custom properties on `:root` / `[data-theme="light"]`
- **No** 3D libraries. React Three Fiber was explored for an earlier concept and
  deliberately abandoned; nothing from that era is installed.
- Express backend on Railway, Cloudflare in front. Frontend is a static SPA served
  by Caddy.
- `@react-spring/web` and `@use-gesture/react` are still installed but **orphaned** —
  they powered a superseded "orb navigation" hero and nothing imports them.

**Practical implication for any design proposal:** GSAP is already paid for in the
bundle and is the natural tool for new motion work. Adding a second animation
library needs to justify its weight. The JS bundle is currently 410.99 kB (150.32 kB
gzipped).

### Design tokens (from `client/src/styles/main.scss`)

```
Dark theme (default)          Light theme
--bg-color        #0a0e1a     #f6f7fb
--text-color      #eef1f8     #0d1220
--secondary-text  #9aa3bd     #454e68
--accent          #6f9bff     #1f3fae
--bg-inverted     #f6f7fb     #0a0e1a     ← flips with theme
--text-inverted   #0d1220     #eef1f8     ← flips with theme
```

Plus a fixed "roasted maple" palette for the record crate (`--crate-maple-*`,
around `#c08c4e`) that deliberately stays the same warm wood in both themes.

Typeface throughout is **Avenir Next**.

> **Update, Stage 10 (2026-09-01):** this was never actually a self-hosted choice —
> see **D33** below. Sitewide typeface is now self-hosted Poppins (400/600);
> `#my-taste`'s Anton/Oswald/Space Mono are unaffected.

---

## 2. Screenshot index

| File | Shows |
|---|---|
| `home-desktop.png` | Turntable hero, 1440px |
| `home-mobile.png` | Turntable hero, 390px |
| `home-light.png` | Hero in light theme |
| `00-loading-desktop.png` | Intro animation mid-sequence ("be different" typewriter) |
| `projects-desktop.png` | Slideshow band + project list |
| `projects-mobile.png` | Same, 390px |
| `my-taste-desktop.png` | Spotify section with live data |
| `my-taste-mobile.png` | Same, 390px |
| `about-desktop.png` | Bio + work experience |
| `about-light.png` | **Same section, light theme — shows the contrast bug inverted** |
| `about-mobile.png` | Same, 390px (5,658px tall) |
| `connect-desktop.png` | Contact form |
| `connect-mobile.png` | Same, 390px |

**Stage 1 Task 4 set** (2026-08-11). Colourway and amber shots have the platter pinned to
0° so the sheen and the translucency glow — both gradients in the *record's* frame — land
in the same place in every capture.

| File | Shows |
|---|---|
| `t4-deck-light-BEFORE.png` / `t4-deck-light-AFTER.png` | The D3b fix. Plinth vs page 11.7 → 28.5 L\* |
| `t4-amber-BEFORE-dark.png` / `t4-amber-AFTER-dark.png` | Chocolate brown → translucent amber |
| `t4-colorway-{1..5}-{dark,light}.png` | All five pressings against the new plinth |
| `t4-button-{EMPTY,PLAYING,PAUSED}-{dark,light}.png` | Transport button in each state |
| `t4-deck-1440-dark.png` / `t4-deck-480-dark.png` | Button proportion at both size tiers (44px / 36px) |

**Stage 1 Task 5 set** (2026-08-12).

| File | Shows |
|---|---|
| `t5-deck-dark.png` / `t5-deck-light.png` | The deck after the gradient split — button dome now lit from above in BOTH themes |
| `t5-button-dark.png` / `t5-button-light.png` | Transport button close-up, same |
| `t5-deck-theme-dark.png` / `t5-deck-theme-light.png` | Theme endpoints, deck only |

**Stage 7.1 — the hero skyline spectrum** *(2026-08-25)*. All captured while a
track is playing, since the background is invisible otherwise. Each palette
filename names the two adjacent ring entries in the gradient — the base hue at
the columns' feet, the peak hue at their tips:

| File | Shows |
|---|---|
| `stage7-1-wave-travel-{0..4}.png` | Five frames two seconds apart with the bar heights **frozen**, so colour is the only variable. The band visibly crosses the skyline; ring position runs 2.012 → 0.009 |
| `stage7-1-skyline-{dark,light}-{0..6}-{base}-{peak}.png` | All seven palette positions in both themes, 14 files |
| `stage7-1-skyline-mobile-{dark,light}.png` | 390×844 — 20 columns, ceiling 0.839 |
| `stage7-1-skyline-reduced-{dark,light}.png` | `prefers-reduced-motion` — one static frame, wave sampled at t=0 |

**Stage 7.2 — light theme, banding, tips** *(2026-08-25)*.

> **Read the 7.1 set above for the palette ring and the wave only.** Those two are
> unchanged and its 14 palette frames are still the reference for what each hue
> pair looks like. Everything else in them is one stage out of date: the tips are
> the old 3px flat slab, the safe-zone mask is the seven-tread staircase at
> 0.80/0.78/0.55, and the **light-theme frames in particular** show the pale wash
> that D27 exists to fix. They were kept rather than reshot because the hues are
> what they are there for.

| File | Shows |
|---|---|
| `stage7-2-hero-{dark,light}.png` | The hero at 1440×900. Light theme is the one to look at — the columns are coloured objects over their whole length now, with paper between them |
| `stage7-2-tips-{dark,light}.png` | The bar tips close up. The cap is a 14px falloff, not a 3px slab, so there is no hard line where it meets the body |
| `stage7-2-copy-mask-{dark,light}.png` | The band the merged copy zone covers — the case that was a 400px white fog band when the headline's and tagline's zones compounded to 0.956 |
| `stage7-2-zoom8x-{dark,light}.png` | Two bars at 8× nearest neighbour, which is where the contouring was. Smooth ramp plus fine dither grain; the grain is a device-pixel dither and is not visible at 1× |
| `stage7-2-mobile-390-{dark,light}.png` | 390×844 — 20 columns, both zones at the right per-theme strength |

> The Stage 7 rebuild's own `stage7-skyline-*.png` set was **deleted** rather
> than kept: it predates the electric palette and the raised ceiling, so every
> frame in it shows colours and a column height that no longer occur. The
> `stage7c-*.png` / `stage7d-*.png` fluid captures are still here and still show
> **code that no longer exists** — read those alongside the superseded STATUS
> entries, not as a picture of the site.

A fixed navbar overlays these captures wherever it happened to sit during scroll.
That is a screenshot artifact, not a layout bug — but see finding **B3**, which is
a real bug in the same area.

---

## 3. The core diagnosis

**The hero and everything below it are two different websites.**

The turntable is a bespoke, *material* design — a real object with weight, surface,
shadow, and correct mechanical geometry. The tonearm angle was computed with the
law of cosines; the strobe ring was rebuilt to fix a moiré artifact.

One screen down, the site becomes a conventional 2020-era portfolio template:
centered headings, an auto-rotating image, a row of cards. The two halves share a
color palette and nothing else — no shared sense of material, depth, or physicality.

A visitor reads this as *"the impressive part is a demo, the rest is filler."* That
costs more than any single unfinished animation.

**This is the central design question to resolve before anything else gets built.**

---

## 4. Bugs — fixable now, no design decisions required

### B1 — "Work Experience" heading is invisible in *both* themes — **FIXED 2026-08-08**

> Fixed by `.work-title { color: var(--text-inverted); }`. Measured from the rendered
> DOM: **17.44:1 dark / 17.03:1 light**, against a 3:1 requirement for large text.
> Full audit and the B2 fix below.

`.work-experience` sets `background-color: var(--bg-inverted)`, but `.work-title`
sets `color: var(--text-color)`. Both tokens flip together with the theme, so the
text always lands on a background of near-identical lightness:

- Dark theme: `#eef1f8` on `#f6f7fb` → contrast ratio **≈1.04:1**
- Light theme: `#0d1220` on `#0a0e1a` → contrast ratio **≈1.02:1**

WCAG AA requires 3:1 for large text. Visible in both `about-desktop.png` and
`about-light.png` as a ghost.

**Fix:** `.work-title { color: var(--text-inverted); }` — one line.

`.project-slideshow-section` already pairs `--bg-inverted` with `--text-inverted`
correctly, so this is an oversight rather than a pattern.

### B2 — Timeline date text has the same root cause — **FIXED 2026-08-08**

> **Correction:** this originally named `.timeline-content` as the culprit. That was
> wrong — `.timeline-content` sets only `text-align` and correctly *inherits*
> `--text-inverted`. The offender is **`.date`**. The original reading came from a
> `grep -A10` that ran past the block and caught the following rule.

`.date` used `--secondary-text` on the inverted background: **2.35:1 dark / 2.33:1
light**, against 4.5:1 for body text. Same root cause as B1 — the background inverts
but the text token doesn't follow.

**Fix:** added a `--secondary-text-inverted` token, defined in both themes as the
opposite theme's `--secondary-text`, completing the inverted trio alongside
`--bg-inverted` / `--text-inverted`. Result: **7.71:1 dark / 7.65:1 light.**

Chosen over the alternative (`--text-inverted` at reduced opacity) because opacity
composites differently against a light vs dark backdrop, so one alpha yields
**asymmetric contrast between themes** — 0.65 gives 5.68:1 dark but 7.52:1 light. The
explicit token lands at 7.71 / 7.65, near-identical in both.

### The full `--bg-inverted` audit

Every rule setting `--bg-inverted`, and every text/border colour beneath it:

| Selector | Colour source | Verdict |
|---|---|---|
| `.work-experience` | `--bg-inverted` bg + `--text-inverted` | ✅ already correct |
| `.work-title` | ~~`--text-color`~~ → `--text-inverted` | **B1, fixed** |
| `.date` | ~~`--secondary-text`~~ → `--secondary-text-inverted` | **B2, fixed** |
| `.timeline-container`, `.timeline`, `.timeline-item` | no colour → inherits | ✅ |
| `.timeline-content` | `text-align` only → inherits `--text-inverted` | ✅ |
| `.timeline-content h3` / `p` | no colour → inherits | ✅ |
| `.timeline-image` | `border-radius` only, no colour | ✅ n/a |

**The audit surface is now a single region.** `.project-slideshow-section` was the only
other `--bg-inverted` rule and Task 2 deleted it, so `.work-experience` is the sole
inverted band and is now the reference pattern. No borders, links, or hover states
exist inside it, and `.date` is used nowhere else in the app.

**One note, not a contrast bug:** `.timeline-logo` sets a fixed `background: #fff`.
In dark theme that white card sits on the `#f6f7fb` inverted band — nearly the same
lightness, so the Capgemini and GlobalLogic cards lose their edge and read as floating
logos. That's a *decorative* boundary rather than text contrast, and resolving it means
choosing a card treatment, so it belongs with the Stage 3 design-system work as part
of **D5** — not here.

### B3 — Nav links scroll their own target under the navbar — **FIXED 2026-08-10**

`scrollToSection()` called `element.scrollIntoView()` with no offset, while the navbar
is `position: fixed`. Every section's top edge landed flush at the viewport top, i.e.
*behind* the bar. Worst case was `#my-taste`: its "My Spotify Journey" heading and
profile photo were scrolled entirely out of sight, so clicking "My Taste" dropped the
visitor mid-section onto the "My Favorite Tracks" subheading, above a row of
half-sliced artist photos. See `screenshots/b3-nav-offset-before.png` vs
`b3-nav-offset-after.png`.

The navbar is taller than the "roughly 100px" this finding originally estimated, and
its height is **content-driven** — 40px of vertical padding plus the `.logo` `h1`'s
line box and default margins — so it changes at the two breakpoints where `.logo`'s
font-size drops. Measured: **143.44px** at ≥769px, **118.56px** at 768px, **105.16px**
at 480px.

**Fixed with `scroll-margin-top`, not a JS offset.** One token, one rule:

```scss
:root { --navbar-height: 144px; --scroll-offset: calc(var(--navbar-height) + 24px); }
@media (max-width: 768px) { :root { --navbar-height: 120px; } }
@media only screen and (max-width: 480px) { :root { --navbar-height: 108px; } }

.content > section { scroll-margin-top: var(--scroll-offset); }
```

CSS was preferred over `offsetTop - navbarHeight` because it is honoured by *every*
route into a section — `scrollIntoView()`, a cold load on `/#about`, the `<Navigate>`
redirect routes, back/forward, find-in-page — rather than only the one code path that
remembers to subtract.

Measured after, at all four widths. Every section's top edge now clears the navbar's
bottom edge by a consistent **~25px**:

| Width | navbar | section top lands at | clearance |
|---|---|---|---|
| 1440 / 1024 | 143.44px | 168px | 24.6px |
| 768 | 118.56px | 144px | 25.4px |
| 480 | 105.16px | 132px | 26.8px |

`#home` is unaffected: it sits at document top, so the offset clamps to 0 and the hero
still starts flush with no gap above it (verified, `scrollY = 0`).

> **Known coupling.** `--navbar-height` is a *measured* constant, not a derived one —
> `.navbar` has no explicit height, so nothing forces the two to agree. The `.logo`
> font-size rules carry comments pointing back at the token. The durable fix is
> `.navbar { height: var(--navbar-height) }`, deliberately deferred: restyling the
> navbar was out of scope here and it belongs with **B4** / Stage 3.

### B3b — Direct hash landings missed by ~811px — **FIXED 2026-08-10**

Found while verifying B3 on the `use-hash-scroll.js` path, and **pre-existing**, not
introduced by the B3 fix — the same 811px miss is measurable on the code before it
(`/#about` landed at `y=3027` where 3838 was correct; after B3, `y=2859` where 3670
was correct — an identical shortfall, just shifted by the new offset).

**Cause:** `useHashScroll` scrolled once, one animation frame after mount. But
`#my-taste` renders its Spotify content asynchronously and **grows from 875px to
1686px** when the data resolves ~300ms later, pushing `#about` and `#connect` down by
811px. The scroll had already committed to the pre-data layout.

This mattered because it was the *Spotify OAuth callback's* own return path: `/about`,
`/project` and `/contact` all `<Navigate>` to a hash, and all three inherited the race.

**Fix:** re-issue the scroll on a `ResizeObserver` of `document.body` for a bounded
2s window after the hash changes. The correction lands while the first smooth scroll
is still animating, so it reads as one continuous movement. A `wheel` / `touchstart` /
`keydown` cancels it, so the page never fights a visitor who scrolls themselves —
and because a wheel gesture does *not* reliably abort an in-flight smooth scroll
(measured: scrolled up 400px, page glided straight back to the target), the handler
also pins the page with `scrollTo({ top: scrollY, behavior: "instant" })`.

All eight paths now land at exactly the token offset — see the B3 table.

### B3c — Nav clicks never update the URL — **FIXED 2026-08-10**

`handleNavClick` called `e.preventDefault()` and then scrolled, so the address bar
stayed at `/` no matter which section you were on. Sections couldn't be linked or
shared, and no nav item could be marked `aria-current`.

**Chose `replaceState` over `pushState`.** `pushState` would make Back walk backwards
through sections, which sounds like orientation but on a five-section one-pager means a
visitor who clicked through everything needs **five Back presses to leave the site** —
history trapping. `replaceState` delivers the actual goal (a copyable link straight to
`#projects`) while Back keeps meaning "leave", which is what a visitor expects here.
Verified: four nav clicks add **0** history entries.

It also removes the double-scroll risk by construction. Raw `history.replaceState`
never notifies react-router, so `location.hash` doesn't change, so `useHashScroll`
cannot re-fire on top of the scroll already running. Measured **0 scroll-direction
reversals** on a nav click, i.e. one continuous movement.

`aria-current="page"` now marks the active item, seeded from the URL so a shared link
arrives with the right item highlighted, and synced on `hashchange` so back/forward
keep it accurate.

> **Known limitation:** this tracks *navigation*, not scroll position — the highlight
> does not follow you as you scroll past sections. A true scroll-spy needs
> `ScrollTrigger`, which arrives in Stage 2.

### B4 — Mobile navigation — **FIXED 2026-08-10**

> **Correction to the original finding.** It read *"only the 'D.' logo and a theme
> toggle. No links, no hamburger. Phone visitors have no navigation at all."* That was
> true when `home-mobile.png` was captured, but **stale by the time it was fixed**:
> Task 2 (`f7911ac`) removed the navbar's hide-during-hero link gating, so the desktop
> links had been rendering at mobile ever since. The real state at 390px was *worse
> than missing* — five links wrapping onto two lines with **"About Me" split across the
> break** ("About" on line 1, "Me" on line 2) and colliding with the logo. Broken
> navigation that looks deliberate is harder to excuse than none.

The rest of the finding held: `isMenuActive` was never applied to any className, and
`.hamburger` / `.navbar-mobile` were both `display: none` with no media query anywhere
to re-enable them.

**Where the links actually stopped fitting, measured:** one line down to 480px, wrapping
at 390px and below. But fitting is the wrong test — at ≤768px they render at 1rem/0.8rem
with ~19px tap targets, far under the 44px minimum. Hence the breakpoint choice.

**Fixed** with a slide-down panel below 768px:

- `.navbar-right` (links + toggle) is replaced by a hamburger at ≤768px.
- The panel drops from under the bar on `--bg-color`, so it reads as an extension of
  the navbar and themes for free. The turntable stays visible below it.
- Five destinations plus the theme toggle, every row ≥44px, full-row tap targets.
- Escape closes, outside click closes, focus returns to the hamburger, `Tab` is
  contained to the panel, body scroll locks while open and releases on close.
- Selecting a destination closes the panel and scrolls with the Task 4
  `--scroll-offset`. Verified landing at **24px clearance at 768 / 480 / 390px**.

Screenshots: `b4-nav-{1440,1024,768,480}-{dark,light}-{closed,open}.png`.

### B4a — Accessibility of the hamburger (FINDINGS §6) — **FIXED 2026-08-10**

The hamburger was a `<div>` with `onClick`: not focusable, not keyboard-operable. It is
now a real `<button type="button">` with `aria-expanded`, `aria-controls`, and an
`aria-label` that flips between "Open menu" and "Close menu".

Keyboard-only pass verified end to end: one `Tab` reaches the hamburger, `Enter` opens,
`Tab` cycles Home → Projects → My Taste → About Me → Let's Connect → theme toggle →
back to the hamburger without escaping into the page, `Enter` navigates, `Escape`
closes and returns focus to the hamburger.

> The remaining §6 items — the theme toggle's missing `aria-label`, the two `role="img"`
> spans, the duplicate `<h1>`, and the skip-link — were **deliberately left alone**.
> They are Stage 8. The toggle's markup was moved into a shared helper so it could
> render in both the bar and the panel, but its attributes are byte-identical to before.

### B9 — iPhone visitors got zero search results — **FIXED 2026-08-08**

The record crate returned "couldn't reach the crate — try again" for every query on
iPhone. Root cause: **Apple's iTunes Search API inspects the User-Agent** and, for an
`iPhone` UA, answers with a `301` to
`musics://mzstoreservices-st.itunes.apple.com/search?…` — a custom-scheme deep link
into the Music app. A browser `fetch` cannot follow a redirect to a non-HTTP scheme,
so it fails with `net::ERR_FAILED`.

Measured across five device profiles. **It is iPhone-specific, not mobile-generally:**

| Device | Direct fetch to Apple |
|---|---|
| Pixel 5, Galaxy S9+, Galaxy Tab S4 (Android) | ✅ 200 |
| iPad (gen 7) | ✅ 200 |
| **iPhone 13** | ❌ `Failed to fetch` |

Viewport is irrelevant — a 1440px desktop sending an iPhone UA fails identically, and
a 390px viewport sending a desktop UA succeeds.

**Fix:** search now routes through `GET /api/itunes/search` on our own backend. Node
sends its own User-Agent, so Apple returns ordinary JSON. Response is passed through
untouched. Includes a 10-minute bounded cache (repeat query 234ms → 2ms) and a
30/minute per-IP limit so it can't be used as a general-purpose iTunes proxy.

**The lesson worth keeping:** the README claimed *"Phase 0 — CORS/iTunes probe —
confirmed direct client-side search, no backend proxy needed."* That probe ran from a
desktop User-Agent. A single-UA probe does not establish that a third-party API
behaves the same for all clients.

### B5 — `client/.env` breaks local development — **FIXED 2026-08-08**

> Corrected to `http://localhost:5050`. Severity was higher than originally recorded:
> once B9's fix routed search through the backend, a malformed `VITE_API_BASE_URL`
> broke **the record crate as well as `#my-taste`**. Production is unaffected —
> Railway supplies `https://api.diegodamian.com`.

```
VITE_API_BASE_URL=server-production-4a86.up.railway.app
```

No `https://` scheme, and pointing at an old Railway subdomain rather than
`api.diegodamian.com`. Without a scheme, axios treats it as a *relative* path, so
`#my-taste` fails locally. Production is unaffected (Railway supplies its own value).

### B6 — Slideshow duplicates the project list, and drifts from it — **FIXED 2026-08-08**

`projects.jsx` hardcoded its own array of three projects instead of reading
`data/projectsData.js`, which has four. The Rutgers project was silently missing from
the slideshow. Two sources of truth for the same content, already out of sync.

**Resolved by deleting the slideshow entirely** (`ROADMAP.md` Q3). `projectsData.js`
is now the single source of truth, and the section lists all four projects. Removed
`sections/projects.jsx`, its CSS, and three PNGs it alone referenced. Verified: the
heading and intro line are intact and the leading/trailing gaps where it sat both
measure 0px.

### B7 — Rutgers logo is clipped in the bio section — **DOES NOT REPRODUCE 2026-08-10**

**No bug here. Nothing changed.** Re-verified from the tree and fresh captures at
1440 / 1024 / 768 / 480 in both themes: the logo renders **complete and undistorted at
every width.**

What made it look sliced in `about-desktop.png` / `about-mobile.png` is the **fixed
navbar overlaying the element capture** — the artifact this file already warns about in
§2. The navbar's opaque band sits across the middle of `.bio-left`, hiding the centre of
the "R" and leaving only the bottom of its legs visible as two red bars. Scroll the logo
clear of the bar, or delete `.navbar` before capturing, and the full R is there.

Measured, which is what settles it:

| | value |
|---|---|
| natural | 496×439 (aspect **1.13**) |
| rendered image | 150×132.75 (aspect **1.13** — no distortion) |
| element box | 250×232.8 |
| `object-fit` | `fill` (harmless: height is `auto`, so aspect is preserved) |

**On the content-box question the task raised:** `.university-logo` *does* use
`width: 150px; padding: 50px` under `content-box`, so the padding adds outside the
declared width and the element occupies 250×233 for a 150px logo. That is the same
pattern Task 5 found on `.navbar`, but here it produces **dead space, not clipping** —
there is nothing to clip against, because no ancestor constrains or hides overflow
(`.bio-section`, `.bio-container` and `.bio-left` are all `overflow: visible`).

**Left unfixed deliberately.** Resizing the logo "so it balances against the 200px
photo" is a judgement about visual weight with no defect behind it — a design decision,
which this task says to stop and report rather than make. It belongs with the Stage 3
design-system pass, alongside **D5**.

**The rest of the bio audit, as requested** — only `.university-logo` has the
content-box padding pattern, and nothing else is broken:

| Selector | Declared | Rendered | Verdict |
|---|---|---|---|
| `.profile-photo` | 200×200, no padding | 200×200 | ✅ |
| `.flag` | 20×15, `object-fit: cover` | 20×15 | ✅ crops by design (natural 1.5 → 1.33) |
| `.timeline-logo` | `padding: 60px 40px` | 507×400 | ✅ already sets `box-sizing: border-box` |
| `.university-logo` | 150px + 50px padding | 250×233 | ⚠️ dead space, renders fine |

### B8 — `#my-taste` mobile layout is visibly broken — **FIXED 2026-08-10**

All three defects reproduced exactly as recorded, and all three are fixed. Alignment
only — no restyling, no new hierarchy, no material treatment. The Stage 4 redesign
still replaces this section wholesale.

**1. Track numbers detached from their tracks.** Cause was exactly as predicted:
`.spotify-track-item { flex-direction: column }` in the 768px block, which stacked the
number above the title while the list's `align-items: center` centred it on its own
line. Removed — the base rule's row direction is correct at every width.

**2. Number aligned to the block's centre, not the title (desktop).**
`align-items: center` centred the number against the midpoint of the whole two-line
block, so "1" floated between "Just Like Heaven" and "The Cure". Changed to
`baseline`, which puts it on the track title's own baseline. Verified **0.0px delta**
at all five widths, including rows where the title wraps to two lines.

**3. Dividers not aligned to their content.** `.track-number` had `padding: 5px 10px`,
starting the number 10px inside the row's own `border-bottom`. Zeroed the horizontal
padding and gave the number a fixed `min-width` so titles share one column. Verified
**0.0px** between the rule's left edge and the content's.

**4. Artist grid stepping and orphans.** `display: flex` with
`justify-content: space-between` + `flex-wrap` threw a short final row out to the
container's edges, and `align-items: center` made two-line names ("Red Hot Chili
Peppers") sit at a different vertical offset than their neighbours. Replaced with a
grid using `align-items: start`, so every image shares a top edge.

> **Column counts are arithmetic, not taste.** The server hardcodes `limit=5`
> (`/me/top/:type`), so there are always exactly 5 artists — and with 5 items only
> **5 columns (one row)** or **3 columns (3+2)** avoid stranding one alone. An
> `auto-fit` grid resolved to 4 columns at 768px and 2 at 480px, producing **4+1** and
> **2+2+1** — the orphan this was meant to remove. Explicit counts instead: 5 above
> 768px, 3 below. Revisit if that limit ever changes.

Verified at 1440 / 1024 / 768 / 480 / 390, both themes, and no horizontal overflow down
to 320px.

### D10 — every `#my-taste` responsive override is dead code — **FIXED, Stage 4 Task 1**

> **Update, Stage 4 Task 1:** done — this section's own closing recommendation
> ("delete this block rather than repair it") is exactly what happened.
> `.spotify-section` and all three of its blocks (base + 768px + 480px,
> ~230 lines total) are deleted entirely, replaced by `.my-taste-section` and
> a new semantic skeleton. None of the dead declarations below were carried
> forward or "activated" — the new layout was built fresh, not patched.
> `.spotify-icon` (footer.jsx's Spotify link icon, a different element
> entirely) was confirmed still in use and left untouched. The history below
> is kept for the record.

Found while fixing B8, and it is the *reason* B8 existed.

The base `#my-taste` rules are nested under `.spotify-section`, so they compile to
`.spotify-section .spotify-artist-img` (specificity 0,2,0). Every override in the 768px
and 480px blocks is written **bare** — `.spotify-artist-img` (0,1,0). **Media queries
add no specificity**, so the base wins and the override does nothing.

Measured, before this task: `.spotify-artist-img` computed to **100px at 480px**, where
the override says 60px. An audit of the rendered CSSOM found **11 dead declarations**,
all inside `.spotify-section`:

| Breakpoint | Selector | Dead properties |
|---|---|---|
| 768 | `.spotify-track-list` | width, margin-right, display, flex-direction, gap, align-items |
| 768 | `.spotify-track-item` | gap, width |
| 768 | `.track-image` | width, height |
| 768 | `.artist-item` | width |
| 768 | `.spotify-artist-img` | width, height |
| 480 | `.spotify-track-list` | width, align-items |
| 480 | `.spotify-track-item` | gap |
| 480 | `.track-image` | width, height |
| 480 | `.top-artists-list` | width |
| 480 | `.artist-item` | width |
| 480 | `.spotify-artist-img` | width, height |

**The one property that always got through was `flex-direction`** — because the base
rule declares only `display: flex` and never a direction, so there was nothing to lose
to. That is precisely why B8's first defect was the *only* one of these overrides with
any visible effect.

**Partially fixed:** the one override B8 needed (`.top-artists-list`'s column count) is
now written as `.spotify-section .top-artists-list` so it wins, and artist image sizing
was made fluid (`width: 100%` + `aspect-ratio`, capped at the original 100px) so it
responds without depending on the dead rules at all.

**Deliberately NOT fixed:** the remaining ~9 declarations. Correcting their specificity
would suddenly activate sizing that has *never once rendered* — track images at 60px,
list widths at 90%/80% — changing the layout in ways nobody has seen or approved. That
is a design decision, so it is logged here instead. Whoever does the Stage 4 redesign
should delete this block rather than repair it.

### D8 — theme toggle desyncs from the page it themes — **FIXED (Stage 1, Task 5)**

The original note said `body` at 0.1s versus `.navbar` at 0.3s. The audit found that
understated it, and misidentified the worst part: **the deck, the record, the strobe dots
and all body text had no theme transition at all** and changed in a single frame
(9–12ms) while the background behind them took 126ms and the navbar 324ms. A **36×
spread**. Text snapping against a still-moving background is what actually reads as
broken; the navbar lag is the least of it.

Fixed with `--theme-transition-duration: 180ms` +
`--theme-transition-ease: cubic-bezier(0.4, 0, 0.2, 1)`, split so Stage 3 can reuse the
easing. Verified at **2021 of 2021 element-property pairs declaring 0.18s**, at 1440 and
480. Full reasoning and the two structural fixes it needed are in `STATUS.md`.

Three things worth carrying forward:

- **`background-image` never interpolates from a custom property.** Verified in
  isolation: even a plain two-stop `linear-gradient` snaps. A gradient whose stops are
  `color-mix`'d with a themed token cannot crossfade — split it into a themed
  `background-color` plus a fixed-alpha overlay. That form is mathematically identical
  (compositing `rgba(0,0,0,0.22)` over a base **is** `color-mix(#000 22%, base)`).
- **`color-mix(… var(--text-color) N% …)` inverts between themes.** It bit twice now —
  the button's disabled fill in Task 4, and its dome highlight here, which lit from above
  in dark and read *concave* in light. Mix toward `black`/`white` for anything that must
  darken or lighten in both.
- **Computed colours come back in three notations** — `rgb()` 0–255, `color(srgb …)` 0–1
  for `color-mix` at rest, and **`oklab(…)` mid-transition**. Any measurement that parses
  channels will silently compare across spaces. Compare value *strings* instead, and
  filter to rendered elements: a display-hidden element reports its declared transition
  but does not run it.

**Follow-up (2026-09-07) — the surfaces D8 structurally can't reach.** Full entry in
`STATUS.md`. Four gaps, all closed on branch `hero-dot-matrix`:

- **`<meta name="theme-color">` was OS-keyed** (two `prefers-color-scheme` entries), so
  the mobile status/address bar ignored the site's own dark-first toggle and never
  crossfaded. Now one tag, rewritten to the resolved `--bg-color` in `navbar.jsx`'s
  theme effect. The old light value `#f6f7fb` was also stale (pre-"Studio Paper").
- **No `color-scheme`.** Declared `dark` / `light` per theme — scrollbar, controls and
  the overscroll edge now follow the toggle, not the OS.
- **On-load flash.** `data-theme` was React-applied post-mount over dark token defaults;
  a 9-line inline `<head>` script now applies the stored theme before first paint.
- **The `.is-theme-switching` catch-all cannot reach two things:** a `<canvas>` (the
  dot-matrix — handled with a WAAPI opacity fade in `skyline-background.jsx`), and it
  **ties on specificity** with any element-level rule, losing on source order because it
  sits last. A `.hero-atmosphere::before` needed `.home` prepended to out-specify it, or
  the catch-all's `opacity`-less `transition` list would win for the length of the switch.
  Anything added later that needs a non-D8 property (`opacity`, `transform`) to transition
  *during* a theme flip has the same problem.

**Follow-up 2 (2026-09-07, same day) — `.is-theme-switching` retired as the primary,
kept as fallback.** Owner tested the deploy: the crossfade was janky. Frame-sampled
the live hero — a `transition` on every element + pseudo, then a `data-theme` flip,
forces one page-wide synchronous style recalc: **~90ms** before the first frame
moved, 60–80ms main-thread stalls after, so the background looked like a snap, and
`.hero-name` (no `color` transition of its own) jumped when the class was removed
mid-tween. This is the fragility the D8 comment warned a *permanent* universal
transition would cause — it turns out a 180–300ms one on this DOM (turntable, crate,
every section) is already enough.

Rebuilt on **`document.startViewTransition()`** — one compositor cross-dissolve of a
before/after snapshot, no per-element transition, no recalc. Two things worth
carrying:

- **The live page must snap, not ease, during a View Transition.** If element
  transitions keep running, the "new" snapshot is captured half-formed (light bg,
  text still dark) and the dissolve reveals it. Pinning `--theme-transition-duration:
  0s` on `:root` for the length of the capture (one inherited custom property) makes
  every `var(--theme-transition)` tween instant without a universal selector.
- **A plain opacity dissolve is fine under `prefers-reduced-motion`** — same call D8
  made for the CSS crossfade. A directional reveal (clip-path/translate) would not be.

`.is-theme-switching` stays for browsers without the API (Firefox); its jank and the
`.hero-name` snap are unchanged there and accepted for that slice.

### D9 — the navbar has no entrance or scroll-linked motion

It is simply present at full opacity from the first frame, and its only state change is
an abrupt background swap past 8px of scroll. Nothing about its appearance responds to
the page.

Belongs to **Stage 2**, once Lenis and `ScrollTrigger` exist. Hand-rolling scroll-linked
navbar motion now would mean rewriting it against `ScrollTrigger` immediately after.

### D11 — replaying a finished preview swallows presses for 0.6s

`handleTransport`'s `STOPPED_LOADED` / `ERROR` branch swings the arm back to the outer
groove over 0.6s before starting audio, and holds `isBusyRef` for that window so a second
press can't start a second swing from a half-travelled arm. The deck has no state that
distinguishes "swinging back" from "stopped", which is why the guard is a ref rather than
a state.

It converges correctly and only applies after a preview has finished, so it was left as
is. The real fix is a `DECK.CUEING` state, which belongs with **Phase 8** (scratch) since
that phase needs to know whether the arm is mid-travel anyway.

> **Still open after Phase 8 shipped (2026-08-31).** The scratch did *not* need a new
> deck state, so it did not add one. It sidesteps the arm-position question by refusing
> to engage from `STOPPED_LOADED` at all — in `PLAYING` and `PAUSED` the arm is down on
> the record, which is what makes moving it produce sound, and `STOPPED_LOADED` parks
> the arm at rest where a stylus off the groove cannot be scratched. Cueing a paused
> deck publishes `DECK.PLAYING` for the length of the gesture (sound genuinely is coming
> out, and the skyline reads that edge) and returns to `PAUSED` on release. So D11's
> 0.6s swallow is unchanged and `DECK.CUEING` is still the right fix — it just no longer
> has a phase attached to it. Whoever picks it up owns the whole thing.

### D32 — the crate's outside-click handler is bound to `mousedown`, so touch never dismisses it — **FIXED (2026-09-06)**

`record-crate.jsx:158` registers `handlePointerDown` — the function's own name — on
**`mousedown`**, not `pointerdown`. A touch drag produces no `mousedown` (browsers
synthesise one only for taps, after `touchend`), so on a phone the crate panel stays
open underneath any touch interaction elsewhere on the page.

Found while checking whether a track swap could land mid-scratch in Phase 8, which is
the only reason it matters at all today: it means a second finger can in principle reach
a record while the first is on the platter. That path is handled (`abortScratchGesture()`
runs from the choreography effect) but could not be driven in a harness, since Chrome
does not synthesise a click for a touch inside a multi-touch sequence.

Pre-existing and unrelated to Phase 8, so it was left alone rather than fixed in that
pass. One-word change if it's wanted; the only reason for hesitation is that switching
to `pointerdown` would also start dismissing the panel on touch, which is a behaviour
change nobody has asked for and which nothing currently depends on either way.

> **Fixed 2026-09-06** in the chipboard-flip-bin rebuild (STATUS §2). The document
> listener is now `pointerdown`, so a touch outside the panel dismisses it. That
> "behaviour change nobody asked for" turned out to be exactly what the rebuild
> wanted: on mobile the panel is a bottom sheet, and dismissing it by tapping
> outside is the expected gesture. On mobile a full-viewport `.record-crate-scrim`
> is the primary tap target (it also carries its own `onClick`); `pointerdown`
> covers desktop and is the backstop. Escape already worked and is unchanged.
>
> **Still fixed after the mobile takeover (2026-09-06, same day).** The bottom
> sheet — and its scrim — were replaced by a full-screen "dig" takeover
> (STATUS §2). A full-viewport opaque takeover has no "outside" to tap, so the
> dismiss on mobile is now an explicit **chevron-down button** on the search
> shelf plus Escape (the field keeps focus, so its keydown handler stays live).
> `pointerdown` still covers desktop. D32's underlying concern — a touch can
> dismiss the panel — holds.

### B74 — `100dvh` made every section re-height while the mobile URL bar moved, jumping content mid-scroll — **FOUND AND FIXED (2026-09-02)**

Reported live: "when we scroll in my taste and projects sometimes the page
jumps unexpectedly and it doesn't follow a smooth flow — same issue with
projects and connect."

Five rules sized sections with `min-height: calc(100dvh - ...)`
(`.about-section`, `.experience-section`, `.my-taste-section`'s mobile block,
`#connect`, `.contact-section`). **`dvh` tracks the mobile URL bar by
definition** — that is what the unit is for. So during an ordinary scroll,
every viewport-sized section *above* the reader silently re-heights as the bar
slides away, and the shifts accumulate downward.

Measured at 390x844, moving the viewport 60px (a typical bar transition) and
reading each section's top relative to the viewport:

| Section | dvh sections above it | content shift |
|---|---|---|
| `#about` | 1 | **-60px** |
| `#my-taste` | 3 | **-180px** |
| `#projects` | 4 | **-240px** |

The shift is exactly (sections above) x (viewport delta) — the arithmetic
matches at every row, which is what identifies the mechanism rather than
merely correlating with it.

**A wrong hypothesis, recorded because it looked obviously right:** the first
suspect was `smooth-scroll.jsx`'s `ResizeObserver` -> `ScrollTrigger.refresh()`,
since several sections are `pin: true` and a refresh re-measures pin spacers.
Isolating it — sampling the shift at 120ms (reflow done, the 200ms refresh
debounce not yet fired) against 700ms (refresh complete) — showed the refresh
contributes **0px at every section**. The whole jump is plain CSS reflow.
`ScrollTrigger.refresh()` was innocent and was left alone; no
`ignoreMobileResize` was added, because nothing measured justified it.

**Fix:** `svh` instead of `dvh` at all five sites. `svh` is defined as the
viewport with the browser chrome *visible* and does not change when the chrome
hides, so the per-section delta is zero by construction. `lvh` would also be
stable but is the wrong choice — sized to the chrome-hidden viewport, sections
would overflow the visible area whenever the bar is shown, which breaks this
site's one-screen-per-section goal. `vh` remains declared first as the
fallback, the file's existing dual-declaration idiom.

The original comment in `.my-taste-section` argued *for* `dvh` — "accounts for
mobile browser chrome showing/hiding." That reasoning is exactly inverted:
tracking the chrome is the defect. The comment has been corrected in place
rather than deleted, so the reversal is legible to the next reader.

**Trade accepted deliberately:** with the bar hidden, a section now ends ~60px
short of the glass instead of exactly filling it. That is invisible next to
content jumping 240px mid-read.

**Verification limit, stated plainly:** Playwright renders no browser chrome,
so `svh`, `lvh` and `dvh` are all equal to `vh` headlessly and
`setViewportSize` moves all of them together. The headless suite therefore
CANNOT demonstrate this fix end-to-end — it can only confirm the mechanism (the
arithmetic above), that `svh` is supported and resolves (`CSS.supports` true;
`min-height` computes to 736px at 390x844), and that no layout regressed at
fixed sizes. **Final confirmation needs a real phone**, scrolling `#projects`
slowly enough for the bar to collapse.

---

### B75 — `#my-taste`'s wall cards jumped position the instant the entrance cascade finished — **FOUND AND FIXED (2026-09-03)**

Reported live: "when the animation of the cards in my taste finishes the cards
end up in a different position than the one in the animation and it looks a bit
weird."

The Task 4.1 entrance settles each wall card's rotation around
`transform-origin: 50% 0%` (the tape/pin anchor), for a "swinging from the pin"
read. The timeline then calls `clearProps: "transform,transformOrigin"` to hand
the card back to the `.my-taste-card` rest rule — which rotates around
`center center`. Swapping the pivot under a card already rotated 2–4° shifts it
sideways, and the shift is instantaneous because it lands on the single frame
`clearProps` fires.

A second, smaller contribution: the non-headliner cards animated only `y`, never
`x`, so they settled at `x: 0` while the rest rule rests them at
`translateX(var(--card-jitter-x))` — another ±4px pop in the same instant.

**Measured** (Playwright, 1440×900, sampling each card's wall-relative box every
frame through the cascade — page scroll cancelled out). Pre-fix, the step from
the last animated frame to the settled position:

| card | pre-fix jump | post-fix |
|---|---|---|
| headliner (featured-1) | **6.79px** | 0.86px |
| featured-2 | **8.28px** | 1.63px |
| secondary-1 | **4.95px** | 0.83px |
| secondary-2 | **4.28px** | 1.50px |
| secondary-3 | **3.06px** | 1.62px |

The post-fix residual is the CustomBounce deceleration tail (present before too),
not a discontinuity — the last ~400ms of every card's trajectory is completely
static, i.e. `clearProps` now moves nothing.

**Fix (`my-taste.jsx` only).** Settle at the same `center center` pivot the rest
rule uses, and set each rest card's start `x` to its own `--card-jitter-x` so the
drop is straight down onto its resting column and `clearProps` has nothing left
to reconcile. The timeline's final frame is now identical to the CSS rest state
(bar a sub-pixel `translate·rotate` vs `rotate·translate` ordering difference,
~0.3px, not perceptible on a static end state). The "hinged at the pin" nuance of
the settle is traded away; the drop + squash still carries the motion.

**Not done: moving the rest state to the pin instead.** That would also
reconcile the two and would arguably suit the "pinned flyer" metaphor, but the
wall's zero-overlap spacing (`cardTransform()`'s margin budget vs
`.my-taste-wall`'s gap) is verified only for centre-pivot rotation — a top-pivot
rest state swings each card's bottom corner about twice as far into its
neighbour's gap, and that clearance was never re-measured for it.

---

### B76 — `#connect`'s short-window trims were height-gated at `833px`, so no modern phone ever got them — **FOUND AND FIXED (2026-09-07, Stage 5 mobile)**

`#connect` reserves one navbar-cleared screen and fits the J-card **plus** the
footer (rendered inside the section) into it. When the content doesn't fit, a
`@media (max-height: 833px)` block trims the section padding and the footer
height. 833px was chosen against short **desktop** windows (a 1366×768 laptop).

Every phone in current use is taller than that after the browser chrome:
iPhone SE is 667 but 12/13/14/15 are **844**, 14/15 Plus **926/932**, Pro Max
**932**. So on the exact devices this section's one-screen goal matters most,
the trims never fired — the J-card + a column-stacked footer (`flex-direction:
column` from the site-wide mobile footer rule, ~121px) rendered the section
**952px tall on an 844px screen**, pushing the footer ~110px past the fold.

**Fix:** a `@media (max-width: 768px)` twin of the same block —
`> .contact-section` vertical padding → `--space-3`, and the footer forced back
to a compact row (`flex-direction: row`, name left / socials right, ~52px)
instead of the stack. Paired with the tighter title / description / card padding
in the same Stage 5 pass, `#connect` now measures exactly `100svh -
--scroll-offset` on a phone with the footer resting at its foot. The height-gated
block stays for the desktop case it was written for.

**Related, not a bug:** the reload-lands-mid-hero issue the owner reported was a
missing `history.scrollRestoration = "manual"` — the browser restoring the prior
scroll position before Lenis initialises. Fixed in `index.html`'s pre-paint IIFE
(same pass). `useHashScroll` still drives `/#section` deep links.

---

### D34 — There is no tablet tier: the mobile layout stops at 600px and iPads get a squeezed desktop — **PARTLY RESOLVED (`#my-taste` 2026-09-02, `#experience` 2026-09-08)**

Every mobile override in `main.scss` is gated at `max-width: 600px` (or 480px).
Above that, the **desktop** layout applies unchanged. The practical result is
that an iPad renders a layout designed for a 1440×900 window inside a 768–1024px
portrait viewport.

Measured section height as a fraction of the viewport (Playwright, computed off
the rendered DOM):

| Section | iPhone 14 (390) | iPad mini (768) | iPad Air (820) | iPad Pro (1024) |
|---|---|---|---|---|
| `#projects` | 0.94× | **0.62×** | **0.53×** | **0.46×** |
| `#my-taste` | 0.84× | **0.59×** | **0.51×** | **0.40×** |
| `#about` | 0.87× | 0.88× | 0.88× | 0.89× |
| `#connect` | 1.07× | 0.91× | 0.86× | 0.88× |

`#projects` and `#my-taste` fall to **0.40–0.62×** — they occupy well under
two-thirds of the screen, so a tablet visitor sees a small band of content
floating in a large empty field. `#about` and `#connect` hold near 0.88× at every
width and are *not* part of this problem.

Note this is the inverse of the usual responsive complaint. Nothing overflows —
horizontal overflow is **0px at every width tested**. The content is *too small
for its container*, not too large. A bug hunt looking for clipping will find
nothing and conclude the tablet case is fine.

**Why it was left open rather than fixed:** closing it means either introducing a
real 601–1024px tier (new art direction for two sections, not a numeric tweak) or
raising the mobile breakpoint so tablets inherit the phone layout — which trades
the empty field for phone-sized cards stretched across 820px. That is a design
decision with a visible identity cost either way, and it wants a deliberate pass
rather than being folded into a touch-target cleanup.

**RESOLVED for `#my-taste`, 2026-09-02.** On live instruction, the swipe
layout's breakpoint was raised 600px -> **1024px**, so iPad mini/Air/Pro-portrait
now get the two crooked card rows instead of the wide grid. Re-measured section
height as a fraction of viewport:

| Width | before | after |
|---|---|---|
| 768 (iPad mini) | 0.59x | **0.86x** |
| 820 (iPad Air) | 0.51x | **0.86x** |
| 1024 (iPad Pro portrait) | 0.40x | **0.88x** |

Boundary verified in both directions: at 1024px the swipe layout renders and the
wide layout's entrance cascade does **not** run; at 1025px the wide layout
renders and the cascade does. 0px page overflow and 0 page errors at every width.

**The breakpoint now lives in exactly two named places, and they must move
together:** `$taste-swipe-max` (main.scss) and `SWIPE_MAX_PX` (my-taste.jsx).
The CSS value was previously duplicated as 22 literals and the JS value as two
more (`max-width: 600px` for the scroll dots, `min-width: 601px` for the
cascade). Raising only the CSS half left 601-1024px rendering the swipe layout
while ALSO running the wide layout's pinned entrance cascade — the exact pairing
that cascade's own comment rules out. Caught by testing the boundary rather than
the middle.

**RESOLVED for `#experience`, 2026-09-08.** The `768px` swipe breakpoint (added
in the Stage 5 mobile pass) was raised to `1024px` under a new
`$experience-swipe-max` (mirrors `$taste-swipe-max`), so iPad portrait now gets
the single-big-portrait-card swipe treatment — on-photo year, role + caption
readout, dot row — instead of a ~340px landscape card marooned in a
navbar-cleared screen with no readout (measured ~0.31–0.35× before). The mobile
card is height-aware now (`--experience-card-w` = the smaller of a width budget
and the width that exactly fills the room left after the title/readout/dots
stack, `--experience-chrome`), so the section reads ~1.0× at every phone
360–440px wide **and** every tablet portrait 768–1024px, no h-overflow, `dark ==
light`. `experience.jsx`'s scale-emphasis gate (`viewportEl.clientWidth <= …`)
moved `768 → 1024` with the CSS — keep the two equal, same discipline
`$taste-swipe-max` / `SWIPE_MAX_PX` need.

**Still open for `#projects`**, which measured 0.62x/0.53x/0.46x and was not part
of either change.

### D35 — a section that centres a heading group in a one-screen box must zero the UA `<h2>` margin-top — **NOTED 2026-09-08**

`#experience`'s mobile layout centres `[title + card + readout + dots]` in a
`min-height: 100svh - scroll-offset` box and derives the card size by
subtracting a measured chrome constant (`--experience-chrome`) from that height.
The first cut over-flowed a tablet by ~25px. Cause: `.experience-title` is an
`<h2>` and `@include section-title` only sets `margin-bottom` — the UA
`margin-block-start: 0.83em` (≈ 27px on a phone, ≈ 33px on a tablet, since it
scales with the clamped font-size) was live and unbudgeted. Fix was one line
(`margin-top: 0` inside the swipe media query; desktop keeps it — it top-aligns
and has the room). The general point: any height-budgeted section needs every
contributor in the budget, and a bare heading silently brings ~0.8em of its own.

---

### D36 — a white object on a near-white ground has no silhouette, and the inset rule that was carrying it disappears at a tilt — **FOUND AND FIXED, Stage 12.1 (2026-11-20)**

The Snow White deck's body is literally `#FFFFFF → #F1EEE8`. Studio Paper's page
is `#f3f0ea`. Measured from computed styles (`design-review/mobile-v3/contrast.mjs`),
that is **1.14:1** — the deck and the page it sits on are, in luminance terms,
the same surface.

The first cut relied on a 1px inset rule plus the `--deck-sw-edge` thickness
layer behind it to draw the outline. Flat-on that reads fine. At the drop's
3/4 view (`rotateX(56deg) rotateZ(-24deg)`) most of the outline becomes a soft
diagonal where a 1px hairline is sub-pixel for much of its length, and the
edge layer is hidden behind the body on two of the four sides by construction.
The object stopped having a boundary.

Fix: the body casts a shadow (`0 18px 40px -16px`), tinted off
`--deck-sw-edge` rather than a flat black alpha — so it stays warm on paper
and goes near-black on graphite instead of greying the dark deck out. The same
reasoning `--deck-well-shadow` already carries for the production deck: a
fixed black alpha does less absolute work the darker the surface under it.

**The general point, and why this is a D and not a one-line fix note:** a
contrast audit that only checks *text* pairs will pass a design that has no
readable object boundaries at all. The three non-text rows `contrast.mjs`
reports (ribs against each other, body against page, edge against body) are
1.62 / 1.14 / 1.21 in Graphite and 1.25 / 1.14 / 1.35 in Studio Paper. Two of
those are correct — material gradations inside one object *should* be low —
and one was a bug. Measuring them was what told them apart. Worth re-running
whenever a new surface is added on either theme.

---

### D37 — a GSAP `.call()` callback cannot ask which direction the playhead crossed it, and `reversed()` is not that answer — **FOUND AND FIXED, Stage 12.1 (2026-11-20)**

The Snow White drop timeline has one beat that is a callback rather than a
tween: at 1450ms the platter spins up and two light rings burst. It has to be
a callback, because neither the infinite spin tween nor a one-shot ring burst
has a reversible progress-0 to return to, so neither can live inside a
timeline that must reverse cleanly.

The callback branched on `tl.reversed()`, which looks like the obvious way to
make a beat symmetric. It is not. `reversed()` reports the timeline's reverse
**flag**, set by `reverse()` — and a `seek()` never sets it. GSAP runs
`.call()` callbacks whenever the playhead crosses them, in either direction,
so seeking from 1.7s back to 0 crossed the beat with `reversed()` still
`false`, took the forward branch, and started the platter and the rings while
scrubbing *backwards*. Found on the first screenshot pass: the t=0 frame —
the deck at rest, lid shut, no record — came out with two rings in it.

Fix: every entry point states its own direction in a ref (`drop` → forward,
`lift` → backward, `seek(s)` → forward iff `s >= SPIN_AT`), and the callback
reads that instead of asking GSAP. The timeline's `onReverseComplete` stays as
a second line of defence for the `reverse()` case.

The same shape caught a second thing in the test harness. `reverse-test.mjs`
originally cut the drop with `waitForTimeout(1300)`. The spec gives the first
drop of a visit `timeScale(1)` and every later one `1.4`, so by the third
iteration 1300ms of wall clock was 1820ms of timeline — past the end. The test
was reporting a clean reverse from a point the playhead had already left. It
waits on `progress() * duration()` now. **Any test that drives a timeline
whose `timeScale` is not 1 must wait on the timeline, not the clock.**

---

### D38 — `import.meta.env.DEV` answers "does it ship", not "what does it cost to open" — a DEV-gated page still loads the whole app — **FOUND AND FIXED, Stage 12.1 (2026-11-20)**

The deck lab was first built as a route inside `App.jsx`, gated the way this
codebase gates everything else dev-only:

```js
const DeckLab = import.meta.env.DEV ? lazy(() => import("./lab/deck-lab.jsx")) : null;
// ...then an early return from App() when location.pathname === "/lab/deck"
```

That gate is airtight for shipping, and was verified as such: Vite substitutes
the literal `false`, Rollup folds the branch, and the measured production JS
delta was **0 bytes**. It does nothing at all for loading. **An early return
runs at render time**, and by then every static `import` at the top of
`App.jsx` has already been evaluated — all six sections, `turntable.jsx`, the
audio engine, the record crate, the walkman, the skyline canvas, and every
image asset in the site.

Measured on the dev server, the same page both ways:

| | DEV gate in `App.jsx` | its own Vite entry |
|---|---|---|
| transferred | **4,193 KB** | **133 KB** |
| requests | 99 | 36 |
| `src/` modules | 49 | **4** |
| interactive, localhost | 338ms | 209ms |

The old version fetched `graduation.jpg` (448 KB), `colegio.jpg` (220 KB),
`codewiz.jpeg` (181 KB) and `diego.jpg` (141 KB) in order to draw one
turntable.

**Why it survived a full measurement pass.** Every number in the Stage 12.1
entry was taken over loopback, where 4.2 MB across 99 unbundled requests costs
338ms and looks fine. It only shows up on the device the lab exists to be
opened on — a phone, over Wi-Fi, against an unbundled dev server — which is
where it was reported, as "taking forever to load". **Loopback is not a
network, and a dev server is not a bundle.** Any page meant to be opened on a
real device over LAN needs its cost measured in transferred bytes and request
count, not just in time-to-interactive on the machine serving it.

Fix: `client/lab/deck/index.html` as its own Vite entry. `vite build` only
builds the root `index.html` unless extra inputs are listed in
`build.rollupOptions.input`, so the lab is now dev-only **by construction**
rather than by a runtime gate — a stronger guarantee than the one it
replaced — and `App.jsx` went back to byte-unchanged.

One trap came with it, also fixed: the SPA history fallback catches
`/lab/deck` (no trailing slash) before the directory index and serves the
**root** `index.html`, so typing the URL on a phone silently loads the entire
site — the very thing being avoided, with no error to notice. A dev-only Vite
middleware (`labTrailingSlash`, `apply: 'serve'`) 301s it. A silent wrong page
is worse than a 404.

---

### D39 — two measurement probes were wrong in the same way: the number looked plausible, moved in the right direction, and was not real — **FOUND AND FIXED, Stage 12.1 (2026-11-21)**

Both were written to verify the Snow White spike, both produced figures that
were quoted in `STATUS.md` and `ROADMAP.md` before they were caught, and both
failed for the same underlying reason: **the probe was not checked against a
quantity whose correct value was known in advance.**

**1. The rAF frame probe resurrected itself.** `perf-trace.mjs` installs a
`requestAnimationFrame` loop before each measured drop and tears it down
after. The first version gated the loop on one shared boolean:

```js
window.__raf = true;                                  // install
const tick = (now) => { …; if (window.__raf) requestAnimationFrame(tick); };
…
window.__raf = false;                                 // teardown
```

A loop only re-reads that flag on its *next* tick. By then the following run
had already set it back to `true`, so the previous run's loop resumed —
two loops writing into one array, and the zombie's first delta spanning the
entire gap between runs. Output: **415 frames in a 6.7s window**, where 60Hz
allows 402, and single "frames" of 210–317ms counted as dropped frames.

The impossible frame count is what exposed it, and only because the ceiling
was known: 6700 / 16.67 = 402. Fixed with a generation id that only ever
increases, so a stale loop can never be re-entered, plus an explicit check
that fails loudly if any run reports more frames than 60Hz permits. Corrected
result across 12 runs: 10 with zero dropped frames, 2 with exactly one, none
over 100ms.

**2. The load-cost probe read its total before the total existed.**
`load-cost.mjs` accumulated response sizes from inside an `async` handler:

```js
page.on('response', async (r) => { bytes += (await r.body()).length; });
…
await page.waitForTimeout(800);
console.log(bytes);                                   // many bodies still pending
```

`response.body()` is async, so the handlers were still resolving when the
total was printed. It undercounted by roughly **15×** — and, critically, on
*both* sides of the A/B it was built to measure, so the comparison looked
internally consistent. It reported the lab at 133 KB against a true 2,022 KB
and the site at 2.77 MB against a true 5.61 MB. Fixed by collecting every
body promise and `await Promise.all`-ing before reporting.

**The lesson, which is the reason this is a D and not two fix notes.** Both
probes were wrong in a direction that *supported the conclusion being drawn*
— the zombie loop invented dropped frames right after a change that could
plausibly have caused them, and the byte undercount exaggerated a real
improvement from ~12× to ~32×. Neither was caught by reading the code; both
were caught by comparing the output against a value derivable from first
principles (the 60Hz frame ceiling; the site's own byte total measured a
different way).

**So: before quoting a measurement, name a quantity in it whose correct value
you already know, and check it.** For frame timing that is the vsync ceiling.
For transfer size it is a second page measured the same way. A probe with no
such anchor is not a measurement, it is a plausible number — and this project
quotes numbers precisely so they can be relied on later.

A third, smaller instance of the same family is already recorded in **D37**:
`reverse-test.mjs` cut the drop with `waitForTimeout(1300)` while the
timeline ran at `timeScale` 1.4, so it reported a clean reverse from a point
the playhead had already passed. Same shape — the harness, not the code under
test.

---

### D40 — you cannot decide mid-gesture whether a swipe is a scroll or a drag; `touch-action` has to be right before the finger lands — **FOUND AND FIXED, Stage 12.2 (2026-11-25)**

The Pocket Player's bottom sheet has to dismiss when dragged down, but only
when its content is already scrolled to the top. Otherwise a downward swipe
is a scroll. The direction is not known at `pointerdown`, so the obvious
implementation arms on down and hands the gesture over once the finger has
travelled past a threshold:

```js
// scroller has touch-action: pan-y
onPointerDown  -> armed = scroller.scrollTop <= 0
onPointerMove  -> if (armed && dy > 8) draggable.startDrag(event)
```

**It never fires.** Measured with CDP touch events: of fourteen dispatched
`touchMove`s the handler received **one**. Chrome resolves a vertical pan
into a scroll on the *first* move of the gesture, cancels the pointer stream,
and does not reconsider. The threshold is never reached. There is no
"actually, I'll take this one" after the browser has decided.

So the gesture has to be owned **before it begins**, which means
`touch-action` has to already be correct at `pointerdown` — and therefore has
to be maintained on `scroll`, not computed when the touch arrives:

```js
scrollTop <= 0  ->  touch-action: none   (JS owns the whole gesture)
scrollTop  > 0  ->  touch-action: pan-y  (browser scrolls natively)
```

At the top, JS then runs both branches itself: downward drags the sheet,
upward sets `scrollTop` by hand. The cost is that the first upward flick from
the very top has no momentum; every later gesture is native.

`touch-action: pan-down` would express this declaratively with no JS at all.
Not used: the directional values have patchy Safari support and iOS is the
target, and WebKit cannot be run locally here (see `mobile-v3/README.md` §7),
so it would ship untested on the one engine that matters.

**Two smaller traps inside the same fix**, both worth knowing:

- **`Draggable.startDrag()` declines a drag that starts outside the
  Draggable's `trigger`.** With `touch-action` fixed and all thirteen moves
  arriving, `startDrag()` still left the sheet at `y=0` for the whole
  gesture. The content pull is hand-driven instead; the Draggable keeps the
  grabber and the header.
- **`inertia: true` fights a binary settle.** A sheet's release is
  dismiss-or-return, and the decision is made from distance and velocity. An
  inertia throw on top of that is a second animator writing `y`, and it won —
  a short drag left the sheet stranded at `y=46` instead of snapping back.
  `InertiaPlugin.track()` still supplies the velocity; the plugin just no
  longer animates.

All four behaviours are pinned by `design-review/mobile-v3/sheet-gesture.mjs`,
which drives real CDP touch. Its own first version was wrong in the way D39
describes: it dragged 320px from a point 736px down an 839px-tall viewport,
so the finger left the screen mid-gesture — and the "does NOT dismiss" case
passed because nothing happened at all. A test that cannot fail is not
evidence.

> **Update, 2026-09-03 (Stage 5 continued — mobile declutter pass).**
> `#projects`' mobile/tablet layout was rebuilt: `.portfolio-item` is a
> bordered card, the role/title two-column split (each column wrapping
> independently) became a stacked role-kicker + title, and a 2-line
> `.portfolio-summary` preview fills the collapsed state. Its mobile
> `@media (max-width: 768px)` block no longer just inherits desktop — the
> new base rules use the fluid type scale and a grid header that reads
> right at every width, so 768px `.portfolio-header`/`.portfolio-details`
> overrides were deleted. Measured at 390: **1.08×** (over one screen — it
> scrolls, no `min-height` on `#projects`). The narrow-band D34 concern
> (601–1024 getting a scaled-down desktop) no longer applies to `#projects`
> — its layout is width-fluid now. The still-genuinely-open half is
> `#about`'s desktop timeline and the Experience filmstrip on 601–1024
> *portrait*, if a deliberate tablet art-direction tier is ever wanted.

**Relevant constraint for whoever takes this:** `#my-taste`'s mobile treatment
(the two horizontal swipe rows) is *specifically* a phone idiom, built in the
Stage 5 `#my-taste` pass. Extending `max-width: 600px` upward would push those
rows onto tablets, where there is enough width to show the cards as a grid
instead — so the two options are not symmetric, and the breakpoint-raise is the
weaker one for that section.

> **Update, 2026-09-06 — the record crate joins the "tablets get the
> phone treatment" list.** A friend's iPad couldn't open the crate at all:
> the JS chose the dropdown-vs-takeover path on `window.innerWidth < 768`,
> which is *false at exactly 768px* (iPad Mini / older iPad portrait) while
> the CSS mobile block (`max-width: 768px`, inclusive) had already switched
> the hero to its single-column layout — so the dropdown opened upward from
> an input now near the top of the screen and landed off the top of the
> viewport. Fixed by choosing the path on `matchMedia("(pointer: coarse),
> (max-width: 768px)")`: every touch device gets the full-screen takeover,
> and the JS/CSS 768px boundary now agrees. A `--crate-dig-gutter` centres
> the takeover's shelf + cards in a ~680px column so nothing stretches on a
> landscape tablet. This is the crate's own version of the `#my-taste`
> breakpoint-raise — the takeover is a fine tablet idiom (it's a modal, not
> a scaled-down desktop), so unlike `#my-taste`'s swipe rows there's no
> identity cost. STATUS §2 (2026-09-06) has the full note.

---

### D41 — the pitch fader already works on touch; what is undecided is whether a phone wants a pitch *bend* or a *latching* fader — **DECIDED (2026-12-13): a BEND**

**Owner's call, made on the real phone at the end of Stage 12.5**, which is
where this was deliberately left to be decided rather than argued on paper.
The fader **stays a bend**: release it and it springs back to 0 over
`PITCH_RETURN_SECONDS` (0.4s).

The decision was re-asked at that point and not before, because step 2 changed
the facts the original argument rested on — the strip has **3x the travel**
(18.8px per 1%, up from 6.8), a live readout and a visible scale, so "fine
values are unholdable" was no longer true. The owner still chose the bend.

**Consequence: double-tap-to-reset is CUT, not deferred.** It was listed in
`pitch-fader-plan.md` and held out of step 2 pending this decision, on the
grounds that a control which returns itself to 0 in 400ms has nothing for a
reset gesture to do. With the bend confirmed, that reasoning stands and the
gesture is dropped — it is not outstanding work.

Everything below is the original finding, kept for the reasoning.


Raised by the owner on 2026-11-27 as "a pitch slider to go up and down so we can
use it on mobile devices". The useful finding is that **most of it already
exists and already works with a finger**, so this is a design decision, not a
build.

**What is already there** (`turntable.jsx` Stage 6 Phase 9, shipped on `main`):

| | |
|---|---|
| control | vertical `Draggable` `type: "y"`, `bounds` the fader track |
| range | `PITCH_RANGE = 8` → ±8%, matching a 1210 |
| audio | `audio.setRate(1 + pitch / 100)` on an `AudioBufferSourceNode`'s `playbackRate` — so pitch *and* tempo move together, like a real deck, not a time-stretch |
| keyboard / SR | a real `<input type="range" min="-8" max="8" step="0.1">`, `pointer-events: none`, vertical via the `writing-mode` + `direction: rtl` trick |
| touch target | a `::before` at `inset: -15px -8px` under `@media (pointer: coarse)` — **44×44**, exactly the floor |

**Measured on a Pixel 7 viewport with real CDP touch**
(`design-review/mobile-v3/fader-touch.mjs`): a 40px upward thumb drag reads
**+5.9%**, `window.scrollY` stays at **0** through the whole gesture, and the
handle springs back to **0** within 400ms of release. So the touch path is not
hypothetical and the page does not scroll out from under the finger.

**Two things that did turn up.**

**(a) The SCSS and GSAP disagree about `touch-action`, harmlessly.**
`.turntable-fader-handle` declares `touch-action: none` with a comment saying
that is what stops the page scrolling. The computed value is **`pan-x`** —
`Draggable` writes `touch-action` inline for `type: "y"`, and inline wins. Both
are correct for a vertical control (`pan-x` surrenders only horizontal panning,
which this fader does not use), so nothing is broken; the comment is just
describing a declaration that is being overridden. Do not "fix" the SCSS by
fighting Draggable for it.

**(b) The real question: bend or latch.** On release the fader **springs back to
0** over `PITCH_RETURN_SECONDS` (0.4s) — visually and in the audio, as two
separate tweens (see **B49**, which is exactly this release path getting its
units wrong). That makes it a **pitch bend**, like a CDJ nudge. A real 1210
fader *latches*: you set +2% and it stays until you move it.

Both are defensible and they are not the same product:

- **Bend (what exists).** Self-correcting — a visitor can never leave the track
  detuned, and a portfolio page that plays something a semitone sharp to the
  next recruiter who loads it is a real risk. Rewards a deliberate gesture and
  then tidies up after itself.
- **Latch (what a DJ expects).** Honest to the object being simulated, and the
  only version where the control is genuinely *useful* rather than expressive.
  Costs: it needs a visible readout of the current value (the `<input>` is
  invisible today), a way back to zero that is not "drag it carefully"
  (double-tap to reset is the usual idiom), and it has to survive a pause, a
  track change and a scratch — `endScratch()` already calls `setRate(1)`
  unconditionally, which would silently wipe a latched pitch.

**Recommendation: keep the bend on phones, and spend the Stage 12.4 budget on
reach rather than on latching.** The travel is the actual mobile weakness —
**108px for the full ±8%** (a 122px track less the 14px handle), about 6.8px per percent, which is why a casual 40px
drag lands on 5.9% rather than somewhere musical. Inside the Pocket Player
sheet there is room to make the track taller than it can ever be on the plinth,
and that single change does more for "usable with a thumb" than changing the
release behaviour would. If latching is wanted later it is additive, but it
brings the readout, the reset affordance and the `setRate(1)` audit with it,
and none of those are 12.4-sized.

**Not a Stage 12.3 item.** 12.3 moves the real `turntable.jsx` into the sheet,
and the fader arrives with it for free because it is part of that component.
The decision above only needs making once the deck is in the sheet and the
available height is a known number.

### D33 — "Avenir Next" was never actually self-hosted — sitewide, it was one missing @font-face away from a generic system sans — **FOUND AND FIXED, Stage 10 (2026-09-01)**

`body`'s `font-family` (and a second, independent hardcode on `.portfolio-header`)
declared `"Avenir Next", Avenir, "Helvetica Neue", sans-serif` — a commercial
Linotype/Monotype typeface. No `@font-face`, no `@fontsource` package, nothing
self-hosted anywhere for it. On macOS/iOS, where Avenir Next ships with the OS, this
rendered as intended and looked like a deliberate brand choice. On every other
platform — Windows, most Linux, Android — the browser silently fell through the stack
to whatever generic sans the OS supplies, with no visual signal that anything had
degraded. Hero, About, Experience, Projects and Connect had, in effect, no real
typography system at all; only `#my-taste` (Anton/Oswald/Space Mono, `@fontsource`,
Stage 4 Task 1) was actually self-hosted.

Not found by inspection alone — it reproduces only on a non-Apple machine, so a
screenshot pass run from a Mac would show it working and miss the failure mode
entirely, the same asymmetry the iTunes/iPhone-UA finding (`CLAUDE.md`) already warns
about for a different feature.

**Fixed, Stage 10:** self-hosted Poppins (400 body / 600 display) via
`@fontsource/poppins`, latin/latin-ext subsets only, behind two new
`--font-display`/`--font-body` tokens. Full writeup: `ROADMAP.md` §3 and
`STATUS.md`'s own Stage 10 entries. `#my-taste`'s fonts and the walkman's DSEG7
LCD were confirmed untouched, not overlooked — deliberate, named exceptions, now
commented as such in `main.scss` so a future audit doesn't read them as this same
bug and "fix" them too.

### D12 — the mat is nearly invisible once a record is on the platter

`.turntable-mat` is `inset: 6.5%` of the platter (radius 0.935) and `.vinyl-record` is
92% of the same box (radius 0.920), so with a record loaded the slipmat shows as a **~1.5%
ring** — about 3px at a 400px platter. All the material work on the mat is only visible on
an empty deck.

Not a bug, but it means "the mat" is effectively a loading-state surface. Worth deciding
in **Stage 4** whether the record should shrink (say 86%) so the mat reads as a real
layer, or whether the mat should be simplified because it is almost never seen.

### B10 — "Work Experience" heading is invisible below 768px — **FIXED, Stage 3 Task 2**

Found while auditing font-sizes for Stage 3 Task 1's type scale. `.work-experience h2 {
display: none; }` inside the 768px media query — confirmed rendered: at a 600px
viewport, `.work-title` computes to `display: none`, zero `offsetWidth`/`offsetHeight`.
The section has exactly one heading, so this doesn't hide a duplicate — the section's
name is **completely absent** below 768px, which is most of this site's traffic. Not
B1's bug (that was a contrast failure; this is a display failure) and not caught by B1's
fix since the rule sits in a different block.

**Fixed, Stage 3 Task 2 (2026-08-13).** The heading moved into normal document flow with
`@include section-title`, which carries no `display: none` at any breakpoint — the
768px rule that hid it is dropped, not carried forward. Verified rendered at 480px
(`screenshots/about-timeline-after-480-dark-depth0.png`): "Work Experience" is visible,
centred, above the first panel.

### B11 — a dead slideshow-era rule still sizes the project list's title

`.project-title` (main.scss ~1433, `font-size: 2.5rem; font-weight: 800;`) was written
for the slideshow Q3 deleted (`4ebaaaf`). `portfolio.jsx` reuses the same class name for
an unrelated element — the `<span className="project-title">` inside each collapsed
project row's clickable header — and the newer, scoped
`.portfolio-header .project-title { font-weight: 400; }` only overrides *weight*, not
size, so the old rule's `font-size: 2.5rem` still cascades through by specificity.
Confirmed rendered: the collapsed list's project titles compute to **40px**, next to
`.portfolio-header`'s own 1.3rem/21px context — a visibly oversized line in a list of
short row headers.

Not fixed here. Task 2 should either delete the dead `.project-title` rule outright or
fold its role into `@mixin section-title`/the type scale — the point of Stage 3 is that
neither the class name nor the rule should exist independently once the scale is applied.

### B12 — a shared classname made `.work-experience` silently inherit a fixed height — **FIXED, Stage 3 Task 2**

`about.jsx` sets `className="about-section work-experience"` on the Work Experience
`<section>` — both classes apply. `.about-section` sets `height: 100vh` (correct for
`.bio-section`, the other element that carries it). The **old** `.work-experience` rule
happened to redeclare its own matching `height: 100vh`, so the collision was invisible
and the section behaved correctly by coincidence, not by design.

Stage 3 Task 2's rebuild removed that redeclaration — nothing about a full-bleed
scroll timeline wants a fixed viewport height — and `.about-section`'s `height: 100vh`
immediately took over unopposed, silently capping eight stacked panels' worth of
content (5552px) into a 1092px box. Not visible by eye: `.about-section` is also
`display: flex; align-items: center`, so the overflow doesn't clip, it just renders
outside its own box and corrupts the document flow around it — the kind of bug a
screenshot alone can look fine in and a layout measurement catches immediately.

Found by comparing `.work-experience`'s own `offsetHeight` (1092px) against
`.timeline`'s (5552px) during verification, not by reading the CSS back. Fixed with an
explicit `height: auto; display: block;` override on `.work-experience`, commented in
place with the mechanism so a future edit doesn't reintroduce it by removing the
override the same way the original redeclaration was removed.

### B13 — a fast scroll skipped About's entrance mid-sequence — **FIXED, Stage 3 Task 5**

Task 4's entrance (`ScrollTrigger` with `once: true`, `start: "top 80%"`, no scrub)
started the ~2.9s wipe→name→bio→chips sequence on entering view, but nothing stopped
scroll from continuing past the section while it played — a fast scroll (a real
trackpad flick, not just a synthetic worst case) dragged the page into Timeline
before the sequence finished, cutting it off mid-cascade.

Fixed by holding scroll input itself for the duration of the entrance:
`lenis.stop()`/`start()` for wheel input, a non-passive `touchmove` block for touch
(this project's Lenis runs `syncTouch: false`, so touch scroll is native and
unaffected by `lenis.stop()` alone — checked Lenis's source before relying on
either), and a `keydown` block for `PageDown`/arrow/`Home`/`End`/space. The entrance
timeline itself was changed from a `scrollTrigger`-attached timeline to a plain,
paused one — decoupled from scroll position entirely, not just un-scrubbed — started
by a separate `ScrollTrigger`'s `onEnter` and released by the timeline's own
`onComplete`.

The first implementation used GSAP's native `pin` with a fixed release distance
instead — the brief's literal suggestion — and was abandoned after testing showed it
couldn't be both short and reliable (Lenis's easing is front-loaded enough that a
distance short enough to feel brief was also short enough for one hard flick to
clear), and a clamp-based patch for that fought Lenis's own scroll target closely
enough to leave the section permanently stuck `position: fixed` under specific
frame-timing conditions, reproduced more than once. See `STATUS.md`'s Stage 3 Task 5
entry for the full reasoning and the empirical results (six input speeds/devices)
that shipped this version instead.

### B14 — the same fix nearly made nav clicks captive too — **FOUND AND FIXED, Stage 3 Task 5**

Not live at any point — found during Task 5's own testing before it could ship.
Clicking "Timeline" in the nav from the top of the page scrolls straight *through*
`#about` on the way there (Lenis animates the intermediate scroll positions, it
doesn't teleport), which crosses About's hold trigger the same as organic scrolling
would — without a check, a visitor asking to go to Timeline would have been held
captive for the whole ~2.9s entrance on the way to a section they explicitly asked
to jump to.

Fixed with a small pub/sub in `lib/scroll.js` (`isProgrammaticScrollActive()` /
`onProgrammaticScrollChange()`) that `scrollToSection()` sets around its own
`lenis.scrollTo()` call. About's hold checks it on entry — skipping the hold and
resolving the entrance to its finished state instantly, so nothing is left invisible
for a later visit — and subscribes to catch a nav click that starts mid-hold too
(e.g. clicking "Connect" partway through About's entrance), which needed
`scrollToSection()`'s own `scrollTo()` call to gain `force: true` (Lenis declines
`scrollTo()` entirely while `isStopped`, per its source).

### B15 — the scroll-hold's trigger point ignored the fixed navbar — **FIXED, Stage 3 Task 5 follow-up**

Found from live feedback the same day B13 shipped: "gets pinned to half the page,
can't see the top." Two causes, the second more fundamental than the first:

Overshoot (a real but secondary factor) — ScrollTrigger only notices a crossed
threshold on its next update tick, and Lenis's own easing keeps moving in the
meantime, so real scroll input can carry a measurable distance past `start` before
the hold actually engages. Fixed with a one-time, immediate
`lenis.scrollTo(self.start, { immediate: true, force: true })` right before
`lenis.stop()`.

The real root cause: `start: "top top"` compares the section's top edge against the
*viewport's* y=0 — it does not know about the fixed navbar at all, unlike every
other anchor on the site, which lands at `var(--scroll-offset)` via the blanket
`.content > section { scroll-margin-top }` rule (B3). With Task 4's small 240px
portrait this was invisible, since nothing important lived in that top ~168px band.
Once the portrait grew (this same follow-up, "make the photo bigger"), its top edge
was genuinely landing behind the navbar — confirmed with
`document.elementFromPoint()`, which resolved points in the photo's top ~50px to
the navbar element, not the photo.

Fixed by reading the same resolved `scroll-margin-top` Lenis's own `scrollTo()`
already reads (`lib/scroll.js`), off the outer `#about` wrapper (the element that
actually carries the blanket rule — a direct child of `.content`, unlike
`about.jsx`'s inner `.about-me-section`), and building `start` as a function so it
re-resolves through `ScrollTrigger.refresh()` if the navbar's height steps at a
breakpoint. Verified holding at exactly 168px (1440px width) and 132px (480px
width) — matching `--scroll-offset` at both.

**Amended same day, one more round of live feedback:** landing flush against the
navbar-cleared line was still wrong for a card this tall — top-anchoring it there
could push the card's *bottom* past the viewport's bottom edge, cutting the photo
off there instead ("cutting up the bottom part of the picture... slightly higher
than it should be"). Changed from top-anchoring to centering the card in the space
below the navbar: `navbarHeight + max(0, (availableHeight − cardHeight) / 2)`,
computed directly rather than via ScrollTrigger's `"center center"` (which centers
against the whole viewport, navbar-covered strip included, and would still land the
card too high). Verified landing with 9px clear above and below at 1440px width —
centered, not just cleared.

**Amended again, same day:** even measured-genuine 50/50 centering ("9px above, 9px
below") still read as "a bit higher than it should be" live — a fixed top bar
visually anchors the eye upward, so mathematical center under one reliably looks
high. Added a `TOP_BIAS = 0.65` — 65% of the available slack goes above the card,
35% below — bounded by construction (bottomGap is still a non-negative fraction of
a non-negative slack), so it cannot reintroduce the overflow this same fix was
built to prevent; it just has a smaller visible effect on shorter viewports, where
there's less slack to redistribute. Verified the effect scales with slack across
four viewport heights (900/1000/1100px) before picking 0.65.

**Found in the same testing pass, then fixed on live confirmation:** at 800px
viewport height (a realistic browser-window height, not an edge case), the card was
already 82px taller than the space available below the navbar — independent of
centering, the `Math.max(0, …)` guard stopped the offset from going negative but
couldn't stop the card's own bottom from overflowing when it was simply too tall to
fit. Left flagged-not-fixed initially since the real fix trades against "make the
photo bigger," an explicit request from earlier the same day.

Confirmed hit live on a real 13" MacBook: "the whole section still looks a bit lower
than it should" — measured on the actual machine sizes in play (1280×800, 1440×900,
1470×956, 1512×982, all re-tested at their *real* usable height once browser chrome
is accounted for, ~700-830px rather than the full screen height) and found overflow
of 35-135px at every one of them, not just the 800px case originally flagged.

Fixed with two layers:
1. **CSS** — `.about-me-portrait-wrap`'s width now has a height-derived ceiling
   alongside the existing `30vw`: `min(30vw, calc((100vh - navbarHeight - 2×padding
   - 40px) / 1.3))`, so the portrait's size responds to how much *vertical* room is
   actually available, not just horizontal. `.about-me-section`'s own padding also
   steps down at `max-height: 760px` (a new `--about-vpad` custom property shared by
   both rules, so they can't drift out of sync the way the original bug happened).
   Re-verified at all 7 MacBook-size/height combinations above: every one now clears
   the viewport bottom with 14-35px to spare, where 5 of 7 previously overflowed.
2. **JS safety net** — `onEnter` now checks the section's *actual rendered height*
   against actual available space before engaging the hold; if it's still taller
   (unpredictable text length, a future content change, an untested viewport), the
   hold is skipped entirely and the entrance just plays on its own clock while
   scroll continues normally, rather than trapping the visitor staring at a cropped
   view for ~2.9s with no way to scroll past it. This is what actually resolves the
   mobile case below — even a smaller portrait doesn't leave enough room for the
   full text block on a phone-sized screen, so mobile now relies on this net rather
   than fitting outright.

### B16 — About's text sat flush against the phone's screen edges, no gutter — **FIXED, Stage 3 Task 5 follow-up**

Found in the same live-feedback pass as B15's MacBook re-check: "on mobile I can see
that the text is almost touching the phone borders." Confirmed by measurement, not
just eyeballed — `.about-me-name`'s left edge sat at `x=0`, flush with the viewport.
Root cause: `.about-me-container` uses the `content-column` mixin, which is only a
`max-width` + auto margins with no padding of its own, and `.about-me-section` never
declared any horizontal padding either (only vertical) — nothing anywhere was
reserving a mobile-width gutter. Fixed by giving `.about-me-section` explicit
`padding-left`/`padding-right: var(--space-5)` (24px) at the existing 768px
breakpoint, matching how `.contact-section` already reserves its own horizontal
padding at the section level rather than the inner container. Verified at 24px on
both sides across iPhone SE and iPhone 14 widths.

Mobile's portrait was also shrunk outright in the same pass (`clamp(150px, 38vw,
210px)`, was `clamp(220px, 60vw, 320px)`) per direct feedback ("make the picture
smaller as it doesn't fit properly on screen... crops a lot of the text") — this
alone wasn't enough to make the full card fit a phone-sized viewport (the text block
is the larger, less compressible part of the height budget), which is what B15's JS
safety net above now covers: on a phone, the hold is skipped and the section simply
scrolls past normally instead of holding on a cut-off view.

**Amended, later the same day — mobile actually made to fit, not just gracefully
fail to.** Direct feedback: drop "Test Automation" and "Plays Guitar" from the chip
row on mobile only ("otherwise it doesn't look too neat"), and — explicitly — "pin
it", i.e. make the hold actually engage on mobile again rather than lean on the
safety net every time. Two chips is `display: none` below 768px
(`.about-me-chip--desktop-only`, all 6 still render on desktop) — dropping them out
of layout entirely is what lets `onEnter`'s height check measure the card as short
enough to hold.

Two chips alone didn't close the gap (measured: 686px card against 559-736px
available across the phones tested). Closed it by tightening the rest of the mobile
column, not by touching the two chips further: portrait `clamp(150px, 38vw, 210px)`
→ `clamp(95px, 26vw, 120px)`; the stacked layout's portrait-to-text gap
`--space-6`→`--space-4`; bio and name bottom margins each cut a step; chip padding
and row gap each cut a step; `--about-vpad` gets a third, tighter value specifically
when a viewport is BOTH narrow and short (most phones, since a phone's chrome eats a
bigger fraction of a shorter screen than a laptop's does).

Verified holding (not just fitting) on the phones that matter — matching `scrollY`
before and after the ~3s wait confirms held, a later jump on further input confirms
released:

| Viewport | Card height | Available | Fits | Holds |
|---|---|---|---|---|
| iPhone SE, full (375×667) | 522px | 559px | ✅ | ✅ |
| iPhone SE, chrome-adjusted (375×540) | 522px | 432px | ❌ | skips hold (safety net) |
| iPhone 14, full (390×844) | 538px | 736px | ✅ | ✅ |
| iPhone 14, chrome-adjusted (390×700) | 490px | 592px | ✅ | ✅ |

The one remaining miss is a genuinely extreme case — a small, older phone with
nearly all its screen eaten by browser chrome — where the safety net's fallback
(let it scroll through normally) is the correct behavior anyway, not a gap to keep
chasing.

Same pass: bio paragraph given `text-align: justify` (direct feedback: ragged wrap
edges "doesn't look that clean"), with `text-align-last: center` scoped to mobile
only so the un-stretched final line still matches the section's centered mobile
layout instead of falling back to plain left/start under it. Desktop's last line
stays left-aligned, consistent with the rest of that layout. Confirmed visually that
justify still spaces correctly through `SplitText`'s per-word span markup (the split
persists for the component's whole mounted lifetime, not just during the entrance)
— the inter-word gaps it stretches are ordinary text nodes between the spans, not
absorbed into them.

**Amended again, minutes later — narrowed to three chips.** Direct feedback: "just
keep my education and my location for mobile devices. but keep the PIN" — down from
the four above (location ×2 + education + Loves Music) to three (location ×2 +
education only; "Loves Music" also gained `desktopOnly`). No CSS changed for this
pass, only which chips carry the modifier — the existing tightened spacing already
had more than enough headroom for one fewer chip. Re-verified holding still engages,
now with wider margins on the phones that already fit:

| Viewport | Card height | Available | Fits | Holds |
|---|---|---|---|---|
| iPhone SE, full (375×667) | 485px | 559px | ✅ | ✅ |
| iPhone SE, chrome-adjusted (375×540) | 485px | 432px | ❌ | skips hold (safety net) |
| iPhone 14, full (390×844) | 501px | 736px | ✅ | ✅ |
| iPhone 14, chrome-adjusted (390×700) | 453px | 592px | ✅ | ✅ |

Screenshotted both phones at rest to confirm three chips doesn't read as sparse next
to the extra headroom — it doesn't; the gap to the next section below is a normal
section gap, not a conspicuously empty band.

### B17 — Timeline's "Experience" heading was visible while About was still held — **FIXED, Stage 3 Task 5 follow-up**

Found live, tested on an iPhone 17 Pro: once B16's fixes made the mobile card
genuinely fit its viewport (and re-engaged the hold, per direct feedback), a NEW
problem appeared as a direct consequence — the card no longer filled the screen, and
nothing was reserving the leftover space for it. Timeline's `.work-title`
("Experience") heading, the very next element in the document, became visible in
that leftover space while the visitor was still scroll-held on About, which reads as
broken (two sections' content on screen while supposedly "on" one of them, unable to
scroll away from either).

Root cause: `.about-me-section` (`rootRef` in `about.jsx`, the element the
scroll-hold's height/fit/bias math all measure) was never wrapped in anything that
reserved a fixed amount of screen space — its box was always exactly as tall as its
own content, nothing more. That's fine background behavior for a normal document
scroll, but during a scroll-HOLD it means the viewport can show past the section's
own bottom edge into whatever comes next.

Fixed on the OUTER wrapper, deliberately not on `.about-me-section` itself: `#about`
(`App.jsx`'s bare `<section id="about"><About /></section>`, a different DOM node
one level up from `rootRef`) now carries `min-height: calc(100vh - var
(--navbar-height))` (with a `100dvh` override for mobile browsers' dynamic toolbar).
Putting it there matters — `rootRef`'s own measured height has to stay the TRUE
content height for the fit-check and `TOP_BIAS` centering math (B15) to keep
working; inflating `rootRef` itself would have silently zeroed `TOP_BIAS`'s bias on
*every* viewport, not just short ones, since slack (`available − sectionHeight`)
would never be positive again.

Provably sufficient, not just measured-and-hoped: the hold always lands the card's
top at `navbarHeight + a non-negative bias offset` (`about.jsx`'s own `Math.max(0,
…)` guarantees the offset is never negative). `#about`'s bottom edge sits at its top
+ this min-height, i.e. at `cardTop + (100vh − navbarHeight)`. The viewport's own
bottom edge at the landed scroll position sits at `cardTop − bias + innerHeight`.
Since `bias ≥ 0` always, the viewport's bottom edge is always at or above `#about`'s
bottom edge — Timeline (which starts exactly where `#about` ends) cannot be visible
while held, for any viewport size, any bias value, any content height.

Verified across a proper device matrix, not just the two phones tested earlier
(Playwright's device profiles report realistic already-chrome-adjusted viewport
heights, not full screen):

| Device | Card height | Available | Fits | Holds | Timeline heading visible while held |
|---|---|---|---|---|---|
| iPhone 14 Pro (393×660) | 454px | 552px | ✅ | ✅ | ❌ (no) |
| iPhone 14 Pro Max (430×740) | 466px | 632px | ✅ | ✅ | ❌ |
| iPhone 17 Pro (402×681) | 457px | 573px | ✅ | ✅ | ❌ |
| iPhone 17 Pro Max (440×763) | 518px | 655px | ✅ | ✅ | ❌ |
| iPhone SE 2016 (320×568) | 512px | 460px | ❌ | skips (safety net) | ❌ (scrolled past, not held) |
| Pixel 7 (412×839) | 508px | 731px | ✅ | ✅ | ❌ |
| Pixel 9 (360×732) | 481px | 624px | ✅ | ✅ | ❌ |
| Pixel 9 Pro (427×876) | 513px | 768px | ✅ | ✅ | ❌ |
| Galaxy S24 (360×780) | 529px | 672px | ✅ | ✅ | ❌ |
| Galaxy A55 (480×1040) | 494px | 932px | ✅ | ✅ | ❌ |

9 of 10 hold cleanly with Timeline fully hidden; the one miss (a 2016-era iPhone SE,
320×568) already fell back to the safety net before this fix and still does —
correct behavior, not a regression. Confirmed with screenshots on iPhone 17 Pro and
Galaxy S24 that the reserved space reads as plain background, not a conspicuous
empty gap.

Deliberately applied unconditionally (not gated to "only when holding") — desktop
was already close to filling the viewport so it's invisible there, reduced-motion
visitors never trigger a hold at all so for them it's just a section with generous
breathing room (which is how `.about-section` behaved before Stage 3 Task 4's
redesign anyway), and the mobile-doesn't-fit safety-net case already exceeds one
viewport's height on its own. No case needed the min-height to be conditional.

### B18 — Experience's spine connector never reached the card — **SUPERSEDED, Stage 3 Task 9**

The vertical alternating-spine layout this bug was found in no longer exists —
Task 9 rebuilt Experience as a pinned, horizontally-scrubbed filmstrip (STATUS.md).
Kept below as history; `.experience-connector`/`.experience-item`/the vertical
`--experience-gap` custom property are all gone, not fixed further.

Found in testing, before ship. The connector (the short horizontal line from the
spine to each card) used `width: var(--space-6)` (32px); the card's own inner edge
was positioned via `width: calc(100% - var(--space-7))` (48px). Two different
tokens, picked independently for what was meant to be the same gap — the connector
fell 16px short of the card every time, entirely invisible (a 2px line that doesn't
reach either of the two things it's supposed to visually join doesn't read as
anything, not just as "a bit short"). Confirmed via `getBoundingClientRect()` on
both elements, not just eyeballed — measured a 16px dead gap between the
connector's right edge and the card's left edge on every entry.

**Fixed by removing the second token entirely, not by matching the number.** A
`--experience-gap` custom property, declared once per `.experience-item` (`var(
--space-7)` desktop, `var(--space-5)` mobile), is now the only thing either the
card's width formula or the connector's width formula reads — they cannot drift
apart again the way two independently-chosen tokens already did once. Re-verified
post-fix: connector's right edge and card's left edge measured at the exact same
pixel (768px) on both alternating sides.

### B19 — Capgemini's client badge overflowed and clipped on mobile — **SUPERSEDED, Stage 3 Task 9**

Also specific to the vertical layout's mobile thumbnail width — doesn't reproduce
in Task 9's filmstrip (cards are large enough, and the collision Task 8 separately
found between this badge and an always-visible caption doesn't apply either, since
Task 9's caption only shows on the active card or on hover/focus). Kept below as
history.

Found in the same testing pass, on the mobile screenshot specifically. The
"Capgemini × [McDonald's mark]" lockup, at `--text-xs`, is wider than the mobile
thumbnail it overlays (as narrow as 76px) — it overflowed `.experience-media`'s
`overflow: hidden` and rendered visibly clipped: "apgemini ×", missing its own
first letter and the icon entirely.

Fixed by dropping the "Capgemini" text specifically at the 768px breakpoint,
leaving just "× [icon]" — this isn't a compromise unique to the bug, either: the
role heading right beside/below the thumbnail in the mobile linear layout already
says "Capgemini — Test Engineer", closer to this badge than desktop's alternating
columns ever put it, so the text was already the more redundant of the two even
before it started overflowing. Desktop badge is unchanged. Re-verified: no overflow
at 76px (the narrowest mobile thumbnail width), confirmed by screenshot.

### B20 — Experience's scrub jumped straight to the end instead of scrubbing — **FOUND AND FIXED, Stage 3 Task 9**

Found in testing, before ship — a plain gentle-scroll check (small ticks, generous
pauses, nothing aggressive) still read the track's `x` transform as fully scrubbed
(`-2280px`, the whole distance) on the very first frame the pin engaged, no matter
how carefully the scroll was paced.

Root cause: the pin was built as a standalone `ScrollTrigger.create({ pin: true,
scrub: 0.3, ... })`, with a SEPARATELY created `gsap.timeline({ scrollTrigger: st
})` pointed at that already-built instance. The pin half worked on its own (a bare
`ScrollTrigger.create()` with `pin: true` genuinely pins), which is exactly what
made this hard to isolate from the pin succeeding — but nothing actually wires an
*existing* ScrollTrigger to drive a timeline's scrub that way. The timeline had no
`paused: true` and no real scrub link, so it simply autoplayed to its end the
instant it was constructed.

Fixed per GSAP's own documented pattern: pass the `scrollTrigger` CONFIG OBJECT
directly into `gsap.timeline({ scrollTrigger: {...} })`, which constructs one
correctly-linked trigger internally, rather than building a trigger separately and
attaching it after the fact. Re-verified: gentle scrolling now shows `x` advancing
proportionally tick by tick, matching real scroll input 1:1.

### B21 — tabbing to an off-screen Experience card fought the pin — **FOUND AND FIXED, Stage 3 Task 9**

Found via a real keyboard Tab walk, not assumed. Every card was `tabIndex={0}`
regardless of its current scrub position, so Tab could land on one sitting well
off-screen — transform-hidden by `.experience-viewport`'s `overflow: hidden`, not
actually visible. The browser's native "scroll the newly-focused element into
view" heuristic doesn't know a horizontal CSS transform put it there, so it tried
correcting with a VERTICAL document scroll instead — measured a ~289px unwanted
`scrollY` jump from a single Tab press, visibly fighting the pin.

Fixed by toggling each card's `tabIndex` (`0` or `-1`) from the same per-frame
distance-from-center calculation that already drives the center-focus
scale/opacity emphasis — cards below a visibility threshold (`falloff <= 0.15`)
leave the tab order entirely, so Tab simply never lands on one and the browser
never has a reason to try correcting anything. Re-verified with a real Tab walk
starting from the active card: only small, expected scrollY nudges (a few px,
matching legitimate scrub progress) while tabbing among Experience's own visible
cards; Tab correctly hands off to normal page navigation once nothing else in the
section remains tabbable.

### B22 — Experience's active card sat 150-175px off-center on arrival, and the first fix attempt froze scroll entirely — **FOUND AND FIXED, Stage 3 Task 9**

Reported live, not caught in idle testing — "the pin... doesn't look centered on
my MacBook 13-inch M2." Confirmed at three real MacBook-class viewports
(1280×800, 1440×900, 1512×982): the active card's center sat 150-175px left of
the true window center every time, worse at wider viewports, reproducible with
entirely ordinary scrolling. Root cause: real scroll momentum (Lenis's easing, or
just a normal fast trackpad swipe) routinely carries `scrollY` past the pin's
`start` before it visually engages — the browser doesn't stop the instant a
threshold is crossed. Because `scrub` reads real scroll position directly, that
overshoot became real scrub progress on the very first frame anyone saw the
section pinned, before any deliberate scrub input.

**First fix attempt caused a worse bug.** Copied the technique About's Task 5
hold (and this same task's own initial entrance-pin draft) already use for this
exact class of problem: `lenis.scrollTo(self.start, { immediate: true, force:
true })` inside the pin's `onEnter`. This completely froze scrolling — Playwright
confirmed `scrollY` stuck at an identical value across 15 consecutive wheel ticks,
zero movement. Root cause of THAT: About's hold calls `lenis.stop()` immediately
after its own snap, so nothing can re-enter afterward; this filmstrip's pin never
stops scroll at all (scrub needs to stay live), so an `immediate: true, force:
true` Lenis `scrollTo` fired from INSIDE a scrollTrigger callback that's itself
mid-way through processing a live scrub synchronously re-enters Lenis's own scroll
handling — confirmed by isolating the single line: removing it alone restored
normal scrolling immediately, re-adding it reproduced the freeze on demand.

**Shipped fix never touches real scroll position.** An `ENTRY_BUFFER` (220px) of
scroll is silently absorbed by the timeline itself: every real tween (track `x`,
rail draw, dot motion path) starts at time `ENTRY_BUFFER` rather than 0, so
nothing is scheduled during that window and the track simply holds its pre-scrub
state through it — however much momentum carried the user across `start`, the
first 220px of it produces zero visual movement. Re-verified centered (0.02px off
true center) at all three MacBook viewports after the fix, using the same
aggressive continuous-scroll conditions that originally exposed the bug.

A second, related complaint arrived in the same message — "the images are way too
small... you can barely see anything there" — and turned out to share a root
cause with a genuine sizing bug: `.experience-media` was absolutely positioned and
stretched to fill whatever height `.experience-card` happened to have (itself
stretched to fill an independently vh-clamped viewport height), while card WIDTH
was a separate, independent vw-clamp. Nothing tied the two together, so at some
real viewport widths the rendered photo box came out taller than it was wide — a
portrait crop. Fixed by deriving height from width through one fixed
`--experience-media-aspect` custom property (3:2 desktop, 1.2 mobile) instead of
two independently-guessed clamps, making the mismatch structurally impossible
rather than something that has to be independently re-verified at every
breakpoint (the same discipline `--experience-gap`/`--experience-card-w` already
established elsewhere in this file's history).

### B23 — Experience's pin-engage flash, off-center cards (round 2), and a snap that read as a hard lock — **FOUND AND FIXED, Stage 3 Task 9 follow-up**

Three more live reports arrived together after B22 shipped, on the same section.

**The flash.** "Once you scroll down to experience the interaction is kinda
abrupt... kinda glitchy." The pin's `onEnter` ran `gsap.fromTo(viewport,
{opacity:0, scale:0.96}, {opacity:1, scale:1})`, written under the assumption
that this WAS the section's reveal. It wasn't: `gsap.set()` already puts the
viewport at `opacity:1` once, on mount — measured, `opacity` reads `1`
continuously from ~450px away in normal scroll approach, well before the pin
engages. `onEnter` was re-hiding and re-revealing already-visible content at the
exact moment the section became `position:fixed`, measured dipping to
**opacity 0.844** mid-fade right at that instant — the flash. Fixed by dropping
opacity from the callback; a scale-only settle (`0.985 → 1`) keeps the "it
caught" cue without touching opacity.

**Off-center again, worse.** B22's fix (the `ENTRY_BUFFER`) solved momentum
overshoot, but a separate cause remained: `.experience-section` (the pinned
element) had no `min-height`, so it was only as tall as its own content, leaving
~90px of dead space below it for the whole pin duration on a 900px window. First
attempt — `min-height: 100(d)vh - navbar-height` plus centering title+viewport as
one flex block (the `#about` precedent) — actually made the viewport's own
offset from true center WORSE (582 vs. a true 522), because the title only ever
sits above the viewport, never below it, so centering the combined block still
leaves the viewport itself below the block's center by roughly half the title's
footprint. Landed on centering `.experience-viewport` independently via
`position: absolute; top: calc(50% - height/2)`, title left in normal flow at
the top, entirely decoupled from where the viewport centers. Deliberately not
`transform: translateY(-50%)` — `experience.jsx` runs `gsap.set/to` with `scale`
on this same element, and GSAP's own inline `transform` write silently
overwrites a stylesheet transform the instant either runs (confirmed: tried
`translateY(-50%)` first, watched it snap back to the top the moment
`gsap.set()` fired on mount). `top: calc(...)` never touches `transform`, so
nothing conflicts. Also caught in the same pass: the `min-height` needed
`box-sizing: border-box` — without it the section rendered 820px against a
756px `min-height` (the 64px gap exactly matching top+bottom padding), the same
gotcha `.navbar` already carries a comment about. Re-verified at three real
viewports post-fix, card-center-vs-true-center: 1440×900 → 0.01px, 1280×800
(MacBook 13" M2, the viewport named in both rounds of feedback) → 0.02px,
390×844 → 0.0px.

**The snap.** "I get in between years and then it locks... doesn't feel that
natural." The snap used `SIGNATURE_EASE`, which by design (see its own comment
in `lib/gsap.js`) front-loads almost all its motion into the first third of the
duration — the right character for instant UI feedback, but for a scrub settling
to rest it reads as a lunge-then-hold. Added a second `CustomEase`,
`filmstripSettle` (`cubic-bezier(0.215, 0.61, 0.355, 1)`, standard
"easeOutCubic"), spread evenly across the duration instead of front-loaded, and
raised snap duration `0.3s → 0.45s`. Verified by sampling the track's live
transform every 20ms through a stop-and-settle: the new curve still moves
visibly in its final ~100ms rather than reading as an instant stop. Flagged as
the hardest of the three to fully close with a number — it's a feel complaint —
so this is the direct, verifiable half of the fix; worth a real live re-check.

Full forward/backward scrub re-verified after all three fixes (all six entries,
both directions, matching role names in order), pin-release into `#my-taste`
re-confirmed reachable, lint and build both clean.

### B24 — site-wide scroll had an ~824ms input-to-settle lag — **FOUND AND FIXED**

Live feedback, page-wide rather than tied to one section: "the render when we
scroll down is not that smooth." Measured both plausible causes before
touching anything, since jank and lag need opposite fixes and "not smooth"
doesn't distinguish them:

Frame timing ruled out first — a CPU-throttled (4x) rAF-delta trace across a
full top-to-bottom scroll (871 frames) showed zero frames over the 16.7ms
budget, worst case 17.7ms. Not a rendering-performance problem.

Input lag confirmed instead: `smooth-scroll.jsx` constructs its `Lenis`
instance without an explicit `lerp`, so it ran at Lenis's own default (0.1).
A decisive 5-tick wheel gesture (finished by ~64ms) took **824ms** to settle
within 1px of its final scroll position — measured by polling `scrollY`.
That's the complaint: not choppy, syrupy — the page keeps visibly coasting
for the better part of a second after the user stops interacting.

Fixed by setting `lerp: 0.2` explicitly. Same measurement, same gesture:
**463ms** to settle, a 44% cut, while still keeping visible momentum (not
tuned close to 1:1 native scroll, which would remove the reason Lenis exists
here at all). Bracketed with 0.18 (519ms) and 0.25 (368ms) before landing on
0.2 as the middle point — this is a feel tuning, not a bug with one correct
answer, so it's worth a live gut-check.

Re-verified nothing keyed off the old implicit default: About's scroll-hold
(a hard `lenis.stop()`, unrelated to lerp) still plateaus correctly ~2.9s;
Experience's pin/scrub (Stage 3 Task 9) still scrubs and snaps correctly both
directions, all six entries; frame timing re-checked post-change, unchanged.

### B25 — `#my-taste`'s new layout overflowed the viewport at phone widths — **FOUND AND FIXED, Stage 4 Task 1**

Caught by the mobile screenshot the task's own verification step asked for, not
by the desktop one — support-act names and setlist rows bled off both edges of
a 390px viewport. Two compounding causes, both already-documented gotchas in
this file recurring in new selectors:

1. **`.my-taste-setlist-item`'s flex row had no `min-width: 0`.** Flex items
   default to `min-width: auto`, which means "never shrink below my own
   content's intrinsic width" unless overridden. A long track/artist
   combination ("I Ran (So Far Away) - Single Edit" × "A Flock Of Seagulls")
   doesn't fit one line at phone widths, and without the override the row
   refused to shrink or wrap — it just overflowed instead. Fixed with
   `flex-wrap: wrap` on the row plus `min-width: 0` on the two text children,
   so the artist drops to its own line when it doesn't fit.
2. **That overflow cascaded.** Nothing on this page clips `overflow-x`, so the
   oversized setlist row silently widened what every OTHER child in the
   section measured "100%" against — the support-act list overflowed too, even
   though its own `flex-wrap` was correctly configured and not itself at
   fault. One root cause, two visibly broken lists.
3. **Fixing it exposed a second, unrelated bug**: adding horizontal padding to
   `.my-taste-section` (itself needed regardless, content shouldn't touch the
   true edge) revealed the section had no `box-sizing: border-box` — the exact
   gotcha `.navbar` and `.experience-section` (`B23`) already carry comments
   about, a third time now in a third file. `width: 100%` (from the
   `content-column` mixin) plus content-box padding rendered the section
   48px wider than its own container (measured: 438px on a 390px viewport,
   exactly 100% + 2 × 24px). Fixed the same way as the other two.

Re-verified with zero overflow at 320/375/390/480/768/1024/1440px, and via a
full DOM sweep for any element crossing the viewport's left/right edge (none,
post-fix — 17 elements flagged before). Worth carrying forward as a pattern:
any new section using `width: 100%` (directly or via `content-column`) needs
`box-sizing: border-box` the moment padding is added to it, and any flex row
holding two pieces of unpredictable-length text (not a fixed label) needs
`min-width: 0` on its shrinkable children from the start, not discovered via a
mobile screenshot after the fact.

### B26 — `#my-taste`'s headliner photo placeholder was visually invisible in dark theme — **FOUND AND FIXED, Stage 4 Task 2**

Found by looking at the first screenshot, not by measurement — the headliner
card's placeholder photo slot rendered as a near-black rectangle
indistinguishable from the card behind it. Root cause: the placeholder reuses
`colorwayFor(id)` + `var(--vinyl-N)` exactly as `vinyl-record.jsx` does (per
the task's own brief — don't invent a second tinting mechanism), and this
particular headliner's id hashes to colorway 1, `--vinyl-1`, main.scss's own
"classic black." That's deliberately near-invisible against a dark turntable
deck — correct there — but the same token reused as a large flat rectangle
next to `#my-taste`'s own card background (also dark in dark theme) reads as
a missing/broken box instead of "black vinyl." A small record label never has
to solve this; a large placeholder rectangle does.

Fixed without touching the tinting mechanism at all (the brief's own
constraint): added a theme-derived, low-opacity inset border to every photo
slot — `box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--text-color)
38%, transparent)` — so a slot's own boundary reads clearly regardless of how
close a given colorway lands to the card behind it. `colorwayFor` and
`var(--vinyl-N)` are unchanged; only the slot's own edge got a border.

A second pass, same screenshot: the headliner name (Anton, the card's most
important text after the photo) read visually small relative to how much
card it was competing with. Traced to the photo slot's own `aspect-ratio`:
started at 4/5 (poster-portrait), which ate almost the entire card's height
and crowded the name into a thin strip at the bottom. Changed to 4/3 and
raised the name's font-size clamp
(`clamp(1.75rem,3.4vw,2.75rem)` → `clamp(2rem,4.2vw,3.5rem)`) so the name
carries some of "headliner reads as dominant" too, not just the photo.

Not a contrast-ratio bug in the WCAG sense — re-measured directly (not
eyeballed) after fixing a separate bug in the *measurement itself*: computed
colors from a `color-mix()` value at rest return as `color(srgb 0.91 0.91
0.93)` (0–1 scale), not `rgb(232, 233, 238)` (0–255) — the exact notation
gotcha `D8` already documents. A first pass parsed those digits as if they
were already 0–255 and reported 1.12:1 (i.e., "invisible") for text that was
clearly legible in the screenshot sitting right next to that number.
Corrected the parser to detect and scale `color(srgb ...)` values; real
contrast is 15.10–15.43:1 for primary text, 6.79–6.82:1 for secondary, both
themes — comfortably passing, nowhere near the failure the unfixed script
reported. Recorded here so the next contrast measurement in this codebase
checks for this notation before trusting a low number.

> **Update, Task 3 (2026-08-15) — border fix explicitly re-evaluated, kept.**
> Task 3's brief asked directly: now that real duotoned photos sit in these
> slots instead of a flat fill, is the border still earning its keep, or was
> it only ever a placeholder-era patch? **Kept, not silently carried over.**
> Reasoning: the border is no longer needed for the *happy path* — a real
> photo has its own luminance variation that reads as a visible edge against
> the card regardless of colorway — but Task 3 introduces a live failure mode
> that didn't exist before (a present image URL that fails to load, `onError`)
> which lands on the exact same flat-`--vinyl-N` fallback this bug was
> originally about. Confirmed directly, not assumed: forced the headliner
> (id hashes to colorway 1, same "classic black" case as the original bug)
> into that fallback via a mocked API response and screenshotted both themes
> — the border is what keeps that fallback card's edge legible, dark theme
> especially. Applied unconditionally (not just when the fallback renders) on
> purpose, so a slot never visibly changes shape between its image and
> fallback states.

### B27 — `#my-taste` photos: ~2 in 5 landed on a plain gray duotone wash — **FOUND AND FIXED, Stage 4 Task 3.6**

Direct user feedback: some album/artist photos in `#my-taste` rendered visibly gray
instead of colored. Root cause: every photo gets `grayscale(1)` then a color wash
blended back on top via `mix-blend-mode`, using whichever `--vinyl-N` token
`colorwayFor(id)` assigns. Two of `colorwayFor`'s five tokens — `--vinyl-1` ("classic
black") and `--vinyl-5` ("marbled smoke") — are *deliberately* near-neutral, correct for
an actual vinyl pressing on the turntable elsewhere on the site, but there's barely any
color in them to blend back onto a photo. With five roughly even buckets, ~2 in 5 photos
hit this by construction, not chance — confirmed live: Oasis's own real artist id (the
headliner in this session's data) hashes to `colorwayFor` 1.

Fixed scoped narrowly, per the brief: `colorwayFor` itself is untouched (still correct
for the turntable's own `VinylRecord`, byte-for-byte unchanged). Added
`photoColorwayFor(id)` (`vinyl-record.jsx`) — the *same* `hash32(id)` mixing, remapped
into 3 buckets instead of 5, restricted to the tokens that read as genuinely colored on
a photo: amber (`--vinyl-2`), oxblood (`--vinyl-3`), midnight blue (`--vinyl-4`). Not a
second hash implementation, just a narrower output range on the existing one.
`my-taste.jsx`'s `PhotoSlot` is the only call site that changed, from `colorwayFor` to
`photoColorwayFor`.

Verified two ways: a standalone reimplementation of both functions run against ~20 real
and synthetic ids confirmed `photoColorwayFor` never returns 1 or 5 (bucket distribution
6/6/8 across the sample — no lopsided skew toward one of the three), and that
`colorwayFor`'s own output space is completely unaffected by the change (the same ids
that hash to 1 or 5 under `colorwayFor` still do). Live screenshots, both themes, confirm
no gray photos across the wall or the setlist's thumbnails.

### B28 — `#my-taste` setlist card overflowed 8-11px at 1024/768px — **FOUND AND FIXED, Stage 4 Task 3.6**

Introduced and fixed within the same task. Task 3.6's own rebuild of the crate's setlist
card added `.my-taste-card--setlist { width: 100%; }`, reasoning it was a harmless,
explicit statement of what the layout already did implicitly. Measured live instead of
assuming: it caused 8px of horizontal overflow at 1024px, 11px at 768px.

Root cause — the fourth occurrence in this codebase of the "`width: 100%` + margin or
padding" overflow class `.navbar`'s and `.experience-section`'s own comments already
document (previously also `#my-taste`'s own section wrapper, Task 1, `FINDINGS.md` B25):
`.my-taste-crate`'s flex `align-items: stretch` default already sizes the card to fill
the container's width *minus* the card's own margin (`--space-3`, `.my-taste-card`'s own
rule); an explicit `width: 100%` on top of that claims the *full* container width in
addition to that same margin, so the card's true footprint (width + margin) exceeds its
container by ~24px. Only visible at 1024/768px — at 1440/1280px there's enough slack
around the section's own `max-width`-capped content column to absorb it invisibly, which
is exactly why a visual check alone didn't catch it.

Fixed by deleting the `width: 100%` declaration — flex `stretch` was already correct
without it. Re-verified 0px overflow at all 8 widths this project checks, 320–1440px.

### B29 — Experience's title overlapped the cards on real windowed-browser heights — **FOUND AND FIXED**

Live report: "the experience title is overlapping the display cards." Reproduced and
measured, not just eyeballed — at a set of ordinary windowed-browser heights (not
exotic ones — a laptop's *visible* content height after browser chrome routinely lands
well under its full screen height), `.experience-title`'s bottom edge sat BELOW
`.experience-viewport`'s top edge:

| Viewport | Overlap |
|---|---|
| 1440×800 | 31px |
| 1440×700/660/600 | 55px |
| 1280×800 (MacBook 13" M2 — the reference size `STATUS.md`'s own B15/B22 history
  already uses) | 13px |
| 1280×700/600 | 55px |
| 1024×768 | 0.25px |
| 1024×660 | 54px |
| 768×700 | 5.5px |
| 390×600 | 21px |
| 320×568 | 14.5px |

Root cause: Stage 3 Task 9's own centering fix ("id like to center the cards more to
the middle") absolutely-positioned `.experience-viewport` and centered it via
`top: calc(50% - height / 2)` against `.experience-section`'s TOTAL height —
deliberately blind to the title, which sits above it in normal flow. That's safe only
as long as the section is tall enough that a section-center offset always lands below
the title's real flow height. It isn't, reliably: `--experience-vp-height` is a fixed
formula independent of viewport height, while the section's own height
(`100vh - navbar`) shrinks with the window — so on a short-enough window the
mathematically-centered box rises above the title.

Fixed structurally, not by clamping `top` against a second guessed pixel floor (which
would repeat the exact "two guessed numbers drifted apart" mistake
`--experience-vp-height`'s own comment already warns about): `.experience-section` is
now a flex column (title, `flex-shrink: 0`, always first; a new
`.experience-viewport-shell`, `flex: 1 1 auto; min-height: 0`, absorbing whatever
vertical space is actually left). The shell centers the untouched, still-exactly-
`--experience-vp-height`-tall `.experience-viewport` within that real, browser-computed
remainder — real layout arithmetic instead of a number that has to be re-verified by
hand at every breakpoint. `.experience-viewport` itself, and everything inside it
(track/rail/cards, the tuned `--space-7` headroom math the rail's alignment depends
on), is unchanged — only where the box sits moved, not its own size or the mechanism
GSAP scales for the pin-engage flourish.

Re-verified: 0px overlap at all 17 width/height combinations above (including the
worst ones), 0px overlap sampled continuously through an actual scroll-driven pin
engagement (not just a hash-jump snapshot), 0px new horizontal overflow at the
project's usual 320–1440px sweep, the reduced-motion `ExperienceStatic` fallback
unaffected (plain document flow, no absolute positioning to begin with), and the
pre-existing ~13px rail/date-badge vertical offset confirmed unchanged (present
identically before this fix — not something this touched). Screenshots:
`b29-experience-title-overlap-fixed-macbook13-{dark,light}.png`.

**Update (2026-09-01):** the `.experience-viewport-shell` spacer this fix
introduced was itself retired. It centred *only the viewport* in the room below
the title, so on any screen taller than the content the title floated 87–122px
above the cards (live feedback: "center the slide cards in the middle, title on
top"). After three passes that session — centre the pair as one unit → bias it
up → **top-align it** (`justify-content: flex-start`, small top padding, no
spacers) — the title is now always the first flow child above the viewport with
a real margin between them, so it structurally cannot overlap the cards. B29
stays fixed regardless of which of those arrangements is live. Full writeup:
`STATUS.md`, 2026-09-01 dated entry.

### B30 — `#my-taste`'s pin never engaged on a fresh page load — **FOUND AND FIXED**

Live report: "when we reload the page and we scroll down the section is not pinned."
Reproduced with Playwright (fresh navigation, then realistic wheel-driven scroll down to
the section, sampling `getBoundingClientRect().top` continuously — the same
implementation-agnostic method Task 4's own B-history already established, since this
site's transform-based pinning never flips `getComputedStyle().position` to `"fixed"`):
confirmed live — no plateau at all, `top` just kept decreasing in lockstep with
`scrollY` the entire way through, exactly as reported.

Root cause, isolated with a live `ResizeObserver`/poll instrumentation pass (not
guessed): `#my-taste`'s own `ScrollTrigger.create({ pin: true, ... })` runs inside an
effect gated on its Spotify fetch resolving — a variable-timing async event, not a fixed
point in the mount sequence. `pin: true` measures the trigger's start/end position and
builds a pin-spacer sized to the section's height ONCE, at that exact moment. A body-
height poll showed the page's total height was still growing for roughly 80ms *after*
`#my-taste`'s own pin-spacer had already been created — traced to this section's
self-hosted, section-scoped webfonts (Anton/Oswald/Space Mono, first used starting here)
finishing their swap-in a beat after first paint and reflowing the card/track text taller
than the pre-swap fallback-font layout. The cached pin measurement (`self.start`) ended
up ~144px short of the section's real, settled position — enough that the whole
`end: "+=200"` engagement window was consumed by the time the visitor's continued scroll
actually reached the section, which reads exactly as "the pin never engages." (A second,
related risk confirmed in the same pass but not the actual trigger here this time:
`experience.jsx`'s own pin-spacer, built unconditionally on mount, can also insert and
shift later content after a downstream section's trigger was created — the fix below
covers that class of bug too, not just this one instance of it.)

Fixed in `smooth-scroll.jsx` (the one place that already owns `ScrollTrigger`'s lifecycle
for the whole app), not `my-taste.jsx` alone — a page-wide `ScrollTrigger.refresh()`
re-measures *every* currently-registered trigger, so this self-heals any section's stale
pin, not just this one. Two triggers, debounced together (200ms — comfortably past the
~80ms of post-creation growth measured live): `document.fonts.ready`, targeting the
confirmed mechanism directly, and a `ResizeObserver` on `document.body` as the general
safety net for anything else (a future section, a slow image without a reserved
`aspect-ratio`, another sibling's pin-spacer) that shifts total page height after a
trigger already exists.

Re-verified: fresh-navigation + realistic wheel-scroll repro now shows a genuine
plateau — `top` frozen while `scrollY` also stays frozen (the entrance's own
`lenis.stop()` hold), then both resume together once the cascade completes and the pin
releases. Re-ran a 5-second `document.documentElement.scrollHeight` poll to confirm the
new `ResizeObserver` doesn't loop against its own `ScrollTrigger.refresh()` calls —
settles once and stays flat. Full-page console/pageerror sweep across a complete
top-to-bottom scroll: clean. `npm run lint`/`npm run build` unaffected (baseline 7
errors/2 warnings held).

### B31 — `#my-taste`'s setlist rows could orphan the track index onto its own line — **FOUND AND FIXED**

Found investigating a live screenshot report (mobile, 390px) of the setlist rows'
wrapping looking cramped. Measuring the actual rendered boxes (not re-trusting the
"expected, deliberate" read `FINDINGS.md` B25's own wrap fix already established) showed
something worse than tight spacing for a long track title ("I Ran (So Far Away) - Single
Edit"): the row's three children (index, track, artist) were three *independent* flex
items on `.my-taste-setlist-link`'s own `flex-wrap`. The browser measures each item's
max-content width to decide what fits per line; the index+track pair didn't fit
together, so they landed on separate lines — the index number ("4") rendered alone,
orphaned above its own track name, not merely "the artist wrapped down."

Fixed by grouping index+track into one nested flex unit
(`.my-taste-setlist-main`, `my-taste.jsx`/`main.scss`) so they're a single atomic item on
the outer row's flex-wrap — they can no longer split from each other; only the artist
(still independent) drops to its own line when the row doesn't fit, and the track's own
text still wraps internally via its existing `min-width: 0`. Also bumped the row's
`gap`'s row-gap term (`--space-2` → `--space-3`) — before this, a wrapped line sat the
same 8px from the line above it as from the row's own bottom padding to the divider
below, so a two-line row didn't visually read as "this is still one row." Only the
row-gap changed; column-gap (single-line spacing, the common case) is untouched.

Re-verified live at 390px with real box measurements: every row's index+track now share
one line (or index+track's first line, if the track itself wraps internally) — no
orphaned index at any of the five real tracks tested. `npm run lint`/`npm run build`
unaffected.

### B32 — `#my-taste`'s pin-hold silently skipped itself on ordinary desktop window heights — **FOUND AND FIXED**

Live report, after B30 had already shipped: "I asked you to pin the section when I
scroll down so I can see the animation" — on a normal desktop window, not mobile. Ruled
out a B30 recurrence first (an automated check against both local dev AND the live
production site showed a clean pin-and-hold at 1440×900, including under an aggressive
fast-flick scroll), which meant something else was going on. Found live, testing across a
range of ordinary (not maximized-fullscreen) window heights at 1440px wide: `onEnter`'s
own "don't trap the visitor" safety net (`sectionHeight > available`) compares this
section's height — fixed at ~631px, it doesn't shrink with the window — against
`window.innerHeight - navbarHeight`. That comparison passes fine at 900px tall (available
756px), but FAILS at 700px (available 556px), 660px (available 516px), and 600px
(available 456px) — all three genuinely ordinary browser-window heights (the same
reference range `FINDINGS.md` B29 already used for Experience's own overlap bug), not
edge cases. On any of them, the safety net's strict check silently took the "don't hold"
branch: the entrance cascade still played, but scroll was never actually captured, which
reads exactly as "the pin isn't working" to a visitor on a completely normal laptop
window.

Fixed by widening the safety net's own tolerance rather than removing it — the underlying
concern (a section dramatically taller than the viewport trapping a visitor against
content mostly cut off) is still real at the extreme end, just not at the 22-38% overflow
these three ordinary heights actually produce. `SAFETY_NET_OVERFLOW_ALLOWANCE = 1.6`
(`my-taste.jsx`): the hold now engages as long as the section is under 60% taller than
the available space, comfortably covering the whole 600-900px range measured live while
still bailing out on a genuinely pathological short window (e.g. ~480px tall, ~88% over,
still skips the hold).

Re-verified live at all four heights (900/700/660/600px, 1440px wide): every one now
shows a genuine hold (`getBoundingClientRect().top` frozen at 144px — navbar height — for
dozens of consecutive samples) followed by a clean release once the cascade completes.
`npm run lint`/`npm run build` unaffected. Note: `about.jsx`'s own hold carries the
identical strict-threshold pattern this bug came from — not touched here (out of scope,
this report was specifically about `#my-taste`), but worth the same live height sweep
before assuming it's fine.

### B33 — `#projects` overflowed the mobile viewport by exactly 2×`--space-6` — **FOUND AND FIXED, Stage 3 Task 10**

Introduced and caught within the same task, not a pre-existing bug. Reconciling
`.portfolio-section`'s content column to the shared `--content-width` token (per the
brief) meant adopting `@mixin content-column`, which sets `width: 100%` — the OLD rule
had no explicit `width` at all, so its own `max-width: 800px; margin: 0 auto;` relied on
`width: auto`'s built-in behaviour of subtracting padding automatically. Combined with
this same rule's own `padding: var(--space-6)` (32px) under the default `content-box`,
`width: 100%` plus that padding adds up to MORE than 100% of the available width — the
exact `box-sizing` gotcha `FINDINGS.md`/`STATUS.md` already document for `.navbar`
(Stage 0 Task 5): no global reset exists in this file, so it's opt-in per rule that
combines `width: 100%` with its own padding. Measured live: 454px `scrollWidth` against a
390px `clientWidth` — 64px of horizontal overflow, exactly 2×`--space-6`'s 32px. Fixed
with an explicit `box-sizing: border-box` on `.portfolio-section`. Re-verified: 390 = 390,
zero overflow, both the section's collapsed default state and with a row open.

### B34 — `.portfolio-header`'s hover `scale` had always been slightly broken, and a Flip requirement made it visible — **FOUND AND FIXED, Stage 3 Task 10**

`.portfolio-header:hover` has carried `scale: (1.1)` since before this task — confirmed
live it actually parses and applies (computed `scale: 1.1`, the parens are stripped, not
a syntax error) — scaling the whole `justify-content: space-between` header row 10%
larger on hover. Harmless before this task because nothing constrained the row's
overflow, so the extra 10% simply spilled silently past the row's own box. This task's
own Flip-based accordion swap needed `.portfolio-item` (the row) to be `overflow: hidden`
so the height tween reads as a clean reveal instead of content spilling past the row
mid-animation — and that same `overflow: hidden` now also clips the *header's* own
pre-existing hover scale, visibly cutting off the start and end of the title/role text
(confirmed live: "Harmoni - Music Dating App" rendered as "armoni - Music Dating App",
missing its first character, "FrontEnd Developer" missing its last three). Fixed by
removing the scale from the hover rule rather than working around the clipping — a whole
text row growing 10% on hover was an odd effect in its own right, independent of this
interaction, and the rule's remaining `opacity`/`color` change plus this same task's new
left-edge accent bar (`::before`, `scaleY` 0→1) is a complete hover treatment without it.
Re-verified: hover no longer clips either row, both project titles and role labels
render in full.

### B35 — `#projects`' Flip swap animated toward a target that was already stale by the time it started — **FOUND AND FIXED, Stage 3 Task 10.1**

Follow-up brief reported the Flip swap "doesn't feel smooth," naming two suspected
causes (missing/default duration+ease, `Flip.getState()` scoped to only the clicked
row). Neither matched the tree: duration/ease were already explicit (just the wrong
values — `0.5`/`SIGNATURE_EASE` vs. the intended `0.4`/`power2.inOut`), and
`getState()` was already scoped to the whole list, not just the toggled row. Live,
per-frame tracing (`getBoundingClientRect()` + inline-style snapshots on an uninvolved
sibling row, sampled every frame across the swap) found two real, different causes
instead:

1. **Not a bug — a Playwright test artifact.** The first trace showed a sibling row
   jump 677px instantly, before any tweening began. Cause: the clicked row's header sat
   below the 900px test viewport, and Playwright's own `.click()` auto-scrolls
   off-screen targets into view before dispatching — a real page scroll, unrelated to
   Flip. Confirmed by dispatching the click directly in-page (bypassing Playwright's
   actionability scroll): `scrollY` never moved. Never visible to a real visitor.
2. **The real bug.** `Flip.from()` re-measures its "after" target synchronously, inside
   the same click handler as the `flushSync()` commit — before the browser has settled
   the newly-mounted `<video>` element's real rendered size on that first layout pass.
   `.portfolio-video` was `width: 100%; height: auto` with no reserved size, so the box
   Flip measures at that exact synchronous instant is smaller than the row's true
   eventual height. Flip tweens correctly toward that (wrong, too-small) target, then the
   row's real natural height applies the instant the tween's own inline overrides
   release — landing as an abrupt, un-eased ~210px snap independent of any duration/ease
   tuning. Confirmed via frame trace: the video's own `readyState` was already `4`
   (fully loaded) by the first sampled frame, ruling out "the video loads mid-tween" as
   the mechanism — the race is in Flip's own synchronous measurement timing, not in how
   long the video takes to load.

Fixed: `duration: 0.4`/`ease: "power2.inOut"` (matching the brief's own cited mockup
values) and `absolute: true` (GSAP's documented fix for list/accordion Flips —
decouples animating rows from native document flow so siblings move off Flip's own
computed delta instead of fighting native reflow) on the `Flip.from()` call; verified
`absolute: true` alone fixed the tween's own shape (confirmed monotonic power2.inOut via
frame-to-frame deltas) but did NOT fix the terminal snap, which is what proved it was a
second, independent cause. The snap itself closed by giving each project's real,
`ffprobe`-measured video dimensions (`videoWidth`/`videoHeight`, ranging 1.78:1–2.06:1
across the four videos — not a guessed uniform 16:9) as HTML `width`/`height`
attributes on the `<video>` element (`projectsData.js`, `portfolio.jsx`) — these
establish intrinsic aspect-ratio synchronously at layout time regardless of load state,
so Flip's synchronous read is already correct on its first measurement. Re-verified:
same per-frame trace with the scroll artifact isolated out shows one continuous,
monotonic curve open and close, ending exactly on the true final value, no residual
jump, in both directions.

### D15 — `RESEND_API_KEY` has been live on Railway, contradicting this project's own outstanding-tasks checklist — **DOCS CORRECTED, Stage 3 Task 11**

Found while rebuilding `#connect`'s form logic (Stage 3 Task 11), whose own brief
warned the contact form "has been returning 503s" and asked for the fail-closed path
to be implemented if the key turned out to be unset. Read `server.js`'s `/api/contact`
route directly rather than trusting that framing: it already fails closed correctly —
`if (!RESEND_API_KEY) return res.status(503)...` runs before anything else in the
handler, with a specific, honest visitor-facing message, no fake success path. Whether
that branch is *currently* live is a runtime fact, not something readable from the
source, so it was checked empirically: an empty JSON payload POSTed directly to
`https://api.diegodamian.com/api/contact` is safe to test with either way (the key
check runs before validation, so this never reaches Resend regardless), and it
returned **`400`** — *"Name, email, and message are all required"* — not `503`. That
response is only reachable once the key check has already passed. Confirmed further
by a real end-to-end test submission through the local dev server, which returned
`{ ok: true }` and landed in the real configured inbox.

This directly contradicts **two** things at once, both of which pointed the same
(wrong) direction: this file's own `STATUS.md` §4 "Outstanding manual tasks" table,
which listed `RESEND_API_KEY` as unset with "Contact form returns 503 until this
lands," and the task brief itself, which was written assuming the same. Neither was
lying — someone set the key on Railway (a dashboard action, outside this repo, with no
commit to catch it) and nothing in this project's own docs got updated to reflect it,
so the next brief was written against stale state. Corrected in `STATUS.md`'s own
outstanding-tasks table (checked off, with this entry's own explanation) rather than
silently deleted — the mismatch itself is the useful part of the record, the same
reasoning already applied to every brief/tree mismatch logged elsewhere in this file.

The fail-closed path itself was still verified independently, not left as "presumably
correct since the code reads right": a second, isolated `server.js` instance was
started on a separate port with `RESEND_API_KEY` explicitly cleared, and it returned
exactly the documented `503` and message. So both states — key live (today's reality)
and key absent (whatever briefs and stale docs assumed) — are now confirmed correct,
not just one of them.

### B36 — `.portfolio-list` collapsed to 0px height for the whole Flip tween, shifting `#connect` and the footer with it — **FOUND AND FIXED, Stage 3 Task 10.2**

Found while building the scroll-into-view feature (Task 10.2), which needed
document-level geometry to stay stable during the ~400ms Flip tween — it wasn't.
`.portfolio-list` has no explicit `position` (defaults to `static`) and no height of
its own; it's sized purely by its children's normal-flow contribution. Task 10.1's
`absolute: true` takes every `.portfolio-item` out of flow **simultaneously** for the
tween, so with nothing pinning the container, it lost all of that contribution at
once. Confirmed live with a frame-by-frame poll: total document height dropped by
~895px the instant the tween started and didn't recover until it finished, with
`#connect` and the footer shifting upward the entire time to fill the gap — a real,
page-wide reflow running underneath the whole interaction, independent of anything
scroll-related. It had no way to surface before this task, since nothing previously
depended on document-level geometry staying stable mid-tween — Task 10.1's own
verification measured a single row's position relative to its immediate siblings, not
the page as a whole. Fixed with GSAP's own documented pattern for this exact Flip +
`absolute` + accordion combination: lock the container to a fixed pixel height for the
tween's duration (whichever of the before/after states is taller, so a taller
incoming row isn't briefly clipped right as Flip's own cleanup returns children to
flow), release it in `onComplete`. Re-verified: total document height stays constant
throughout the tween, confirmed via the same frame-by-frame poll.

### D16 — opening or closing an accordion row moves `window.scrollY` on its own, by a mechanism this session could not identify — worked around, not fixed, Stage 3 Task 10.2

Found while building the scroll-into-view feature. First version computed a scroll
target once, synchronously, right after the DOM commit, and fired it alongside
`Flip.from()`. Live testing found the result unreliable — not by a little, sometimes
by several hundred pixels — and root-causing it turned into its own investigation,
because the actual cause sits outside anything this codebase controls.

**What's confirmed:** opening *or* closing a `.portfolio-item` row measurably and
consistently moves `window.scrollY`, on its own, the instant the row's real content
height changes — reproduced with Flip entirely disabled (`prefers-reduced-motion:
reduce`, a plain `flushSync` state change, zero GSAP involvement), so this isn't a Flip
artifact. **What's ruled out, each checked live, not assumed:**

- **Not any JS call this app makes.** Monkeypatched both `window.scrollTo` and the
  `scrollTop` property setter on `Element.prototype` — zero calls logged during the
  drift, for `window.scrollTo`, Lenis's own internal writes, and everything else.
- **Not CSS scroll anchoring.** Disabled `overflow-anchor` two ways — a real `html {
  overflow-anchor: none; }` rule present from first paint (not injected after the
  fact), and inline `style.overflowAnchor = "none"` forced onto every element in the
  document via `querySelectorAll("*")`. Identical drift either way, pixel for pixel.
- **Not a focus-follow effect.** Reproduced with focus established on the clicked
  button via `.focus()` well before the toggle (no *new* focus event at the moment of
  the layout change), and reproduced again with the button explicitly blurred before
  the layout change fires. Neither changed the outcome.
- **Not this app's own `useHashScroll`** (`hooks/use-hash-scroll.js`) — its own
  `ResizeObserver`-driven correction disarms itself 2 seconds after a hash change; the
  drift persisted even with 5–8 second waits inserted well past that window.
- **Not a Playwright/headless artifact.** Reproduced in headed Chromium with real
  Playwright-dispatched mouse clicks, not just headless with raw `element.click()`.

**Not solved — worked around.** Task 10.2's own scroll-into-view logic no longer
computes a target upfront and races this; it measures the row's real position *after*
Flip's tween (or the reduced-motion state commit) has fully settled, and corrects only
if still needed — full mechanism in `STATUS.md`'s own Task 10.2 entry. That sidesteps
the problem for this feature specifically but doesn't explain what's actually causing
`window.scrollY` to move. Worth knowing for `#my-taste`'s own still-open Task 5 (time-
range switching + `Flip` re-rank, `ROADMAP.md`) — the next place in this codebase a
Flip-driven layout change is likely to reorder/resize content near the viewport edge,
where the same drift would plausibly reproduce.

### B37 — `.contact-section` used a plain `min-height: 100vh`, silently defeating any navbar-aware height check built against it — **FOUND AND FIXED, Stage 3 Task 11.2**

Found building `#connect`'s entry-pin safety net (About's own pattern: skip the hold,
just play the reveal on its own clock, if real content is taller than the space actually
available below the fixed navbar). `#about`/`.about-me-section` both use
`min-height: calc(100vh - var(--navbar-height))` specifically because About's own
onEnter math needs the section's rendered height to reflect the *true* content
floor — its own comment says as much. `.contact-section` had never needed that: nothing
measured its height against anything before this task. Left at plain `100vh`, the
section's rendered height comes out ~`navbarHeight` taller than
`window.innerHeight - navbarHeight` on *every* normal viewport (100vh doesn't know the
navbar exists) — so a safety check comparing the two would read this section as
overflowing on every viewport, always taking the bypass branch, and the hold would never
engage at all, on any screen. Fixed by matching the existing `#about` convention
(`calc(100vh - var(--navbar-height))`, dual vh/dvh declaration, `main.scss`) rather than
inventing a parallel workaround — the check itself was also pointed at
`.contact-container`'s real content height rather than the outer shell either way, since
the shell is deliberately taller than its content via flex-centering regardless of this
bug. Verified live: the safety net correctly reads `bypass: true` on a genuinely short
viewport (1440×480, content 697px vs. 336px available) and correctly reads `false` (hold
engages) at every standard breakpoint tested.

### B38 — copying About/My Taste's overshoot-correction verbatim broke `#connect`'s pin instead of protecting it — **FOUND AND FIXED, Stage 3 Task 11.2**

Both existing timed-hold pins (`about.jsx`, `my-taste.jsx`) call
`lenis.scrollTo(self.start, { immediate: true, force: true })` immediately before
`lenis.stop()`, to correct scroll overshoot before freezing. Copied verbatim for
`#connect` on the reasonable assumption that a shared pattern's own safety mechanism
transfers with it. Live instrumentation (a temporary `onEnter` probe logging
`self.start`, real `scrollY`, and the section's measured `top` at fire time) showed
this doesn't hold here: by the time `onEnter` fires, GSAP's own pin had *already*
snapped the section to its correct pinned position (`top === navbarHeight`) —
confirmed directly, not inferred — because nothing on this trigger scrubs or reads
`self.progress`, so there's no overshoot-dependent visual state for the correction to
protect. Forcing scroll backward to exactly `self.start` landed precisely on the pin's
own start boundary, and per-frame tracing showed that boundary snap made ScrollTrigger
unpin the section on the spot — dropping it into unpinned document flow roughly 200px
away from the correct pinned position for the *entire* reveal, a real, visible jump the
instant the hold engaged, reproduced on every run until the correction was removed.

Fixed by dropping the correction entirely for this pin — `lenis.stop()` alone leaves
the section exactly where GSAP had already, correctly, put it. Re-verified across
repeated runs (fresh nav, and fresh-reload-then-immediate-scroll): pin engages cleanly
at `top === navbarHeight`, zero jump, in every run. Worth remembering for any future
timed-hold pin built by copying this family of code: the overshoot correction is only
meaningful for a trigger whose visual/engage state depends on `self.progress` — not
a blanket requirement of the pattern itself.

### B39 — `.walkman`'s own CSS default fought its settle animation's `clearProps` — **FOUND AND FIXED, Stage 3 Task 12 (the send-success walkman)**

Found live, first real test of the settle phase: after the takeover finished and
`clearProps: "transform"` ran (main.scss's own comment on `.walkman` documents the
full reasoning — same discipline My Taste's own cascade uses so a future transform
on these elements doesn't inherit a stale inline value), the walkman visibly stuck
at HALF size instead of returning to normal. Root cause: `.walkman`'s own default
CSS rule carried a permanent `transform: scale(0.5)` — set there to match the
pop-in's own start state, so nothing would flash at full size for a frame before
JS ran. `clearProps` doesn't remove a rule's OWN styling, only GSAP's inline
override — with no inline transform left, the element fell back to exactly that
stylesheet rule, i.e. `scale(0.5)` forever, not `scale(1)`.

Fixed by dropping the CSS-level `transform` entirely, keeping only
`opacity: 0` as the pre-JS default — `opacity: 0` alone already fully hides the
walkman before `gsap.set()` establishes the real pop-in start values (scale
included), so no CSS-level scale was ever actually needed. Re-verified: settled
`walkmanTransform` reads `"none"` (not a stuck `matrix(0.5, ...)`) across repeated
runs, both a first-ever send and a second send in the same session.

### D17 — a pre-existing, timing-sensitive React crash in `#my-taste`'s `AvatarSlot`, found while regression-testing a different section, not fixed here

Found running an aggressive, bot-paced full-page scroll sweep (every ~30ms, far
faster than a real visitor) while verifying Stage 3 Task 11.2's walkman didn't
disturb anything else on the page. Intermittently — roughly 1 run in 3-4, not
every time — the page throws `Failed to execute 'insertBefore' on 'Node': The
node before which the new node is to be inserted is not a child of this node`,
inside `AvatarSlot` (`my-taste.jsx`), uncaught (no error boundary anywhere in the
tree — `App.jsx` — so React unmounts the whole app on it, per the console's own
"Consider adding an error boundary" note).

Confirmed this is genuinely PRE-EXISTING and unrelated to Task 11.2's own work,
not a regression it introduced, before writing it down as a finding rather than
just fixing it inline: `git stash`'d every uncommitted change from this task and
re-ran the identical sweep against the prior commit (`e5d2f9e`, Task 11.2 alone,
no walkman) — same intermittent failure, same component, same error, at a similar
rate (1 failure in 4 runs). `my-taste.jsx`/`vinyl-record.jsx` were never touched by
this task (only imported `colorwayFor` — a read, not an edit). Likely mechanism,
not yet root-caused: `AvatarSlot` holds `useState(false)` for a failed-image
fallback and a plain `<img onError={...}>` — a classic shape for a lost-race
between an async image event and an unrelated re-render, but this session didn't
chase it further; that's a separate investigation, not this task's own scope.

> **ROOT-CAUSED IN STAGE 7c — see `B56`.** It is not the `onError`/`useState`
> race guessed at below. `my-taste.jsx` hands `kickerRef` to GSAP `SplitText`,
> which rewrites that element's children, while React still renders
> `<AvatarSlot>` into the same element; the Spotify profile fetch resolving is
> simply what triggers the next React update into a DOM it no longer has an
> accurate record of. B56 has a deterministic production-build repro and the
> one-line fix shape. The error-boundary recommendation below stands anyway.

Not fixed — flagged for whoever next touches `#my-taste`, since a real (if
statistically rare) visitor scrolling normally could plausibly still trigger it,
just far less often than the aggressive test pace that found it. A prerequisite
first step, unrelated to `AvatarSlot` itself: this app has no error boundary
anywhere (`App.jsx`), so ANY uncaught render error currently blanks the whole
page rather than degrading just the one broken section — worth fixing on its own
merits before chasing this specific race further.

### B40 — walkman LCD copy sized/chosen for one 12-character word broke on a longer sentence and on DSEG7's own hard letters — **FOUND AND FIXED, Stage 3 Task 12.1**

A follow-up brief asked for the LCD readout to read "thank you for reaching
out!" (or a final chosen equivalent) instead of Task 12's `"MESSAGE SENT"`.
Two independent, both-real constraints made the literal sentence
unworkable, neither assumed — both confirmed with real screenshots before
picking a replacement:

1. **Length.** The LCD's box and font-size (`.walkman-screen-*`,
   `main.scss`) were tuned in Task 12 specifically against `"MESSAGE
   SENT"`'s 12 characters. The requested sentence is 27 — more than
   double — and clips hard against `.walkman-screen`'s own `overflow:
   hidden` at the same scale; shrinking the font small enough to fit it
   would make it illegible, not just small.
2. **Glyph shapes.** DSEG7 Classic renders T, N and K as distorted,
   non-obvious forms at this size — confirmed by rendering `"THANK YOU!"`
   and bare `"THANKS"` and screenshotting both: neither reads as English at
   a glance, they read as a jumble of unrelated segments. This wasn't
   visible from the source or the font's own name; it only showed up once
   actually rendered at the walkman's real on-page size.

Tried and screenshotted several shorter alternatives before settling on one
— `SUCCESS!`, `ALL DONE`, `RECEIVED`, `CHEERS!` — comparing how cleanly each
rendered. `"CHEERS!"` (`WALKMAN_LCD_TEXT`, `walkman.jsx`) won: it still
functions as a genuine thank-you, and none of its letters (C H E E R S)
touch the three problem glyphs. Re-verified live: `litScrollWidth` 53px
against a 103px-wide screen box (comfortable margin, not a near-miss), and
the ghost layer (derived automatically from the same string) lines up
character-for-character as designed.

### B41 — `#connect`'s entry pin had no explicit `end`, leaving ~940px of dead scroll after the reveal released — **FOUND AND FIXED, Stage 3 Task 12.2**

Reported as "all the space in between projects and Let's Connect." Measured
directly rather than guessed: scrolled to `#connect`, let the entry-pin
reveal finish, then sampled `.contact-section`'s own `getBoundingClientRect().top`
against `window.scrollY` on every following scroll tick. `top` stayed
pinned at a constant value (`navbarHeight`, ~144px) while `scrollY` climbed
from 6534 to 7472 — **938px of scroll where the section visually never
moved at all**, well after the reveal timeline itself had already
completed and `lenis.start()` had already resumed real scroll input.

Root cause: this pin's `ScrollTrigger.create({ ... pin: true, once: true,
... })` (`connect.jsx`) never set an explicit `end`. With none given, GSAP
defaults the pin's own scroll-span to the trigger element's full height —
here, `.contact-section`'s own ~916px — so ScrollTrigger kept the section
visually pinned for that entire span regardless of the fact that nothing
in this pin scrubs against it; the hold's real duration is governed
entirely by `lenis.stop()`/`lenis.start()`, independent of `end`. My
Taste's own pin (`my-taste.jsx`), which this section's comments already
credit as the pattern being followed, sets `end: "+=200"` for exactly this
reason (its own comment: wide enough that a fast scroll can't jump the
`start`-to-`end` span in one tick and skip `onEnter` entirely — not a
hold-duration control). This section copied `pin: true` from that pattern
but never copied the `end` that comes with it.

Fixed by adding the same `end: '+=200'`. Re-measured with the identical
method: the dead zone dropped from ~938px to ~340px (the remaining
distance is real, expected scroll — clearing the now-revealed section
before the next one comes into view — not a leftover bug). Re-verified the
pin still engages correctly under normal scroll and still resolves
instantly under a programmatic nav-click (`isProgrammaticScrollActive()`),
neither of which reads `end` for anything.

### B42 — `.message-cassette textarea` overflowed its own cassette by exactly its own padding — **FOUND AND FIXED, Stage 3 Task 12.2**

Reported as "the border of the text box is bigger than the box itself"
when focused. Measured directly: `.message-cassette` (the visible tape
label) rendered 700px wide; `#message` (the textarea inside it) rendered
**704px** wide — 14px past the cassette's own right edge before any
outline was even drawn, then a further few px once the focus outline
(`outline: 2px solid ...; outline-offset: 2px;`) drew outside that.

Root cause: this file has no global `box-sizing: border-box` reset — it's
opt-in per rule (`.portfolio-section`'s own comment documents the same
gotcha independently). `.message-cassette textarea` sets `width: 100%`
without opting in, so under the default `content-box` model, the
textarea's own horizontal padding is added ON TOP of that 100% instead of
being carved out of it — the overflow (24px, after Task 12.1's own padding
increase from 8px to 12px a side) is exactly 2× the textarea's own
horizontal padding. This was already a smaller version of the same bug
since Task 12 shipped (2×8px = 16px overflow at the original padding);
Task 12.1's padding increase made it worse, it didn't introduce it.

Fixed with one line, `box-sizing: border-box;` on `.message-cassette
textarea`. Re-measured: textarea width now matches the cassette's own
680px content-box exactly, `overflowsRight`/`overflowsLeft` both `false`,
and the focus outline now sits fully inside the cassette's own border on
all sides (screenshotted at 2x device scale to confirm).

### D18 — two of three brief-reported walkman bugs did not reproduce; investigated rather than assumed, Stage 3 Task 12.1

The same follow-up brief that led to B40 also reported two other bugs in
`#connect`'s walkman: stale compose-box text left in the DOM after a send,
and the settled walkman auto-reverting to hidden/idle after roughly two
seconds. Both were investigated empirically before writing any fix — per
this project's own working agreement, a brief's description of "the
current code" is a claim to verify against the tree, not a given — and
neither reproduced:

- **"Stale text left behind."** The brief describes the compose box as
  hidden via opacity/display while old field values persist underneath.
  The actual code (`connect.jsx`) already renders `status === 'sent' ? <
  success> : <form>` — a real conditional, not a CSS hide — so the form,
  and the textarea inside it, are genuinely removed from the DOM the
  instant a send succeeds, not just visually covered. Verified directly:
  submitted a message containing a unique marker string, then dumped
  `.contact-container`'s full rendered text and queried `#message`
  immediately after Phase 1 and again after full settle — the marker
  never appeared anywhere on the page, and the textarea query returned
  `null`. Repeated across a full two-cycle run (first send, click "send
  another message," second send with a *different* marker) specifically
  to rule out a second-cycle-only variant — neither marker ever leaked
  into the DOM at any point.
- **"Auto-reset after ~2 seconds."** Grepped this project's entire
  `client/src/` for `setTimeout`/`setInterval` — five real call sites
  exist elsewhere (navbar theme-switch flag, hash-scroll settle, smooth-
  scroll's `ScrollTrigger.refresh` debounce, record-crate's search
  debounce, turntable-audio) and none of them touch `connect.jsx`,
  `walkman.jsx`, or `lib/gsap.js`. Held the settled walkman under live
  observation for 30+ seconds after a first send, and again after a "send
  another" + second send — both times `.walkman`'s computed `opacity`
  stayed `1`, `.contact-form` never re-appeared unprompted, and the EQ
  bars' own transform kept changing between samples (the idle loop
  provably still running, not stalled and misread as "settled").

No code was changed for either — there is nothing in the current
implementation that produces either symptom. The likeliest explanation on
hand, not confirmed as the actual cause: this project's own documented trap
of testing against `npm run preview` (port 4173) instead of the dev server
(5173) — CLAUDE.md already flags that port for producing failures in
`#my-taste` and the record crate that "read exactly like a real bug and
isn't one." `#connect` wasn't previously known to be sensitive to that same
distinction, but nothing ruled it out either, and it fits: a build served
from the wrong origin could plausibly manifest as a send that never really
completes (read as "reverts") or as stale UI from a failed fetch. Left as
an open note for whoever next touches this section, rather than chased
further, since it isn't reproducible against the environment this project
treats as ground truth (5173/5050, per CLAUDE.md).

### B43 — walkman LCD "garbled text" root-caused: DSEG7 Classic's own glyph substitution, not a scramble/charset bug — **FOUND AND FIXED, Stage 3 Task 12.3**

A follow-up brief reported the LCD resolving to `"ehEEr98"` instead of real
words and asked specifically whether it was a charset/character-pool issue
or the final text being assigned before the scramble finished. Neither,
confirmed empirically before writing a line of code: `.walkman-screen-lit`'s
raw `textContent`/`innerHTML` was sampled every 100ms across a full send.
It read `""` through t=900ms, then resolved cleanly to `"CHEERS!"` by
t=1400ms and stayed exactly `"CHEERS!"` for the following 1.6s of
sampling — the underlying data was correct and stable the entire time.
There was never a timing race or a corrupted charset to fix.

The garbling is a real characteristic of the DSEG7 Classic font itself,
found by rendering the full alphabet at the LCD's actual on-page size and
screenshotting it in chunks (`ABCD EFGH`, `IJKL MNOP`, `QRST UVWX`,
`YZ 0123456789`): a true 7-segment display physically cannot form a
full-height CAPITAL B, C, D, H, N, R (among others) without it becoming
visually identical to a digit (capital B collapses onto 8, capital D onto
0) — so the font substitutes smaller, differently-shaped "lowercase-style"
glyphs for those specific letters, by design, not a bug in the font. Only
a handful of letters (A, E, F, G, L, O confirmed) get true full-height
capital forms; digits 0-9 are always clean, as expected. `"CHEERS!"`
(Task 12.1's own previous choice) opens with two of the worst offenders
back to back — C, then H — which is why it read as noise rather than a
word at a glance, even though the string itself was never wrong.

Fixed by choosing `"ALL DONE"` (`WALKMAN_LCD_TEXT`, `walkman.jsx`) instead
of hunting for a scramble/timing fix that was never needed — it leans on
the font's own clean set (A, L, L, O, E) with only "d"/"n" appearing in
their small styled form, confirmed legible in a real screenshot before
being picked. This is the SECOND time this exact LCD string has had to be
revised after shipping (`"MESSAGE SENT"` → `"CHEERS!"` → `"ALL DONE"`) —
each previous choice was screenshotted at the time and judged legible, but
judged by comparing against ITS OWN previous string rather than against
the font's now fully-mapped letter-by-letter behavior. Whoever next
changes this string should render the target word/phrase at
`.walkman-screen`'s real size and eyeball it fresh, not reason about it
from the letters alone — "looks like it should be fine" has been wrong
twice in a row here.

### B44 — the send-success heading (now the ONLY confirmation message) can land entirely behind the fixed navbar — **FOUND AND FIXED, Stage 3 Task 12.3**

Not reported in the brief — found during this task's own verification
pass, and fixed because the brief's own requirement ("exactly one message
on screen after send") is only actually satisfied if that one message is
visible. With the compose form scrolled to a completely ordinary position
before sending (`submit-button.scrollIntoView({block:'center'})` — not a
contrived edge case, closer to how most visitors would actually be
positioned when they click Send), the confirmation heading
(`.contact-title`, "Thank you for reaching out!") rendered **entirely
behind the fixed navbar**: measured live, the heading's own box sat at
73–128px from the viewport top while the navbar's own bottom edge sits at
144px — the whole heading was covered.

Root cause: `#connect` is the last section on the page, and the entry
pin's own hold only fixes the section's position DURING its one-time
reveal — once released, the page is in completely normal scroll flow, and
nothing has ever kept the heading itself clear of the fixed navbar at
every possible scroll depth (nothing needed to, before this task, since
the heading wasn't load-bearing for the confirmation — the OLD separate
`.contact-success` block sat further down the page, out of the navbar's
reach, at this same scroll position). Making the heading itself the
confirmation message (Task 12.3's own headline-swap feature) is what
turned a previously-harmless quirk (a heading scrolled up under the
navbar, same as `#about`'s or `#experience`'s own headings would at a
similar scroll depth) into a real problem.

Fixed with a new `ensureHeadlineVisible()` (`connect.jsx`), called at the
very start of `runSendSequence` (both the reduced-motion and full-motion
paths): compares the heading's real `getBoundingClientRect().top` against
`--navbar-height` plus a small margin, and does nothing at all if it's
already clear — this must never fight normal scrolling for a visitor who
already has room. When correction IS needed, it nudges scroll via the
active Lenis instance (`window.scrollTo` as the fallback under reduced
motion or no Lenis instance) to the smallest offset that clears the
navbar. Re-verified with the identical realistic scroll position: heading
top moved from 73px (fully hidden) to 160px (144px navbar edge + the
intended 16px margin, exact).

### B45 — the flying cassette was measured against a bay that had already been shrunk to half size, so it never landed in the slot — **FOUND AND FIXED, Stage 3 Task 12.4**

The single most load-bearing moment in `#connect` — the message going *into*
the walkman — was geometrically wrong from the day it shipped, and every
screenshot taken of it hid that fact, because a still frame of a cassette
mid-flight looks plausible wherever the cassette happens to be.

`runSendSequence` (`connect.jsx`) read `bayEl.getBoundingClientRect()` about
twenty lines *after* Phase 0's own `gsap.set(walkmanEl, { scale: 0.5 })`.
Transform is not layout, but it *is* reflected in `getBoundingClientRect()` —
so the destination rect Flip was handed described the bay at half its real
size and offset from its real position. Measured live on a real send:
destination **108.6 x 73** against an actual bay of **209.1 x 138**. The
cassette flew to a too-small rectangle floating over the front of the device,
overlapping the bay's right edge and spilling across the EQ row.

Found by instrumenting rather than looking: a `requestAnimationFrame` sampler
recording `getBoundingClientRect()` for the flight clone, walkman, bay,
heading and scrim on every frame of a real send, run before and after the fix.

**Fix.** Every rect the sequence needs — walkman, section, bay — is now
measured in one block, above any `gsap.set` that transforms the walkman, with
a comment saying why the ordering matters. Re-measured after: the cassette
lands at **527.6, 354.0, 213.0 x 142.0** against a bay at **527.3, 354.1,
209.4 x 138.2**. The 2px lip on each side is `.cassette-flight`'s own border
(it has no `box-sizing: border-box`, deliberately — the cassette reading as
slightly proud of the slot is correct for a tape seated in a deck).

**Generalisable:** in any Flip sequence where the destination element is a
child of something the same timeline also transforms, measure the destination
*before* the first `gsap.set`. There is nothing in the resulting animation
that looks like an error — it just quietly goes to the wrong place.

### B46 — a tween added at position 0 silently pushed every later step 600ms late, leaving 1050ms of dead air with an orphan rectangle on screen — **FOUND AND FIXED, Stage 3 Task 12.4**

Reported as "the animation isn't smooth." The cause was GSAP position-string
semantics, not easing.

`runSendSequence` added the heading scramble at explicit position `0` with a
0.6s duration. The walkman's pop-in was then added with **no position
argument at all**, which means `'>'` — *the end of the timeline as it
currently stands*. Because the scramble had already extended the timeline to
0.6s, the pop-in inherited a 0.6s start rather than the 0s its author
clearly intended, and the cassette flight chained off `'>'` after that,
starting at 1.05s.

Measured on a real send: the form unmounted on click, and a large empty cream
rectangle (the flight clone, rendered at the vanished textarea's old
position) then sat **completely motionless on an otherwise blank section for
1050ms** before anything moved. Total click-to-settled was **~4.15s**.

**Fix.** Every step in the sequence now sits at an **explicit absolute
position** computed from named constants (`POP_DUR`, `FLIGHT_DUR`,
`flightStart`, `landed`, `lidShut`, `settleStart`) — no bare `'>'`, `'<'` or
`'+='` anywhere in the function. First motion now at **117ms**; whole
sequence **2.45s**. The `landed`/`lidShut` naming also made two further
ordering bugs obvious on re-reading, both fixed in the same pass: the
walkman's scale-up began 150ms *before* the flight clone was removed (pulling
the bay out from under a cassette that stayed put — the clone is a sibling of
`.walkman`, so it does not scale with it), and the clone was being yanked out
of the DOM on Flip's `onComplete` rather than dissolving under the lid
closing over it.

**Generalisable:** relative position strings are fine in a timeline built
strictly front-to-back, and a trap in one where anything is placed at an
absolute position out of order. A single `, 0` on one tween silently
re-times everything appended after it.

### B47 — `loading-screen.jsx` throws an uncaught `TypeError` on every window resize after the loader finishes — **FOUND, NOT FIXED, Stage 3 Task 12.4**

Surfaced while regression-testing `#connect`; unrelated to it. Element-clipped
screenshots scroll and resize the viewport, which is what kept triggering it.

```
TypeError: Cannot read properties of null (reading 'getBoundingClientRect')
    at build (loading-screen.jsx:53)
    at onResize (loading-screen.jsx:80)
```

`build()` reads `wrapRef.current.getBoundingClientRect()`. Its `resize`
listener is registered inside a `useGSAP(..., { dependencies: [shouldPlay,
reduced] })` whose cleanup removes it correctly — but the loader hides its own
content by calling `setFinished(true)` from the timeline's `onComplete`, which
unmounts the referenced nodes **without changing either dependency**. So the
effect never re-runs, its cleanup never fires, the listener stays attached,
and `wrapRef.current` is `null` the next time the window resizes.

Consequence is an uncaught error in the console on every resize for the rest
of the page's life. Nothing visible breaks — the loader is already gone — but
it is a real uncaught exception on a live site, and it will mask genuine
errors for anyone reading the console.

**Not fixed here.** The guard is one line (`if (!wrapRef.current) return;`),
but this is the first thing every visitor sees and it does not belong folded
into a `#connect` commit. Left for its own change.

### D19 — a synthetic 390px scroll test overshot `#connect`'s entry-pin engage line by ~140px; inconclusive, not logged as a bug, Stage 3 Task 12.5

While verifying Task 12.5's copy-only change (heading punctuation +
`.contact-description` restored), a Playwright test scrolling `#connect`
into view at 390px via repeated small `mouse.wheel()` bursts landed with
`.contact-section`'s own top at **-32px** once fully settled, against the
entry pin's intended engage line of **0px** (`top top+navbarHeight` —
this project's own prior comments describe GSAP snapping the section to
exactly that position the instant `onEnter` fires). That's roughly 140px
of overshoot — enough that, in this one run, `.contact-title` landed
partially behind the mobile navbar/hamburger before the visitor had done
anything but scroll.

**Not attributable to this task's own change.** `git stash`ed this task's
edits and re-ran the identical test script against the prior commit
(`32755c7`) — the same overshoot reproduced, same rough magnitude. Whatever
this is, it predates the heading/description copy change and isn't caused
by the small height increase that change added to the section's content.

**Not confirmed as a real bug either.** The likeliest mechanism, not
verified: Lenis accumulates interpolated scroll velocity from a burst of
wheel input, and `lenis.stop()` (called from the pin's own `onEnter`) only
halts *future* interpolation — it doesn't rewind whatever position the
in-flight interpolation had already reached by the time `onEnter` fired.
A rapid synthetic wheel burst may simply hand Lenis more accumulated
velocity in a shorter wall-clock window than a real trackpad flick would,
making this a test-emulation artifact rather than something an actual
visitor would hit. Both readings are plausible; neither was confirmed
before this task's own scope (a text change) ran out. A slower, more
carefully-paced re-scroll at the same viewport (100px steps against a
tight `top<=145 && top>-50` threshold, matching this project's own
established test cadence) did NOT reproduce the overshoot in a separate
run — which favors the test-artifact reading, but isn't proof either way
with only one counter-example.

**Left open, not chased further** — this task's own scope was a copy
change, not the entry pin. Worth a real-device/real-trackpad check before
`#connect`'s next task (`ROADMAP.md`'s own "apply the design system to
`#connect`" — Stage 3 remainder), since that task will already have the
section open and scrolled into repeatedly.

### B48 — a flex card containing `white-space: nowrap` text can grow past its own `flex: 0 0 <width>` basis, stretching every sibling in the row to match — **FOUND AND FIXED, Stage 5 `#my-taste` mobile layout**

Same underlying trap as B25/B31 (both also `#my-taste`, both also a flex/wrap
sizing surprise at mobile widths), one level up: those were about text
wrapping or overflowing WITHIN a row; this is about the row's own CARD
growing past its intended size because of text inside it.

`.my-taste-track-card` (`main.scss`) declared `flex: 0 0 132px` — flex-grow
and flex-shrink both `0`, which reads as "never resize from 132px." It
still did, for exactly one card out of five: "I Ran (So Far Away) - Single
Edit" (the same long title B31 already used as its own reference case).
That card measured **256px tall**, 71px more than its siblings, and because
`.my-taste-track-scroll`'s `align-items` was left at its default
(`normal`/stretch for a flex row), every OTHER card stretched down to match
it — one long track title inflated the whole row's height.

**Root cause.** A flex item's automatic minimum size (`min-width: auto`)
resolves to its content's min-content width unless the item's own overflow
is non-`visible` on that axis. `.my-taste-track-card-title` has
`white-space: nowrap` (deliberate — it's what makes the ellipsis
truncation work), which means it has no wrap point at all: its min-content
width equals its full, un-truncated text width. The CARD itself — not the
title span — had no `min-width: 0`, so ITS automatic minimum became that
same full text width (~203px, measured live), overriding the 132px
flex-basis despite `flex-shrink: 0` explicitly saying "don't shrink this."

**Fix.** `min-width: 0` on `.my-taste-track-card` itself (not just the row
container, which already had it). Applied to `.my-taste-wall .my-taste-card`
too in the same pass — the wall's mobile row has the identical shape
(`white-space: nowrap` names, e.g. "Red Hot Chili Peppers," inside
fixed-`flex-basis` cards), just not yet exercised by data long enough to
have shown the symptom during manual testing.

**Generalisable, worth carrying into any future fixed-width flex row on
this site:** `min-width: 0` on a flex ROW's children is not automatically
covered by `min-width: 0` on the row itself — the trap re-applies at
every level that mixes a fixed `flex-basis` with un-wrappable content
inside it, not just once per nesting depth.

### B49 — `setSpin`'s `seconds` parameter is a rate ("seconds per unit of span"), not a flat duration — passing a literal 400ms return time to it actually applied ~32ms — **FOUND AND FIXED, Stage 6 Phase 9 (pitch fader)**

`setSpin(target, seconds, ease)` (`turntable.jsx`) computes its ACTUAL applied
tween duration as `seconds * Math.abs(target - from)` — proportional to how
far the platter's `timeScale` is actually travelling, documented in its own
comment ("a standing start takes the full 1.2s, resuming from 0.6 takes
0.48s"). That's correct for `spinUp`/`spinDown`, where `span` ranges over the
whole `[0,1]` and `seconds` (`SPIN_UP_SECONDS`/`SPIN_DOWN_SECONDS`) IS the
max-duration by construction.

The pitch fader's own release call passed `PITCH_RETURN_SECONDS` (0.4)
straight through the same way: `setSpin(1, PITCH_RETURN_SECONDS, ease)`. Its
`span` is at most `PITCH_RANGE / 100 = 0.08`, so the actual applied duration
was `0.4 * 0.08 = 0.032s` — a 32ms snap, not the intended 400ms spring.
Invisible by inspection (the call reads as "return over 0.4s"); caught by
instrumentation, sampling live `AudioBufferSourceNode.playbackRate` on a
tight interval after release — it read `1.0` again within ~150ms, and the
platter's own inferred `timeScale` (from two closely-spaced rotation-angle
samples) confirmed the same. It also silently desynced the platter/audio
return from the fader HANDLE's own visual spring-back, which animates `y`
directly via a plain `gsap.to` with a real, literal 400ms duration — so the
handle and the pitch bend it's supposed to represent finished at wildly
different times.

**Fix.** Compute the per-unit rate at the call site instead of passing
`PITCH_RETURN_SECONDS` directly: `span = Math.abs(startPitch) / 100;
perUnitSeconds = span > 1e-4 ? PITCH_RETURN_SECONDS / span :
PITCH_RETURN_SECONDS; setSpin(1, perUnitSeconds, ease)`. `setSpin`'s own
multiplication (`perUnitSeconds * span`) then cancels back out to exactly
`PITCH_RETURN_SECONDS`, regardless of how far off-center the fader was —
matching the handle's own fixed-400ms visual tween. Re-verified: live rate
now glides smoothly (1.08 → 1.055 → 1.035 → 1.019 → 1.009 → 1.003 → 1.0008 →
1.00005) across ~392ms, not a near-instant jump.

**Generalisable:** any future caller of `setSpin` whose own `target`/`from`
values live on a narrower scale than `[0,1]` (this fader is the first) needs
this same span-cancelling division — `setSpin`'s "seconds" is never a flat
duration on its own.

### B50 — `Draggable.update(true, true)` called after a release re-applied the Draggable instance's own STALE pre-release position, snapping the pitch-fader handle back to where it was dragged FROM the instant its spring-back tween finished — **FOUND AND FIXED, Stage 6 Phase 9 (pitch fader)**

The fader's release handler animates the handle back to centre with a plain
`gsap.to(handle, {y: ...})` tween (not through Draggable's own drag
mechanism, since no gesture is active during a spring-back), then called
`draggable.update(true, true)` in that tween's `onComplete` — intended to
resync Draggable's bookkeeping to the tween's new resting position, on the
assumption that the second argument (`sticky`) means "adopt the element's
current position."

Reading `Draggable.js`'s own `update(applyBounds, sticky, ...)` source
directly rather than continuing to assume: the `sticky`-driven resync block
is gated `if (sticky && self.isPressed)` — it only runs while a drag is
still physically active. By the time a release tween's `onComplete` fires,
the press has already ended (that's what triggered the tween), so this
branch is always a no-op here. With `applyBounds` true and no resync,
`update()` instead calls `self.applyBounds()`, which re-renders Draggable's
OWN internal `x`/`y` — last written during the actual drag gesture, i.e.
the DRAGGED-TO position, not the tween's settled one — back onto the
target.

Symptom, confirmed by sampling the handle's live `transform` through an
entire release: it glides correctly from the dragged position back to
centre over ~350ms (matching B49's fix), sits at the correct centred
transform for two more samples, then on the very next sample — the instant
`onComplete` fires — SNAPS back to the exact pre-release dragged transform.
`input.value` (driven by the tween's own `onUpdate`, not by this call)
stayed correctly centred throughout, so this was a purely visual
handle/Draggable desync, not audible and not a value bug — but on real
hardware it reads as "I let go of the fader and it visually flew back to
where I'd dragged it from," which is a striking regression to have shipped.

**Fix.** `update(false, false)`. With `applyBounds` false, `update()` takes
the other branch — `syncXY(true)` — which reads the element's CURRENT
rendered position into Draggable's own `x`/`y`, the actual "adopt the new
position" operation. Re-verified across a full four-scenario sequence
(drag-to-top-and-release, drag-to-bottom-and-release, drag-while-paused,
resume-mid-release): the handle's rendered `y` returns to the exact resting
value (`258.265625`px in the verification viewport) after every release, with
no drift across repeated cycles. The identical, separate call site in the
keyboard path (`handlePitchChange`, which moves the handle via `gsap.set`
rather than a tween) had the same bug and got the same fix.

**Generalisable:** `Draggable.update()`'s two boolean arguments are NOT
symmetric conveniences — `applyBounds` re-asserts Draggable's own
last-known position onto the target, `sticky`'s resync branch only fires
mid-press, and neither one reads the target's actual current position on
its own. The only combination that does that is `update(false, false)`
(`syncXY(true)`'s branch). Worth checking for this exact mistake if Phase 8's
scratch (`Draggable(type:"rotation")`, ROADMAP.md §0) ever moves the platter
via an external tween while a Draggable instance is also bound to it.

### B51 — `WEBGL_lose_context.loseContext()` on dispose permanently bricked the canvas ELEMENT, so the fluid background reported "unsupported" on every remount — **FOUND AND FIXED, Stage 7a**

`createFluidSim`'s `dispose()` called `loseContext()` to free the backing
surface promptly, reasoning that browsers cap live WebGL contexts per page
(~16) and a leaked one would eventually hand back `null`.

That reasoning is wrong in a way that inverts the outcome. Losing a context
permanently disables **the canvas element**: every subsequent
`getContext('webgl2')` on that same element returns `null` forever. React
keeps the same `<canvas>` node across an effect re-run, so the sequence was
create → dispose (context destroyed) → create again on the same element →
`null` → the component's own no-WebGL2 branch → `data-fluid-state="unsupported"`
for the rest of the page's life.

Surfaced immediately by StrictMode, which double-invokes every effect in dev
(mount → cleanup → mount), so the background never worked *at all* in
development. It was never only a dev problem, though: in production the same
thing happens on any real remount, and this component has a real one — the
effect depends on `reduced`, so a visitor changing their OS reduced-motion
setting with the tab open would permanently lose the background.

Misleading in isolation, too. A probe on a *detached* throwaway canvas
reported WebGL2 and `EXT_color_buffer_float` both available, which read as
"the environment supports this and the code is wrong somewhere else" — the
element-scoped nature of the damage is what made the probe and the symptom
disagree.

**Fix.** Delete the GL objects (textures, FBOs, programs, buffers, VAO) and
stop there. Nothing leaks: a canvas element owns exactly one context for its
lifetime — `getContext` returns the existing one rather than allocating
another — so the per-page cap is never approached and the context dies with
the element.

**Generalisable:** `loseContext()` is for reclaiming a context you are done
with *and whose canvas you will never draw to again*. It is not a "free GPU
memory" call, and it is actively wrong in any component that can re-run its
setup against a retained DOM node.

### B52 — a splat radius squared twice made every splat ~0.5% of the screen, so the fluid rendered correctly and was invisible — **FOUND AND FIXED, Stage 7a**

The splat shader computes `exp(-dot(p, p) / radius)` with `p` in UV space, so
its `radius` uniform is a **variance** (a squared length), not a length. The
call site's own comment correctly reasoned that out — and then, on the
strength of that reasoning, squared the value a second time:
`(radius / 100) ** 2`. `radius / 100` already *was* the variance.

At the idle radius that made the actual variance 1.6e-5 instead of 4e-3 —
10,000× too small — giving a Gaussian with an effective screen radius around
half a percent. The solver was running, the dye had exactly the right hue,
and the canvas looked entirely blank.

Every cheap check agreed it was fine and told us nothing: the shaders
compiled, no GL error was raised, the frame counter advanced, and
`data-fluid-state` said `running`. A page screenshot could not tell "drawing
something invisibly small" from "not drawing at all" either. What found it
was `readPixels` on a throwaway sim with one deliberate splat: **32 of
120,000 pixels** had any alpha at all, with the centre pixel at the exactly
correct colour. Correct hue plus near-zero coverage is what localised it to
the radius rather than the pipeline. After the fix the same probe reports
3,530 pixels.

**Generalisable, and the reason this cost time:** for a shader whose output
is a smooth falloff, "renders nothing visible" and "renders correctly at the
wrong scale" are the same screenshot. Reach for `readPixels` and a coverage
count before re-reading the solver.

### B53 — dye dissipation carried over from a pointer-driven reference decayed the background to alpha 6/255 between idle splats — **FOUND AND FIXED, Stage 7a**

Distinct from B52 (which was geometry) and found only after it: with splats
the right *size*, the background was still invisible most of the time because
they did not *last*.

The standard reference value for `DENSITY_DISSIPATION` is 1.0, which is tuned
for a demo where the visitor drags the pointer and injects dye continuously —
fast decay is what stops that saturating. This background injects one splat
every ~2.2s. At 1.0 the field had decayed to a peak alpha of **6/255** by the
time anything sampled it.

Tuned by measurement rather than by eye, sweeping dissipation × force ×
radius × intensity and sampling peak alpha, mean alpha and coverage at fixed
points across 20–30s runs of the real idle pattern. The sweep also caught the
opposite failure: at 0.08 the dye accumulated until the seed burst clipped to
a saturated alpha of 255, which behind hero type is exactly where a solid
block of accent colour does not belong. 0.10 sits between them and stays
bounded. Force needed the same treatment — the first value (900) flung each
splat across the canvas within a few frames and smeared it to nothing; 260
reads as a drift.

**Generalisable:** the published constants for this technique are a matched
set tuned against *continuous* injection. Any one of them transplanted into a
sparse-injection context is out of balance, and dissipation is the one that
fails silently rather than looking wrong.

### B54 — four of ten palette/theme combinations pinned the dye-intensity solve at its clamp, because a colour sitting ON the page background cannot be rescued by alpha — **FOUND AND FIXED, Stage 7b**

7a's luminance-impact solve derives dye intensity as `target / |lum(colour) −
lum(background)|`, clamped to 0.9. That worked when there was exactly one
colour (`--accent`) chosen precisely because it reads against both
backgrounds. 7b introduced a five-colour palette, and the brief asked for all
ten colour × theme combinations to be verified rather than spot-checked.

Four failed, all pinned at the 0.9 clamp:

| theme | colour | contrast vs bg | solved intensity |
|---|---|---|---|
| dark | wine `#A6335D` | 0.108 | 0.9 (clamped) |
| dark | slate `#404D73` | 0.072 | 0.9 (clamped) |
| dark | terracotta `#b3552a` | 0.158 | 0.9 (clamped) |
| light | mint `#BBF2ED` | 0.129 | 0.9 (clamped) |

A clamp here is the model reporting that it cannot reach its target, and the
reason is structural rather than a tuning miss: alpha only interpolates
between the dye and the background, so as a colour approaches the background
luminance no alpha makes it legible — compositing dark blue over near-black
just converges on dark blue. Those four would have rendered visibly weaker
than the other six while every number in the code looked deliberate.

**Fix.** `adaptForContrast()` — before the intensity solve, nudge the colour
away from the background (mix toward white on a dark page, toward black on a
light one) by the smallest amount that clears a minimum luminance separation,
found by binary search since luminance is monotonic along either direction.
Hue is preserved; only lightness moves. After it, no combination clamps, and
crucially it is a no-op for the six that already had enough contrast — only
the four that needed it are altered (wine → `#b85d7e`, slate → `#707a96`,
terracotta → `#b9623b` in dark; mint → `#b5eae5` in light).

**Generalisable:** this project's own tokens already ship separate light/dark
values by hand for exactly this reason (`--accent`, `--vinyl-N`, the deck
colours). Deriving the adjustment rather than hand-authoring ten hexes keeps
the palette a single list, and it is the only reason a five-colour palette can
be declared once and still be legible in both themes.

### B55 — the bass baseline tracked the signal so closely that beat detection almost never fired: 2 splats in 3.6s of a busy track — **FOUND AND FIXED, Stage 7b**

The audio-driven splats trigger on an ADAPTIVE threshold — bass exceeding its
own running average by 18% — deliberately, because preview clips arrive at
wildly different mastering levels and any absolute cutoff either never fires
on a quiet track or fires every frame on a loud one.

The average's smoothing factor was 0.92 per frame. At 60fps that is a time
constant of roughly 0.2s, so the "average" chased the current level almost
exactly and bass essentially never exceeded it — the baseline was the signal.
Measured on a deliberately percussive track: **2 splats in 3.6 seconds**,
where the design intent was several per second.

It also silently broke the test above it. The pitch-fader check read
`lastSplat` while dragging and saw identical values at both fader extremes,
which looks exactly like "the fader is not wired up" — it was actually the
same stale splat, because no new one fired during either drag.

**Fix.** 0.99 per frame (a ~1.7s baseline), which is a level a transient can
actually stand out against — 20 splats in the same window afterwards. Paired
with a companion `SPLAT_FORCED_GAP_MS` ceiling so a track with no sharp
transients at all (a pad, a fade-in, a sustained vocal) still shows presence:
the hero rendering nothing while audio plays would defeat the point of
presence-gating entirely.

**Generalisable:** an adaptive threshold whose baseline is smoothed on the
same timescale as the thing it measures is not adaptive, it is a
self-cancelling comparison. The baseline's time constant has to be an order of
magnitude longer than the events being detected.

### B57 — the display pass normalised hue by a CLAMPED peak, so the brightest dye desaturated toward white while its halo stayed transparent: the fluid rendered as grey haze instead of light — **FOUND AND FIXED, Stage 7c**

Present since 7a and invisible as a defect until 7c asked the background to
look like something. The display shader did:

```glsl
float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
vec3 hue = a > 0.001 ? c / a : vec3(0.0);
```

Dividing by the *clamped* peak is the standard way to get a hot core — a
channel past 1.0 stays past 1.0 and clips toward white. Every reference fluid
demo does it, which is why it survived three stages unexamined.

It is wrong for a background composited with straight alpha over a page,
because it damages both halves of the result at once. In the core, dividing
by a clamp desaturates toward white — so the brightest dye is the *least*
coloured. In the halo, where the peak is below 1.0, the divide is a no-op and
alpha stays low — so the coloured part is the transparent part. The visitor
sees a washed-out grey smear with no saturated region anywhere.

Measured side by side at identical dye levels, same track, same moment:

| Denominator | peak | coverage ≥25% | reads as |
|---|---|---|---|
| clamped peak (7a/7b) | 0.37 | 2.6% | fog |
| true peak | 0.70 | 20% | light |

**Fix.** Divide by the true peak: `hue = c / peak`. The rendered hue is then
exactly the palette colour at every texel and density shows up purely in
alpha, so an over-full field goes more *opaque* rather than whiter.

This was first implemented as a per-theme `uBlowout` uniform, on the
hypothesis that dark theme wanted the hot core and only light theme could not
afford it. The measurement said both themes wanted the same thing, so the
uniform was **deleted** rather than shipped pinned to one value in both
callers — a knob that only ever takes one value is a false affordance.

**Generalisable:** technique defaults are tuned for the context they were
demonstrated in. A fluid demo renders onto its own black canvas, where
clipping to white is a highlight; composited over an arbitrary page with
straight alpha, the same operation is a desaturation. This is the third time
in Stage 7 that a published constant or idiom was right for its own regime and
wrong for this one (B53, B55, and now this).

### B58 — both audio envelopes started at zero, so every track's first five seconds read as a quiet track having a seizure — **FOUND AND FIXED, Stage 7c**

7c drives the fluid's character from two envelopes over broadband RMS: a fast
one (~50ms) and a slow one (~3.3s). `energy` is the slow one normalised;
`punch` is the ratio of fast to slow.

Both were initialised to 0. With a 3.3s time constant, the slow envelope needs
roughly five seconds to reach a track's real level — so for that whole opening
`energy` sat pinned at its 0.30 floor while `punch`, being fast/slow, read
**3.7** on completely ordinary material. Measured on Daft Punk at 4s in:
`energy 0.30, punch 3.71` where the settled values are `0.81` and `~1.2`.

Every track therefore began by rendering as maximally soft *and* maximally
transient at the same time — the two things the model is supposed to
distinguish, both wrong, in the exact window a visitor is most likely to be
watching, since it starts the moment they press play.

**Fix.** Prime both envelopes from the first real sample rather than letting
them climb from zero.

**Generalisable, and this is B55 one level up:** B55 was the wrong *time
constant* for a baseline. This is the right time constant with the wrong
*starting point*. Any smoothed baseline used as a comparison denominator has
two parameters, and a long time constant makes the initial condition matter
for exactly as long as it makes the baseline stable.

### B59 — the "transient detector" fired on 57–85% of frames, making it a metronome the cadence gate was silently doing the work of — **FOUND AND FIXED, Stage 7c**

`PUNCH_TRIGGER` — the fast/slow envelope ratio that counts as a beat worth a
splat — was set to 1.16, by analogy with 7b's `BASS_TRIGGER_RATIO` of 1.18.

Measured across four deliberately different tracks, the fraction of frames
exceeding 1.16 was **0.65, 0.85, 0.57, 0.57**. A detector that says yes most
of the time is not detecting anything; the refractory interval behind it was
deciding every splat, so the "beat-driven" field was actually a metronome
running at the cadence rate.

The cause is distributional. RMS over a 5ms window is heavily right-skewed, so
the fast envelope rides the peaks and sits well above the slow mean even on
perfectly steady material — mean punch measured 1.20–1.69 across the four
tracks, *above* the trigger. 1.16 was chosen against an intuition that steady
material sits at 1.0.

**Fix.** 1.45, above the skew, with the sparse-material fallback re-expressed
as a multiple of the current cadence (2.2×) rather than 7b's fixed 620ms — a
fixed floor drops five sixths of the beats on a 110ms-cadence track and fires
between beats on a 420ms one.

**Generalisable:** before setting a threshold on a derived ratio, measure what
that ratio actually does on real input. The value 1.16 is defensible from the
model and indefensible from the data, and only one of those was checked.

### D20 — a full-bleed animated background and readable hero text are in direct tension, and dimming the whole field is the wrong resolution — **RESOLVED, Stage 7c**

Recorded because it will recur: `#my-taste`'s visualizer and `#projects`' record-crate
scrub (ROADMAP Stage 7c+) put moving colour behind text the same way.

Measured over 16 seconds of one track at the amplitude that makes the hero
look alive, taking the worst frame for each element:

| | worst contrast |
|---|---|
| nav links | **1.1 : 1** |
| headline | **2.4 : 1** |
| tagline | 6.7 : 1 |

The obvious response — dim the field until its worst case is safe — is what
makes backgrounds like this look timid, and it is a bad trade on the
arithmetic alone: text occupies roughly a fifth of the hero and would set the
ceiling for all of it.

**Resolution.** Hold the dye back *only over the boxes that carry text*, in
the display shader, with both boxes measured from the live DOM rather than
hardcoded (`uCalmA`/`uCalmB`, separable smoothsteps, 0.075 feather). Retained
fractions derived from compositing, not taste: near-white text over dye at
alpha *a* sits at 5.2:1 for a = 0.4 and 3.9:1 at 0.5, so 0.4 is the last value
clearing 4.5:1 for small text. Navbar keeps 0.34, the text column 0.44 (the
headline is 4.5rem and needs only 3:1). Result on the same window: nav
**16.9:1**, headline **16.8:1**, tagline 6.5:1, crate 16.2:1.

Measuring from the DOM rather than hardcoding is what makes it survive the
mobile layout, where the text stacks above the deck and a desktop-derived
rectangle would mask empty space while leaving the text exposed.

**Generalisable:** when a background and its foreground conflict, mask the
background where the foreground is, not everywhere. And derive the mask's
geometry from the layout that actually shipped.

### D21 — "less dense" is governed by how fast dye LEAVES, not by how much goes in — **RESOLVED, Stage 7d**

Asked to make the fluid slimmer and more line-like, the intuitive lever is
the deposit rate: put in less dye. Measured, that produces the opposite of
slim.

A ribbon's visible LENGTH is travel speed x dye lifetime; its BRIGHTNESS is
deposit rate. Several combinations give the same length and look nothing
alike. Two, measured at the same moment in the same track:

| | mean alpha | coverage >=25% | coverage >=80% | reads as |
|---|---|---|---|---|
| slow travel + long life (deposit 0.22/s, dissipation 0.34) | 0.34 | 60% | 0% | dark olive murk |
| fast travel + short life (deposit 2.6/s, dissipation 1.7) | 0.27 | 35% | 11% | bright thin lines |

The first has SEVEN TIMES less dye going in and covers nearly twice as much of
the hero, with nothing bright anywhere. Old dye never leaves, so strokes smear
into each other and fill the gaps — and the gaps are exactly what make a line
read as a line rather than as a region.

**Resolution.** The shipped values put in nearly 12x the dye of the first
attempt and clear it about 5x faster. What "slim" actually asks for is
contrast between the stroke and the space around it, and that is a function
of the decay rate.

**Generalisable:** for any accumulating field — dye, trails, particle
histories, heatmaps — density is the ratio of injection to removal, and the
removal term is the one that controls structure. Reducing injection alone
lowers brightness while leaving the same area covered, which is the worst of
both.

### D22 — a single frame of an advecting field is one sample of a very wide distribution, and cannot be tuned against — **PROCESS NOTE, Stages 7c/7d**

Recorded because it wasted real time across two stages and will recur for any
future work on this background.

Instantaneous coverage of the hero's field ranges roughly **0.07 to 0.50**
around a median of 0.19–0.22. Consequences that actually bit:

- Two runs of the **same build** at 390x844 measured coverage 0.58 and 0.12.
  A parameter change was nearly adopted on that difference.
- A 7c sweep of dissipation x amplitude produced non-monotonic nonsense — one
  row at peak 0.30, the next at 1.4x the amplitude reading 0.97 — because
  every row was sampled at ten seconds while the field was still filling. A
  continuously-injected field has to be measured at EQUILIBRIUM, several time
  constants in.
- A palette screenshot of `lime` looked nearly empty and prompted an emitter
  change; the windowed profile afterwards showed lime's median coverage was
  0.57, and the screenshot had caught the tail.

**What works:** 40-second windows, report the median and the fraction below a
floor, and treat any single screenshot as an illustration rather than as
evidence. Two of the constants shipped in 7c/7d were chosen off single
samples and had to be re-derived.

### B60 — the ribbons' band ordering silently inverted, because the restoring force was applied as a heading bend rather than a position spring — **FOUND AND FIXED, Stage 7d**

Stage 7d lays the spectrum out vertically: five ribbons, one per frequency
band, bass low in the frame and air high. Each is pulled toward its band's
home row.

The pull was first applied by adding an offset to the DIRECTION vector before
normalising it. That is speed-dependent — a fast ribbon travels further per
frame than the bend can correct — and at the shipped travel speed the ribbons
simply outran it. Traced over 45 seconds, mean heights came out:

| band | home | measured mean |
|---|---|---|
| low | 0.20 | 0.28 |
| low-mid | 0.40 | 0.43 |
| mid | 0.58 | **0.71** |
| high | 0.74 | **0.69** |
| air | 0.88 | **0.64** |

The top three inverted — "air" sat *below* "mid". The whole point of stacking
by pitch was gone, and a still frame does not show it: the ribbons are in
plausible-looking places, just the wrong ones relative to each other.

**Fix.** Apply it as a positional spring (`y += (home - y) * k * dt`), which
acts the same at any speed, and raise k to 1.1/s. After: 0.23 / 0.29 / 0.48 /
0.61 / 0.70 — monotonic, with every ribbon still ranging the full width.

**Generalisable:** a restoring force added to a normalised direction is not a
restoring force, it is a bias whose strength depends on how fast the thing is
already moving. If the invariant is about POSITION, correct position.

### B56 — `SplitText` rewrites an element's DOM while React still renders into it, and the next React update takes the whole page down — **`#my-taste` KICKER + `#connect` TITLE/DESCRIPTION FIXED 2026-08-28; error boundary still owed**

> **The kicker instance is fixed (2026-08-28, desktop one-screen fit
> follow-up).** Making `#my-taste`'s cascade *animate* on a nav click (per a
> direct request) widened the race enough to reproduce reliably — 1-in-15 in
> a light-theme stress run. Applied the fix shape this finding always
> recommended: `kickerRef` moved off the `<a>` onto an inner
> `<span class="my-taste-heading-text">` (`display: contents`) that wraps the
> text but NOT `<AvatarSlot>`, so SplitText no longer rewrites DOM React also
> inserts into. Re-ran the stress: **0 / 30**.
>
> **`#connect` got the same fix, 2026-08-28 (second follow-up).** A direct
> request — twice — to have `#connect` *animate* in on a nav click rather
> than snap meant its `SplitText` title/description tween now plays for
> ~1.5s on a programmatic scroll, the exact window the snap used to close.
> Rather than keep snapping, closed it structurally: `.contact-title` /
> `.contact-description` text is now wrapped in inner
> `<span class="contact-title-text">` / `<span class="contact-description-text">`,
> and every DOM-rewriting op (SplitText's entrance, ScrambleTextPlugin on
> send) targets the inner span. React only ever renders a constant string
> into those spans, so it never reconciles a child of the node GSAP
> rewrites. Stress run with connect animating: **0 / 30**, then **0 / 50**.
>
> **The missing error boundary is still owed** — it is what turns any future
> instance of this class (or B64's) from a white page into a degraded
> section, and these fixes only closed the two known triggers.

> **Was unfixed as of the Stage 7 rebuild (2026-08-25).** The Stage 7 work hit
> the same *blast radius* from an unrelated cause — a temporal-dead-zone throw in
> the hero background's mount effect blanked the entire site (**B64**) — which is
> the second independent demonstration that the missing piece is not either
> component but the absence of an **error boundary anywhere in the tree**. One
> boundary around the routed content would turn both of these from a white page
> into a missing section. Worth pairing with the fix rather than shipping it
> alone.

**This is the root cause of `D17`**, which recorded the same crash during
Stage 3 Task 11.2, confirmed it pre-existing, and stopped at *"likely
mechanism, not yet root-caused: a classic shape for a lost-race between an
async image event and an unrelated re-render."* That guess was close — it is a
race involving the image fetch — but the other party to the race is not an
unrelated re-render, it is GSAP rewriting the DOM out from under React, which
is why it never reproduced reliably enough to pin down. D17's recommendation
to add an error boundary still stands on its own merits; it would turn this
from a blank page into a broken section, which is worth having regardless.

Found again while running Stage 7c's light-theme fluid sweeps: the entire
React tree unmounted mid-run and the hero canvas disappeared with it. Not a
fluid bug — the fluid was the thing that noticed.

`my-taste.jsx` renders the section kicker as:

```jsx
<a className="my-taste-heading-link" ref={kickerRef}>
    <AvatarSlot imageUrl={avatar.imageUrl} … />
    my taste
    …
</a>
```

and then, in its GSAP cascade, calls
`new SplitText(kickerRef.current, { type: "words" })`.

SplitText replaces that element's contents with its own generated word spans.
React is not told. `AvatarSlot` is a React child of the same element and
returns `null` until the Spotify profile fetch resolves — so when the avatar
lands (or fails, or the `theme` state changes and the section re-renders),
React tries to insert into a DOM it no longer has an accurate record of and
throws `Failed to execute 'insertBefore' on 'Node'`. There is no error
boundary, so **the whole app unmounts** — a blank page, not a degraded one.

The source comment right above `AvatarSlot` says it is *"Not part of
kickerRef's SplitText pop (that only ever touched the surrounding TEXT
nodes)"*. That is the actual defect: SplitText takes an ELEMENT, not a
selection of nodes, and rewrites everything inside it. The comment describes
the intent; the call does something else.

**It is a race, which is why it looks intermittent and theme-specific.**
Whether the avatar fetch resolves before or after the cascade runs decides
whether it crashes. Measured on the current tree:

| Build | Trigger | Result |
|---|---|---|
| dev (5173) | load with `theme=light` already stored, no interaction | **tree unmounted** |
| dev | load dark, no interaction | fine |
| dev | load dark, toggle to light | fine |
| production build on 5173 | load dark, toggle to light | **tree unmounted** |
| production build on 5173 | load light, scroll to `#my-taste` | **tree unmounted** |
| production build on 5173 | load light, no interaction | fine |
| live `diegodamian.com` | both themes, no interaction | fine |

Light theme is not the cause — it is a re-render trigger (`my-taste.jsx`'s
own `theme` state) that happens to lose the race more often. Dark theme wins
the same race by timing, not by design.

The live site not reproducing is **not** evidence it is safe: different
network latency on the avatar fetch moves the race, and the two crashing rows
above are the bundle that would be deployed next.

**Fix shape (one line, not applied here — different section, and it is a real
call about who owns that subtree).** Either give SplitText an element that
React does not render into — wrap just the literal text in its own
`<span ref={kickerRef}>` and leave `<AvatarSlot>` outside it — or hold the
cascade until `avatar.status` has resolved. The first is preferable: it makes
the ownership boundary explicit rather than depending on ordering.

**Generalisable, and this codebase now has two instances of it:** any library
that rewrites DOM in place (SplitText, Flip, third-party widgets) must be
pointed at a subtree React does not also render into. "It only touches the
text nodes" is not a property SplitText has.

### D14 — a scroll captured by a section's own hold can only be released by that section's own escape hatch, and only programmatic scrolls trigger it

Found while re-capturing `#projects`' screenshots (Stage 3 Task 10), not a live-visitor
bug — but a real gap in how `about.jsx`'s (and `my-taste.jsx`'s) scroll-hold decides
whether to hold at all. Both check `isProgrammaticScrollActive()` (`lib/scroll.js`) and
skip holding if true, specifically so a nav click carrying a visitor straight through a
hold-gated section toward another one doesn't trap them for its full ~2.9s entrance. That
flag is only ever set by this app's OWN `scrollToSection()` — a scroll reaching the same
position through any OTHER means (a raw `element.scrollIntoView()` call, a browser
extension, assistive tech jumping to a landmark) looks identical to an organic visitor
scroll to this check, so the hold engages for real. If that hold-triggering scroll can't
be followed by real, sustained wheel/touch/keydown input (the hold's own release
mechanism, alongside its own timeline finishing) — which a one-shot programmatic jump
generally can't — the section stays captured with no way out. Reproduced concretely: this
project's own `design-review/capture-screenshots.mjs` used `el.scrollIntoViewIfNeeded()`
to reach `#projects`, whose real DOM position sits below `#about`; that jump crossed
About's hold trigger, engaged it (Lenis stopped, scroll pinned at `scrollY: 910`), and the
page never moved again — confirmed live, stuck at the identical position even 3.6s later,
well past the hold's own ~2.9s bound. Worked around in the capture script itself by
navigating through the real nav link instead (`element.click()` on `a[href="#id"]`, which
IS tracked as programmatic) rather than a raw scroll — full writeup in `STATUS.md`'s own
dated entry. Not fixed at the application level: no real visitor scrolls 5000+px in a
single instantaneous native jump the way only test automation does, so this isn't scored
as a live bug. Worth revisiting if this site ever grows a skip-link, in-page search, or
any other jump-to-section feature that doesn't route through `scrollToSection()`.

### B61 — the fix for "dev diagnostics ship to production" silently froze them instead, because **object spread invokes getters** — **FOUND AND FIXED, Stage 7 rebuild**

Stage 7d found that dev-only diagnostics reach the production bundle: a
**property of an object literal** is not tree-shakeable, since a minifier cannot
prove nothing reads it by name. `fluid-sim.js` shipped `fieldStats`, `benchmark`
and `setSolver`. The fix it applied was to spread them behind a flag:

```js
return {
    ...realApi,
    ...(import.meta.env.DEV ? { get columnCount() { return columns; } } : {}),
};
```

That does remove them from the build. It also **breaks them in development**,
which is worse than the bug it fixes, because it fails silently and in the
direction of "looks fine".

**Object spread reads every own enumerable property, getters included, and copies
the resulting VALUE.** The property on the spread-into object is a plain data
property from that moment on. So the getter runs exactly once — at construction —
and reports that value forever.

Caught by a measurement that disagreed with itself: `__skylineDebug.columns`
reported **20** on a 1440px viewport where the renderer was demonstrably drawing
**44**, and kept reporting 20 after a resize to 900px and back. 20 was
`COLUMNS_MIN`, the value the variable held when `createSkyline()` returned. Five
other diagnostics (`heights`, `rawLevels`, `gainReference`, `binRanges`,
`columnEdgesHz`) had frozen with it, and any measurement taken through them in
that window is snapshots of construction time rather than live readings.

**Fix.** `Object.defineProperties` inside an `if (import.meta.env.DEV) { … }`
**statement**. A statement guarded by a constant-folded condition is genuinely
removed by the minifier, and the getters defined inside it stay getters.

```js
const api = { /* real API */ };
if (import.meta.env.DEV) {
    Object.defineProperties(api, { columnCount: { get: () => columns } });
}
return api;
```

Verified in **both** directions, because either one alone would have passed here:
live values track a resize (44 → 30 → 44), and `dist` contains none of
`__skylineDebug`, `solvedFor`, `setPalette`, `binRanges`, `columnEdgesHz`,
`rawLevels`, `gainReference`, `usesRoundRect` or `BRIEF_PALETTE`.

*(Two apparent hits when grepping `dist` are false positives, named here so the
next check does not re-investigate them: `setIndex` is GSAP's ScrambleText
plugin, and `columnCount` is React's list of unitless CSS properties. Grep
case-sensitively and read the context.)*

**Generalisable:** a getter is not a value, and every mechanism that "copies an
object" in JavaScript — spread, `Object.assign`, `{...a, ...b}` — flattens it into
one. If a property must stay live, it has to be **defined** on the target, not
copied onto it.

### B62 — `analyser.fftSize` 256 cannot feed a log-spaced spectrum display at all — **FOUND AND FIXED, Stage 7 rebuild**

The hero's `AnalyserNode` was built in Stage 1 at `fftSize = 256` and nothing read
it until Stage 7. 256 gives 128 bins; at this project's 48 kHz context each bin is
**187 Hz wide**.

A skyline spaced by *pitch* puts its first twenty columns between 32 Hz and
500 Hz — 45% of the hero's width — which is entirely inside the first two or three
of those bins. Every one of them reads the same number.

Measured on **rendered column heights** rather than on the bin arithmetic, over
240 frames of the same playing track, counting adjacent pairs indistinguishable
(<0.005 apart) on more than 80% of frames:

| fftSize | bin width | flat bass pairs | mean neighbour difference (bass half) |
|---|---|---|---|
| 256 | 187 Hz | **7 of 19** — a run of eight columns moving as one block | 0.0066 |
| **2048** | **23 Hz** | **0 of 19** | **0.0402** |

Six times the detail, in exactly the region log spacing exists to make room for.

**Fix.** `fftSize = 2048`. Cost is a 43 ms analysis window and a 1024-byte copy
per frame; the FFT is computed by the audio graph whether or not anyone reads it.

Two supporting details in the renderer matter as much as the constant. Columns
**narrower than one bin interpolate** between adjacent bins rather than indexing
an integer bin — that is what keeps the lowest six distinct even at 2048. Columns
**wider than one bin take the max, not the mean** — a treble column spans ninety
bins and averaging buries a cymbal in the silence either side of it.

**Generalisable:** the default `fftSize` is fine for a level meter and wrong for
anything spaced logarithmically. Check the bin width against the *narrowest*
bucket the display asks for, not against the audible range.

### B63 — cancelling the RAF left the last frame painted, so a gate closing mid-playback froze the skyline on screen — **FOUND AND FIXED, Stage 7 rebuild**

The presence model has three independent gates: the deck is playing, the hero is
in view, the tab is visible. `sync()` started and stopped the loop from all three.

The **clear** lived in the frame callback, on the settle-complete path only —
which is correct for the way a track ends, and wrong for the other two gates.
Scrolling the hero away or hiding the tab cancels the RAF *between* frames, so
whatever was last drawn stays on the canvas indefinitely, waiting to be seen for
one tick when the visitor comes back.

Measured: hiding the tab mid-playback left **2,364,869 lit pixels** on the canvas
with the loop stopped, reported as state `idle`. The state flag said blank; the
pixels said otherwise.

**Fix.** Clear on every stop, in `sync()`, not only when a settle finishes. After
it: **0 lit pixels and 0 frames advanced** for out-of-view, tab-hidden, idle and
post-settle alike.

**Generalisable:** "stopped" and "blank" are different properties and a state flag
only tracks the first. This is why every presence check in this project counts
**lit pixels** off the real canvas rather than reading the component's own state.

### B64 — a `const` arrow function called before its declaration blanked the entire site, again with no error boundary to catch it — **FOUND AND FIXED, Stage 7 rebuild**

While wiring the horizon measurement, `sizeToHost()` was called at its definition
site — above the `const measureBaseline = () => …` it calls. A `const` in the
temporal dead zone throws on access, so the effect threw during mount:

```
Cannot access 'measureBaseline' before initialization
```

React unmounted the whole tree. `document.getElementById('root').children.length`
was **0** — a completely white page, not a missing background.

Trivially fixed by moving the declaration above its first use. It is logged
because of the second half: **this is the third time a single component throwing
has taken the entire site down**, and the reason is unchanged from **B56** — there
is no error boundary anywhere in the tree. A decorative background that fails
should cost the background, not the portfolio.

See **B56** for the same failure mode reached from `SplitText` collisions in
`#my-taste` and `#connect` — both specific triggers are now closed (inner
split spans), but the underlying gap (no error boundary) is unchanged.

**Generalisable:** function *declarations* hoist; `const` arrow functions do not.
Inside a long `useEffect` body, ordering is load-bearing and the failure is a
hard throw at mount rather than an undefined call.

### D13 — the two spacing systems this project has been carrying

`about.jsx`/`my-taste.jsx` use raw px throughout (5/10/15/20/40/50/60/70), while
`connect.jsx`/`portfolio.jsx` use rem (0.5/0.75/1/1.5/2/3/6/10rem) — two grids built
independently that barely overlap. Not a bug on its own (nothing visibly breaks), but it
is the reason `--space-1..9` exists (`STATUS.md`, Stage 3 Task 1) rather than a smaller
patch — there was no single existing system to extend.

### B65 — `margin: 0 auto` on a flex item silently cancels `align-items: stretch`, so `.jcard` ignored its own `max-width` and rendered at ~190px — **FOUND AND FIXED, Stage 3 Task 1 revision**

Built `#connect`'s new J-card (`.jcard`, `main.scss`) to stretch to fill its
column-flex parent (`.contact-form`) and clamp at `max-width: min(320px,
90%)`, centered via `margin: 0 auto` — the obvious, everyday way to center a
block. Measured live instead of assumed correct: it rendered at a
content-box width of **189px**, nowhere near the 320px cap, on every
viewport tested.

**Root cause.** Per the flexbox spec, an `auto` margin on a flex item's
cross axis absorbs the alignment space itself — the browser hands the
leftover room to the margin instead of stretching the box, which is exactly
what makes `margin: 0 auto` work as a *main-axis* centering trick elsewhere
on this site. Applied to a flex item's *cross*-axis margin instead (a
column container, so cross-axis is horizontal), it silently opts the item
out of `align-items: stretch` altogether, and the item falls back to
shrink-to-fit/content-based sizing — its `max-width` never gets a chance to
clamp anything, because stretch (the mechanism that would have grown it
toward that cap) never ran.

**Fix.** `width: 100%` (gives the item a definite size for `max-width` to
actually clamp) + `align-self: center` (positions the clamped result — a
stretched-then-clamped item doesn't self-center on its own) — no `margin:
auto` anywhere on the element. Re-measured: 320px content-box at every
breakpoint from 1440px down to 390px, matching the intended cap exactly.

**Generalisable:** `margin: auto` and `align-items: stretch` compete for the
same leftover space on a flex item's cross axis, and the margin wins
unconditionally — reach for `align-self`/`justify-self` to center a
flex/grid item, not auto margins, whenever that item also needs to stretch
or clamp against the container.

### B66 — the message textarea was missing its own class name, so its entire ruleset — including the `box-sizing: border-box` fix B42 already established — silently never applied — **FOUND AND FIXED, Stage 3 Task 1 revision**

While rebuilding the compose card as `.jcard` (above), the `<textarea>`
itself was never given `className="jcard-textarea"` — a plain omission,
not a typo in the selector. Every rule scoped to `.jcard-textarea` in
`main.scss` (background, padding, the auto-grow max-height, the focus/
invalid outlines, and B42's own `box-sizing: border-box` overflow fix)
consequently matched nothing, and the field rendered with the browser's
bare default textarea styling.

Caught by a direct DOM query (`document.querySelector('.jcard-textarea')`
returning `null`) during the fit-ratio verification pass, not by eyeballing
a screenshot — the field's fallback appearance was plausible enough at a
glance (a plain box with a placeholder) that a visual pass alone likely
would have missed it.

**Fix:** added the missing `className`. **Generalisable:** when a styled
element renders "plausibly but not quite right," query for the class
itself before auditing the CSS rule — a class name typo'd on the JSX side
produces a real, present, entirely unstyled DOM node that a screenshot
alone can't distinguish from "the CSS is wrong."

### B67 — `.jcard-submit`'s background visibly flashed on click even though no declared `background-color` rule was ever changing — **FOUND AND FIXED, Stage 3 Task 1 revision follow-up**

Reported live: clicking the J-card's submit button changed its background
color, abruptly, with no transition. Sampled `getComputedStyle(button)
.backgroundColor` at `pointerdown` before assuming a CSS rule was at
fault: it read identically before and during the press. The declared
background was never the thing changing.

**Root cause.** `.jcard-submit` is a plain `<button>` with no `appearance`
reset, so it kept the browser's default `appearance: auto` — which lets
the OS/browser paint its OWN native pressed-state affordance on top of (or
interleaved with) custom styles, independent of any CSS property this
stylesheet or GSAP's press/release tweens (`connect.jsx`) actually control.
That native repaint is instant, with no transition of its own, which is
exactly what read as "the background changes, and doesn't look smooth."

**Fix:** `appearance: none` (plus `-webkit-tap-highlight-color:
transparent` as a second, defensive fix for the same class of native-chrome
flash on WebKit touch) — removes the native chrome entirely, leaving only
the declared styles and GSAP's own press/release transform.

**Generalisable:** a visual change on `:active`/click that doesn't match
ANY declared CSS property is a strong signal to check `appearance` before
anything else — native form-control chrome (`auto` is the default on
`<button>`, `<input>`, `<select>`) paints independently of custom
`background`/`box-shadow` rules, and `getComputedStyle` won't reveal it
because it isn't a CSS property value at all. Confirm with a direct
before/during sample rather than assuming which rule is "obviously"
responsible.

---

### D42 — `body { overflow: hidden }` does not lock this page, because Lenis makes `<html>` the scroller — **FOUND AND FIXED, Stage 12.3 (2026-11-27)**

Stage 12.2's bottom sheet locked the page behind itself with
`document.body.style.overflow = "hidden"` and a note that Stage 12.3 would
also need `lenis.stop()`. Both halves turned out to be necessary and the first
half was aimed at the wrong element.

Measured on the live site with the sheet open:

```
overflow  root=hidden auto   body=visible
```

Lenis's own `.lenis` class puts `overflow: hidden auto` on the **root**
element, which makes `<html>` the scroll container. `<body>` is not scrolling
anything, so setting `overflow: hidden` on it locked nothing at all. With a
real wheel event dispatched behind an open sheet, the page moved a full
**400px**.

The fix sets both, and the comment in `bottom-sheet.jsx` now says which one is
load-bearing and why. `lenis.stop()` is still required alongside it: Lenis
drives scroll from its own rAF loop and would keep writing positions through
any overflow value. Stopping it is what makes the gesture inert rather than
merely clamped.

**`/lab/player/` structurally could not catch this.** The lab has no Lenis, so
the root element is not its scroller and the body lock appeared to work there.
That was predicted in 12.2's own note — it is recorded here because the
prediction was right for a reason worth keeping: **a lab that omits a global
is a lab that cannot test anything that global changes.**

**Two measurement traps on the way, both of which produced a confident wrong
answer.**

1. **`data-lenis-stopped` does not exist** in this version. Lenis signals a
   stop with the **class** `lenis-stopped`. The first probe read the attribute,
   got `false` from a correctly stopped instance, and pointed at the wrong
   bug.

2. **`window.scrollBy()` cannot test an overflow lock.** Per spec,
   `overflow: hidden` blocks *user* scrolling but still permits *programmatic*
   scrolling — so `scrollBy` moved the page 400px through a lock that was by
   then working correctly. The check only became real when it dispatched a
   **wheel event through CDP** (a `WheelEvent` constructed in page script is
   untrusted and scrolls nothing) **and added a control**: the same gesture
   with the sheet shut, which has to move the page. "It did not scroll" is
   worthless alone — it is trivially true if the page is short, if the wheel
   missed, or if the sheet never opened.

Pinned by cases 6–8 of `design-review/mobile-v3/pocket-player.mjs`.

---

### D43 — the navbar outranks the sheet, so a nav tap scrolled a page hidden behind a modal — **FOUND AND PARTLY FIXED, Stage 12.3 (2026-11-27)**

Visible in `design-review/screenshots/mobile-v3-sheet-dark.png`: with the
now-playing sheet open, the logo and hamburger are still drawn over it. The
sheet is `z-index: 80`; the navbar is `1000`. That layering was deliberate in
12.2 and only became a problem when the sheet started holding the real deck.

The sheet is `role="dialog" aria-modal="true"`. A control that stays tappable
above an `aria-modal` dialog is a contradiction, and the behaviour was worse
than the inconsistency: tapping "Experience" ran `scrollToSection()`, which
passes `force: true` specifically so a stopped Lenis cannot refuse it — so the
page travelled to a section **behind a full-screen sheet**, and the visitor's
next dismissal dropped them somewhere they never saw themselves go.

**Fixed for the harmful half:** `sections/home.jsx` closes the sheet when a
programmatic scroll begins. Hooked to `onProgrammaticScrollChange` rather than
to the navbar, because that is the existing signal for "something is driving
the page somewhere deliberately" and it covers nav clicks, deep links and
`use-hash-scroll`'s ResizeObserver re-issue in one subscription. Closing also
restarts Lenis through the sheet's own cleanup, which the scroll then needs.

Verified end to end (case 10 of `pocket-player.mjs`): sheet open → hamburger →
"Experience" → sheet closed, `lenis-stopped` gone, hash `#experience`, section
top at **132px**, inside the −5..260 navbar-offset window the navigation suite
already uses. The arrival is asserted deliberately: an earlier version of that
check tested only the close, and would have passed on a navigation that went
nowhere.

**Still open, for 12.4:** the layering itself. Either the sheet rises above the
navbar, or the navbar hides while a sheet is up. Closing on navigation stops
the visitor being stranded; it does not make a tappable bar over a modal
correct.

### B68 — `align-items: center` on an unevenly-tall two-column row centers each column to its OWN offset, not to a shared top edge — **FOUND AND FIXED, Stage 3 Task 1 revision, second follow-up**

Built while turning `#connect`'s single stacked column into a text-left/
card-right row (`.contact-container`, `main.scss`): copied
`.about-me-container`'s own `align-items: center` on the theory that this
was the same "text beside a visual object" case that rule already covers.
Measured live before assuming it read fine: the heading's own top edge
landed well BELOW the card's top edge, a real misalignment, not a
deliberate stagger.

**Root cause.** `.contact-section` (the parent) is itself a flex row with
no `align-items` override, so its default `align-items: stretch` was
already stretching `.contact-container` to the SECTION's own height —
routinely 200-250px taller than the container's actual content, a
pre-existing quirk `.contact-title`'s own `padding-top` comment already
worked around for the single-column case. Once `.contact-container`
became a flex row of its own with `align-items: center`, that leftover
height got distributed by centering `.contact-copy` (short — a heading
and two lines) and `.contact-visual` (tall — the ~604px card)
INDEPENDENTLY within it. Two children of very different heights, each
centered to its own offset inside the same box, do not share a top edge —
the taller one's centered position sits higher than the shorter one's.

**Fix:** `align-items: flex-start` instead of `center` on
`.contact-container`. Pins both columns' top edges together, and is also
a closer continuation of the column's pre-existing (top-aligned, plain
block) behaviour than `center` ever was.

**Generalisable:** `.about-me-container`'s own `align-items: center`
isn't a template to copy by default for "text beside a visual object" —
it works there specifically because the two children are closer in
height. Before reusing an alignment rule from a similar-looking layout
elsewhere on the page, check whether ITS OWN children's height ratio
still holds for the new case; if the new pair is far more mismatched,
measure the rendered top edges live rather than assuming the borrowed
rule generalises.

---

### D44 — the sheet's pull-to-dismiss claims downward drags on controls inside it, so the pitch fader and the sheet both move at once — **FIXED (2026-12-13, Stage 12.5 step 3)**

Reported by the owner on 2026-11-27, right after 12.3 landed: *"the pitch
fader has a weird behavior when you scroll up and down because of the pop up
window."* Deliberately **recorded rather than fixed** — the owner asked to
keep building and debug later. The mechanism is written down here so that
later is a short job.

**Reproduced** by `design-review/mobile-v3/fader-in-sheet.mjs`, Pixel 7, real
CDP touch, a 45px drag on the fader handle inside an open sheet:

```
DRAG UP 45px   (control)        pitch=+6.8   sheet y=0px
DRAG DOWN 45px (reported case)  pitch=-6.8   sheet y=45px
```

**Both controls respond to the same finger.** The fader bends the pitch *and*
the sheet follows the drag. At 45px the sheet snaps back (the dismiss
threshold is a third of its height), so it reads as the sheet "wobbling"
under the thumb — but a longer pull would dismiss the sheet in the middle of
a pitch bend.

**The upward drag is the control, and it is what proves the diagnosis.** The
sheet only pulls downward, so upward the fader works perfectly and the sheet
stays at 0. The fader is not at fault.

**Mechanism.** `bottom-sheet.jsx` attaches its pull handler to
`.sheet-scroll` and arms it on **any** `pointerdown` while that scroller is
at its top:

```js
const onPointerDown = (event) => {
    if (!event.isPrimary) return;
    startY = event.clientY; startTop = scroller.scrollTop;
    mode = startTop <= AT_TOP ? "undecided" : null;
};
```

The deck — and therefore the fader — is a child of `.sheet-scroll`, and sits
at its top. So a downward drag on the fader *is* a downward drag from
scroll-top. Nothing asks whether the finger landed on a control. This is the
same decision **D40** got right for scrolling and did not generalise: D40
taught the handler to distinguish *scroll* from *dismiss*, but not *neither*.

**The fix is a hit-test at arm time, not another threshold.** A control
inside the sheet should opt out of the pull:

```js
if (event.target.closest("[data-sheet-no-pull]")) { mode = null; return; }
```

…with `data-sheet-no-pull` on the fader (and on the platter, which owns the
scratch gesture and will have exactly this problem the moment anyone drags it
downward). Opt-out rather than opt-in, and an explicit attribute rather than
sniffing for `<button>`/`<input>`: the fader's real target is a `<div>` that
GSAP Draggable owns, so a tag-name test would miss the one control that
already demonstrates the bug.

**Do not reach for `stopPropagation()` on the control.** Draggable binds at
the document level, so stopping propagation to fix the sheet would break the
fader instead — trading one broken gesture for another.

**Also check at the same time:** the platter's scratch gesture
(`handleScratchDown`) has the same shape and the same exposure, and is not
covered by the reproduction above.

---

#### Fixed — 2026-12-13, Stage 12.5 step 3

Resolved **in two halves, a stage apart**, and the halves are worth keeping
distinct because only one of them was the fix written above.

**The fader half dissolved rather than being fixed.** Step 2 made the fader a
horizontal strip, and `Draggable` writes `touch-action` inline from its `type`
— `type: "x"` gives the handle `pan-y`. So down is no longer a pitch axis at
all, and over a horizontal control a downward swipe *should* dismiss the
sheet. The strip therefore has **no** `data-sheet-no-pull`, deliberately. This
is why the original reproduction script now reports a false alarm (**B79**).

**The platter half got the fix as prescribed.** `[data-sheet-no-pull]` on
`.turntable-platter`, hit-tested at arm time in `bottom-sheet.jsx`'s
`onPointerDown`:

```js
if (event.target instanceof Element
    && event.target.closest("[data-sheet-no-pull]")) { mode = null; return; }
```

Not `stopPropagation()` (Draggable binds at the document level, so that breaks
the control instead), not a tag-name sniff (the platter's target is a `<div>`),
and not opt-in (pull-from-content stays the default).

**Measured — `design-review/mobile-v3/platter-in-sheet.mjs`, 4/4, and
reverse-tested by stashing both source files:**

```
                                  without the fix   with the fix
1  downward scratch, sheet y      0 -> 140  FAIL    0 -> 0   PASS
2  control: the platter turned    -278deg   PASS    -278deg  PASS
3  control: header still dismisses y->300   PASS    y->300   PASS
4  the strip still yields to it    y->140   PASS    y->140   PASS
```

Cases 2–4 pass identically either way, which is what shows the fix is
**surgical** rather than merely effective — "the sheet did not move" would
otherwise be satisfied by a dead platter (2) or by a pull broken outright (3).

One thing worth knowing for the next control that opts out: `mode = null` is
the same state a scrolled-content pointerdown produces, and `touch-action` is
already `none` on the scroller at scroll-top. So "the browser owns it" resolves
to "nobody but the control owns it", which is exactly what a scratch wants —
but a control that expected *native scrolling* to take over would need more
than this attribute.

### B69 — `.home` rendered 180px taller than one screen: `content-box` `height: 100vh` + padding — **FOUND AND FIXED, desktop one-screen fit pass (2026-08-28)**

Measured every section against the viewport via its real nav link. `#home`
overflowed one screen by exactly **180px** at every desktop size (box read
1080px against a 900px window). `.home` sets `height: 100vh` and
`padding: 120px 0 60px` with no `box-sizing` override, so on the default
`content-box` the 180px of padding is drawn *outside* the 100vh — the
rendered box is 100vh + 180. The turntable / name / crate themselves fit
fine; this was pure dead space that pushed `#about` down and left a phantom
scroll gap under the hero.

**Fix.** `box-sizing: border-box` on `.home` (padding now inside the 100vh;
`overflow: hidden` already guards anything that doesn't fit, and the deck
is only ~493px tall at 1440px). Plus `@media (max-height: 760px) { padding:
88px 0 40px }` so a real ~768px-tall browser window keeps the deck's
clearance — the same short-viewport lever `.about-me-section` uses.

**Same class as B33 / B34 / B42.** This file's fourth `content-box` +
padding overflow. There is still no global `box-sizing: border-box` reset
(deliberately — see B70); each offender is fixed in place.

---

### D45 — the hero's preview deck ran its whole drop behind the sheet, so it read as a pop rather than as motion — **FOUND AND FIXED, Stage 12.4 (2026-11-27)**

Reported by the owner the moment 12.4 part 2 landed: the hero deck's
animation was *"kinda effy."* Diagnosed by sampling the deck's pose during a
drop rather than by watching it.

```
t+200ms   sheet=true   hero plinth mid-tilt
t+1100ms  sheet=true   record falling (z=115)
t+1700ms  sheet=true   record landed  (z=6)
sheet closed -> deck ALREADY tilted, open and spinning
```

The hero deck dropped the instant the track changed — which is the same
instant the sheet starts rising **over the hero**. So the entire ~2.6s
choreography played behind a full-screen overlay.

**Two consequences, and the reported one is the second.**

1. A complete CSS 3D choreography ran invisibly, at the exact moment the real
   deck inside the sheet was running its own. Two of them competing for a
   frame budget Stage 12.1 measured as having nothing spare at 4× CPU
   throttle.
2. Dismissing the sheet revealed a deck that had silently become tilted, open
   and spinning. Nobody saw it move, so it read as a **pop**. The animation
   was never the problem; its *timing* was.

**Fix: defer the drop until the hero is actually on screen.** The effect
takes `sheetOpen` as a dependency and does nothing while covered, so the
record now lands in the hero **as the sheet slides away** — a handover rather
than a second performance of the same beat. Keyed on track id, so dismissing
and reopening the same record does not re-drop it.

**Deferring the drop was not enough, and that is the part worth keeping.**
The first fix left the platter turning: 3 of 5 samples still showed movement
with the sheet open. A continuous rotation is far cheaper than the drop, but
it is not free, and there is no value at all in turning a platter inside an
opaque full-screen overlay on a phone. The platter is now **parked** while
covered — `setPlaying(false)` — rather than merely left undriven, so the deck
settles to genuinely zero motion instead of coasting. The spin-up on dismiss
is then visible and reads as the deck waking as it is revealed.

Pinned by `design-review/mobile-v3/hero-deck-timing.mjs`, **2/2**:

```
A  hero deck is motionless while the sheet covers it
   5 samples with the sheet open, 0 showed movement
B  control: the drop RUNS once the sheet is out of the way
   pose at close -> mid-drop: changed; mid-drop -> settled: changed
```

**B is the control and the file is worth little without it.** "The deck did
not move" is trivially satisfied by a deck that never animates again, so the
second case asserts the drop was *deferred*, not deleted — and samples
mid-drop rather than after it, because two settled poses would also compare
equal on a deck that teleported.

**The general rule this is an instance of:** anything animating behind an
opaque overlay is work with no viewer. Worth checking the same way whenever
something is covered rather than unmounted — which, on this site, the sheet
always does.

### B70 — `.contact-section` rendered ~160px taller than one screen, same `content-box` cause — **FOUND AND FIXED, desktop one-screen fit pass (2026-08-28)**

`#connect` overflowed by ~160px at 1440×900 (box 916px against a 756px
`min-height`), and at 1366×768 the J-card's Send button was fully below the
fold. `.contact-section` sets `min-height: calc(100dvh - navbar)` and
`padding: 5em 2rem` on the default `content-box`, so — exactly as B69 —
the 10em of vertical padding rendered outside the `min-height`. The J-card
was also genuinely tall on its own (~604px: a 280px `min-height` textarea
plus a 126px name/email header).

**Fix.**
- `box-sizing: border-box` on `.contact-section`; vertical padding `5em →
  3em`; `min-height` retargeted `calc(100dvh - navbar)` → `calc(100dvh -
  scroll-offset)` (the section lands 24px below the navbar via B3's
  `scroll-margin-top`, so `- navbar` alone poked 24px past the fold —
  `connect.jsx`'s own onEnter fit check computes its own JS figure and
  doesn't read this value, verified).
- `.jcard`: `padding-top space-6 → space-5` (and `.jcard-spine`'s matching
  negative margin), `gap space-4 → space-3`, header `gap space-3 → space-2`,
  name/email input `font-size 1.1rem → 1rem` + tighter padding,
  `.jcard-textarea` `min-height 280px → 220px` (`max-height` and
  `connect.jsx`'s `MESSAGE_MAX_HEIGHT = 420` unchanged — still ≥ the min).
  Card ~604px → ~500px.

**Why no global `box-sizing` reset**, asked again here: `main.scss` is
~5,400 lines of hand-tuned rules, many assuming `content-box` (the
turntable's percentage-inset geometry, `.university-logo`'s 150px + 50px
padding pattern, B7). Flipping the box model globally would silently shift
dozens of measured layouts. Stage 8 candidate, not a quick cleanup.

---

### B71 — a consumed one-shot entrance pin keeps displacing its section ~200px, so nav revisits land wrong — **FOUND AND FIXED, desktop one-screen fit pass (2026-08-28)**

`#my-taste` and `#connect` each build a scroll-triggered entrance as a
`ScrollTrigger.create({ pin: true, end: "+=200", once: true })` whose
timeline plays on its own clock (held via `lenis.stop()`, not scrubbed).
The `+=200` span is deliberate — B30's own note plus `my-taste.jsx`'s
comment: a 1px span can be jumped clean over by one fast scroll tick, so
`onEnter` needs real room to fire inside.

**The bug.** Once that pin has been scrolled through once, ScrollTrigger's
pin-spacer stays in the layout at `element height + 200`, and after the
pin range is passed the pinned element sits at the *bottom* of that spacer
— i.e. 200px below the top of the spacer, which is what the outer
`#my-taste` / `#connect` wrapper (the element `scrollToSection` targets and
`scroll-margin-top` is on) wraps. Net: a nav click back to the section
after an earlier scroll-through scrolled the wrapper to the offset but left
the real content **200px lower** — measured `.my-taste-section` top at
368px where 168px was intended, its bottom row of cards cut off; the same
for `#connect`'s Send button. A *fresh* nav click (pin not yet consumed)
and organic scroll both landed correctly — only the revisit was wrong.

**First fix, then reverted — `retirePin()`.** The first pass added an
`st.kill()` + deferred `ScrollTrigger.refresh()` once the entrance had
played or been skipped, on the theory that a one-shot pin has no reason to
keep existing. It fixed the revisit case, but live testing showed it *made
B72 worse*: killing the spacer mid-scroll (during the nav Lenis animation)
collapsed the layout out from under Lenis's still-running target, so a
fresh nav click to `#connect` OVERSHOT the whole section and dropped the
visitor into the footer with the heading and card top scrolled behind the
navbar.

**Real fix — drop the pins entirely.** Experience already dropped its own
(2026-08-27); About never used one — a `lenis.stop()` + input-blocker hold
does not need a pin. No pin means no pin-spacer, so nothing to displace or
collapse. The hold still works. Verified: fresh nav click / revisit /
organic scroll all land `.my-taste-section` and `.contact-section` at
exactly 168px.

**Generalisable.** A `pin: true` ScrollTrigger with `once: true` does NOT
tear its pin-spacer down after firing, and its `end` span keeps padding
the layout for the page's whole life. If the pinned element is (or is
inside) a nav / hash target, that spacer offsets every later scroll-to.
And `st.kill()` to collapse it is only safe when nothing is mid-scroll
toward the section. For a one-shot timed reveal, prefer no pin at all —
`lenis.stop()` + a `touchmove`/`keydown` blocker is the whole hold.

---

### B72 — a nav click to `#my-taste` never fired its entrance, so the artist cascade stayed invisible — **FOUND AND FIXED, desktop one-screen fit follow-up (2026-08-28)**

The entrance ran entirely off the pinned `ScrollTrigger`'s `onEnter`, which
fires only on a downward crossing of `start`. `start` was pinned to
`navbarHeight` (144) — but a nav click / hash landing stops at
`--scroll-offset` (168), which is *above* that line, so the crossing never
happened. Result: clicking "My Taste" (the way most visitors reach it)
left `.my-taste-wall` cards and `.my-taste-setlist-item` rows frozen at
their `gsap.set({ opacity: 0 })` state. First mis-scoped as "only a fresh
cold load, before any scroll" — the real trigger is *any* nav click to the
section as the entry route; a prior organic scroll-through only masked it
by having fired `onEnter` already.

**Fix.** The pin is gone (see B71). The entrance is now a guarded starter
(`beginEntrance` / `resolveEntrance`) fed by three signals:
- a plain trigger whose `start` sits at `navbarHeight + 32` — just *below*
  the nav-landing point, so `onEnter` fires on an organic scroll AND on a
  nav/deep-link landing that stops at the offset;
- a setup-time check (`section.top < innerHeight * 0.9`) for a nav that
  resolved before the effect mounted;
- `onSectionNavigated(id)` — a new `scroll.js` signal fired from
  `scrollToSection`'s `onComplete`.

Both `#my-taste` and `#connect` **animate** their cascade on a nav click
(the direct request — "clicking My Taste should prompt the artist
animation"; then, for connect specifically, twice: "as soon as you click
on #connect the animation should pop up"). `#connect` playing its
`SplitText` title/description tween used to race a concurrent re-render
(B56) — closed here by splitting inner text spans React never reconciles
(see B56 below). A nav *through* a section still snaps, but both are late
in the nav order so in practice `lastNavTarget` is the section itself.

The organic hold snaps to `document.getElementById(id)` (which carries
`scroll-margin-top`) so the held view rests at exactly `--scroll-offset`
regardless of where the trigger line or scroll momentum put it.

---

### B77 — `fader-touch.mjs` had been measuring nothing for two stages, and timed out instead of saying so — **FOUND AND FIXED, Stage 12.5 (2026-12-02)**

Not a bug in the site. A bug in an *instrument*, which is worse, because
`PLAN.md` named this exact script as the verification for Stage 12.5 step 1.

It timed out on its own assertion that the fader handle is the topmost element
under its own centre. The honest first move was to find out whether the change
under test had caused it, so the extraction was stashed and the script run
against untouched code: **it failed in exactly the same place.** The
instrument was stale, not the change.

Two separate causes, and only one of them was the guess:

```
Pixel 7 (what the script drove)
  deck ancestors   turntable > sheet-deck-stage > sheet-scroll > sheet > sheet-root
  handle rect      y=1043 in a 659px viewport
  elementFromPoint null          <- the point is off-screen entirely
  sheet open       false

desktop 1440x900
  deck ancestors   turntable > hero-deck-stage > home > content > app-container
  elementFromPoint div.loading-screen
```

1. **Stage 12.3 moved the deck inside the bottom sheet on touch UI.** With the
   sheet shut the handle is in the DOM — `waitForSelector` passes, which is
   what made this look like a live control — but parked offscreen. The script
   had been written against a phone layout that no longer existed, and nothing
   failed loudly when that layout changed.

2. **The overlay wait was testing the wrong condition.** It waited for
   `.loading-screen` to be `display:none`, `visibility:hidden`, `opacity:0`
   *or* `pointer-events:none`. The exit tween fades opacity to 0 over 600ms
   and only then does `onComplete` set `finished`, which is what unmounts it.
   For that 600ms the overlay is invisible, still mounted, still
   `pointer-events: auto`, and still exactly what `elementFromPoint` returns.
   `loading-screen.jsx` returns `null` when finished, so **waiting for the
   element to leave the DOM** is the real condition.

Fixed: the script defaults to a desktop viewport (where the plinth fader is
the shipped control, and where a no-behaviour-change extraction is what needs
proving), takes `DEVICE=` for a phone profile, waits for the overlay to
unmount rather than to fade, and **prints a diagnosis instead of timing out**
— naming what covered the handle, whether the point was even on screen, and
whether the deck is inside `.sheet-root` and that sheet shut.

It also stopped lying in one small way the step-1 control test exposed. The
geometry line printed `+/-8%` from a constant hardcoded in the script. When
the control test halved `PITCH_RANGE` to prove the instrument could detect a
change at all, the measured pitch halved correctly — while the label went on
saying 8. It now reads the range off the input's own `max`.

**The general rule, and the reason this is written down rather than quietly
fixed: a script that passed once is not a script that still passes.** Nothing
in the suite covers these scripts, they are run by hand, and a layout change
two stages earlier silently retargeted this one at an element nobody can
touch. Worth re-running the whole `design-review/mobile-v3/` set after any
change to where a component *lives*, not just to what it does.

---

### B78 — the tonearm overflows the sheet's scroller by 2px — **OPEN, pre-existing, low severity**

Found while measuring the pitch strip, and **not caused by it** — verified by
stashing Stage 12.5 step 2 and re-measuring: identical.

```
.sheet-scroll   clientWidth 393   scrollWidth 395
offender        div.turntable-tonearm   right = 395.0
```

The tonearm's bearing is positioned at 91% of the plinth's width and sticks
out past the plinth's corner by design — that is the look. Inside the sheet
the plinth is flush with the scroller's 16px padding, so those 2px land
outside it.

Consequences are small, which is why this is recorded rather than fixed
inside step 2: the element is `aria-hidden` and decorative, and 2px is below
the threshold where a horizontal scrollbar appears on iOS. But it is real
overflow in a scroll container, and `fader-strip.mjs` case 1b now names it
explicitly so the strip is never blamed for it.

Worth fixing when the deck's geometry is next open — either a couple of px of
inline padding on `.sheet-deck-stage`, or pulling the bearing in. Not worth
touching the deck's percentage geometry for on its own.

---

### B79 — `fader-in-sheet.mjs` tests a conflict that is now the intended behaviour — **SUPERSEDED by `fader-strip.mjs`**

The script reports `CONFLICT REPRODUCED — a downward drag on the fader also
drags the sheet`, and it is correct about the facts and wrong about the
verdict.

It was written in Stage 12.4 for the **vertical** fader on the plinth, where a
downward drag meant *lower the pitch* and the sheet stealing that gesture was
D44. Stage 12.5 step 2 made the fader a **horizontal strip**, so down is no
longer a pitch axis at all — Draggable writes `touch-action: pan-y` inline from
`type: "x"`, and a downward drag *should* dismiss the sheet. `fader-strip.mjs`
case 4 asserts exactly that outcome as a PASS:

```
4  vertical drag on the handle moves the SHEET, not the pitch
   dragged DOWN 140px | sheet y 0 -> 140 | pitch 0 -> 0 | touch-action: pan-y
```

So the two scripts now assert opposite things about the same gesture, and the
strip is the one that matches the design.

Verified **not** caused by the 12.5 pick/dock change by stashing
`sections/home.jsx` and re-running: the verdict is identical either way.

Left in place rather than deleted, because it still holds the only measurement
of the **plinth-mounted** fader's behaviour, which Stage 12.5 step 3 (the
platter's `[data-sheet-no-pull]` opt-out) will want as a reference. Its header
now says it is superseded, so the verdict is not read as a live failure.

---

## 5. Design problems — these need a direction decision

### B73 — `#my-taste`'s artist rows scrolled vertically as well as horizontally — **FOUND AND FIXED (2026-09-01, Stage 5)**

Reported live: "the artist scroll for some reason we can move it up and down —
we should only be able to swipe left and right."

`.my-taste-wall` and `.my-taste-track-scroll` each set `overflow-x: auto` and
declared nothing for `overflow-y`. That is not the same as leaving the other axis
alone: per CSS Overflow, a computed value of `visible` on one axis becomes `auto`
as soon as the other axis is not `visible`. Both rows were therefore vertical
scroll containers that nobody authored.

For `.my-taste-track-scroll` the vertical range happened to be 0px, so it was
invisible. For `.my-taste-wall` it was not — the wall cards carry
`rotate()`/`translate()` jitter, transformed overflow counts toward scrollable
overflow, and the row measured a real **6px** vertical range at 599px wide. 6px
is small but it is enough: a touch drag that starts vertically is captured by the
nearest scrollable ancestor, so the row absorbed the gesture instead of letting
the page scroll, which is exactly what was reported.

**Fix:** `overflow-y: hidden` plus `overscroll-behavior-x: contain` on both rows,
and `padding: var(--space-2)` vertically on the wall so the jitter has real box
space and `hidden` clips nothing.

**Measured before → after** (Playwright, computed off the rendered DOM):

| | before | after |
|---|---|---|
| `.my-taste-wall` vertical range | **6px** | **0px** |
| `.my-taste-wall` `scrollHeight`/`clientHeight` | 227 / 221 | **237 / 237** (nothing clipped) |
| `.my-taste-wall` horizontal range | 417px | **417px** (unchanged) |
| computed `overflow-y` | `auto` | `hidden` |
| computed `overscroll-behavior-x` | `auto` | `contain` |

The identical pairing was already present, and already commented with the same
reasoning, on `.experience-filmstrip-viewport` — this was a known trap in the
codebase that the two newer rows did not inherit. Worth grepping for
`overflow-x` with no matching `overflow-y` before adding any future scroller.

---

### D1 — The hero is roughly half empty

Desktop: the name sits mid-left, then a large vertical gap, then the crate input near
the bottom. Nothing occupies the lower third. Mobile: ~600px of dead space above the
name and ~500px below the input.

The composition floats rather than being anchored.

### D2 — The primary interaction doesn't look interactive

"put a record on…" is low-contrast grey text over a thin underline. It is *the*
entry point to the entire hero concept, and it reads as a caption. Most visitors will
never realise the turntable is usable.

### D3 — The turntable is very low contrast

Dark grey on near-black. Beautiful on a calibrated monitor; nearly invisible on a
phone at reduced brightness, which is where most traffic arrives from. The strobe
ring dots are currently the only element with real separation from the background.

> **Still open for DARK theme.** The light-theme counterpart (D3b below) was fixed in
> Stage 1 Task 4; dark theme was explicitly left alone. Measured dark-theme record-vs-mat
> contrast is **1.15–2.07:1** across the five pressings — i.e. the record barely separates
> from the surface it sits on. The `--deck-ground` token added in Task 4 is the lever:
> setting it *lighter* than `--bg-color` in `:root` would move the whole dark deck's
> material stack together, exactly as light theme now does, without touching any
> individual surface.

### D3b — light-theme deck dissolved into the page — **FIXED (Stage 1, Task 4)**

The inverse of D3. The plinth was `color-mix(--text-color 14%, --bg-color)` ≈ `#d4d6db`
against a `#f6f7fb` page — **11.7 L\*, 1.36:1**, below the ~15 L\* needed to read as an
edge — so the deck lost its silhouette and stopped reading as an object on a surface.

Fixed by giving the deck its own ground (`--deck-ground`) that every deck surface mixes
against, so the whole stack moves together: **28.5 L\*, 2.23:1**. Plus a contact shadow
the old single wide blur never had. See `STATUS.md` for the full boundary table and the
`t4-deck-light-BEFORE/AFTER.png` pair.

Two things worth carrying forward:

- **Fixed-alpha black shadows do less absolute work on a darker base.** Deepening the
  ground flattened `rim → mat` from 8.8 to 5.6 L\* with no change to the mat at all.
  Anything that re-tones a surface must re-measure the boundaries *around* it.
- **`color-mix(… var(--text-color) N% …)` flips direction between themes.** The button's
  disabled fill at `text 9%` was darker than the plinth in dark theme and *lighter* in
  light theme, so the inert control read as a raised pale disc rather than a recessed
  well. Mixing toward `black` instead is a darkening in both.

### D4 — The inverted bands read as accidental — **FIXED (Q4 applied), Stage 3 Task 2**

> Originally: "Two full-viewport light bands (the slideshow, and work experience)
> interrupt the dark site." **Stale even at the time Stage 3 read it** — Q3 deleted the
> slideshow back in Stage 0 (`4ebaaaf`); `.work-experience` had already been the *only*
> inverted section on the site since 2026-08-08. Corrected here rather than left to
> mislead the next read.

Decided 2026-08-12: **un-invert `.work-experience`.** A lone, unpartnered inversion reads
as a rendering accident, not a choice — which is what this finding was pointing at — and
no content-driven reason was found to single it out over any other section. Reasoning in
full, and why "reinstate a partner band instead" was rejected, in `STATUS.md` and
`ROADMAP.md` §1 Q4. **Applied, Stage 3 Task 2 (2026-08-13)** — `.work-experience` no
longer sets `background-color: var(--bg-inverted)`; `.work-title` and `.date` are off the
inverted trio. Measured: `.work-title` now 17.03:1 dark / 17.44:1 light against the page,
the same `--text-color`-on-`--bg-color` pairing every other section's heading uses.

### D5 — The work-experience row mixes two visual languages — **FIXED, Stage 3 Task 2**

Capgemini and GlobalLogic are **logos on tall white cards**. CodeWiz and Trump
National are **photographs**. Different aspect ratios, uneven card heights, ragged
bottom edge. The content itself is strong — real accomplishments with metrics — but
the presentation undercuts it.

Resolved structurally rather than by picking one visual language, 2026-08-13: every
entry is now the same cover-panel treatment (photo or generative motif, both full-bleed
with a dark scrim), so logo-on-white-card vs. photograph stops being a visible
distinction — there is no card, and no white background, for either kind of entry.

### D6 — No scroll affordance

Nothing invites the visitor past the hero. Given the hero is a full viewport with a
large empty lower third, some readers will not realise there is more.

### D7 — Missing content

- **No resume/CV link anywhere.** For a portfolio whose job is converting recruiter
  attention, this is a larger gap than any unfinished animation.
- No project thumbnails in the list — entries are text-only until expanded.

### D23 — the hero is 180px taller than the window, so a background anchored to its bottom edge puts its horizon below the fold — **FOUND AND FIXED, Stage 7 rebuild**

`.home` measures **1080px against a 900px window** on desktop, and **1004 against
844** on a 390px phone. That overshoot is not content: everything below the record
crate is the section's own `padding-bottom`, ~340px of empty space on desktop.

A full-bleed background canvas fills the *section*, so "put the horizon on the
canvas's bottom edge" — the obvious default, and what the first build did — places
it 180px below the fold. The skyline then reads as bars running off the bottom of
the screen rather than standing on anything, and the most opaque third of every
column is in a region no one sees on load.

**Fix.** The horizon is placed at `min(1, window.innerHeight / heroHeight)` of the
canvas height, measured per layout rather than assumed, since the overshoot
differs between breakpoints.

Derived from the **window height**, deliberately, not from the canvas's current
`getBoundingClientRect().top`. The latter is the more obvious formula and it makes
the horizon depend on where the visitor happened to be scrolled when the last
resize fired — a resize after scrolling would move the horizon. The hero is the
first section, so its document position is the top of the page and the window
height is the whole answer.

**Generalisable:** a section's box and the visible viewport are different
rectangles, and any decorative element positioned against the *bottom* of a
full-bleed section is really being positioned against whichever of the two is
shorter. Measure the section against `innerHeight` before anchoring anything to
its lower edge — several sections in this project carry padding that makes them
taller than the window.

> **Premise now stale (2026-09-07).** `.home` was later fixed to `box-sizing:
> border-box` on `height: 100vh`, so the padding is drawn *inside* the viewport
> and `.home` measures exactly `innerHeight` (verified 982==982 at 1512×982,
> and at every other size). `.hero-skyline-canvas` is full-bleed again (its
> Stage 7 24px bottom inset removed 2026-09-07 — see STATUS §2). The `baseline`
> clamp described in the Fix still runs and is still the right guard, it just
> resolves to ~1 now; the horizon sits on the true fold. The `#about`-band peek
> that the inset used to hide is handled by an IntersectionObserver gate in
> `skyline-background.jsx` instead.

### D24 — a spectrum display normalised to its peak has almost no dynamic range; the SPAN has to be normalised — **FOUND AND FIXED, Stage 7 rebuild**

The skyline's first build auto-gained the way the obvious approach suggests:
divide every column by a running peak, so the loudest column reaches full height
whatever the track's mastering level. Measured, column heights spanned **0.54 to
0.92**. That draws as a solid block with a texture on it, not as a skyline.

The cause is in `getByteFrequencyData` itself. It maps decibels **linearly** onto
0–255 across the analyser's `minDecibels`..`maxDecibels` window (−100..−30 by
default), and real music does not go near the bottom of that window. Measured
per-octave peaks across three previews:

| track | 20–60 Hz | 12–20 kHz |
|---|---|---|
| Daft Punk — Get Lucky | 234 | 104 |
| Norah Jones — Don't Know Why | 189 | 43 |
| Metallica — Enter Sandman | 135 | 28 |

Dividing any of those by its own maximum leaves everything bunched in the top
half. A peak-follower normalises where the *top* sits; it does nothing about where
the bottom sits, and the bottom is what a display's dynamic range is made of.

**Fix.** Track a **low** reference as well as a high one and map `[quiet, loud]`
onto `[0, 1]`. Both references are global rather than per-column, so the mapping
is one affine transform applied identically everywhere and the spectrum's *shape*
survives exactly. Per-column auto-gain — which Stage 7d's ribbons used correctly
for their own purpose — is wrong for a display: it normalises every column to its
own history, so all of them eventually reach full height and the shape, the entire
point of a spectrum, is destroyed.

Both references move fast toward the signal and slowly away from it, for the
reason **B55** records: a reference that chases its own signal as fast as it rises
is not a reference.

After it, plus a measured tilt and response gamma, per-frame spread runs
**0.74–0.86** and mean height differs by **0.27 between a dense loud master and a
sparse quiet one** — which is what "the visual should match the energy of the
song" means when it is measured rather than asserted.

**Generalisable:** whenever a normalisation makes everything look the same, check
whether it is anchoring one end of the range or both. Peak normalisation is the
default reach and it only ever fixes the top.

### D25 — "more glow" implemented as more alpha reads as OPAQUE, not brighter; a neon look is low coverage at high contrast — **FOUND AND FIXED, Stage 7.1**

Asked for more glow and more attention-grabbing, the first pass did the obvious
things: a second additive halo pass at a wide radius, and a higher alpha ramp on
the columns. Live feedback, immediately and correctly: *"the bars and colors look
a bit opaque."*

The trap is that `globalAlpha` caps at 1. With a single glow pass already at 0.9
there was no headroom left, so the only remaining way to add glow was to add
alpha — **and alpha is coverage, not brightness.** The result was the lower half
of the hero filled in as one solid pane of colour with the gaps between columns
closed.

Two mechanisms were doing it, and both are easy to underestimate:

- **The glow buffer's own upscale is part of the blur.** The halo is drawn into a
  downscaled canvas and drawn back up, so the bilinear smoothing contributes
  roughly one source texel of spread before `filter` adds anything. At 1/6 scale
  that is ~6 CSS px per side — on a 27px column with a 7px gap, enough to close
  the gap on its own. The `blur(9px)` wide pass on top of it was a ~54px halo.
- **`lighter` adds alpha as well as light**, so every halo pass raises the
  canvas's opacity wherever it reaches, not just its brightness.

**Fix, all of it pulling the opposite way from "more":**

| | before | after |
|---|---|---|
| glow buffer scale | 1/6 | 1/4 |
| tight halo blur | 3.5px | 2px |
| wide halo blur / share | 9px @ 0.62 | 6px @ 0.34 |
| body alpha ramp (peak → base) | 0.34 → 0.72 | 0.22 → 0.50 |
| gap between columns | 0.16 of slot | 0.22 |

Plus one addition that does the actual work: a **tip cap**, a 3px bar of the peak
colour at alpha 0.92 at each column's own top.

The cap also fixes a real limitation in the shared-gradient design, worth
recording separately. Every column samples ONE gradient spanning the full height
range — that is what makes height map to colour — but it also means a column's
tip lands wherever its height puts it, and **only a full-height column ever
reaches the bright end of the ramp.** Short columns were all base colour, all the
time. A cap at each column's actual top gives every one of them the same crisp
lit edge regardless of height. It is the one part of a spectrum analyser's look
that cannot come out of a shared vertical ramp.

**Generalisable:** a neon tube is not a bright rectangle. It is a thin hot line
with a close halo, and what makes it read as *light* rather than as paint is the
dark gap beside it. When something is asked to glow more, check whether the lever
being reached for raises brightness or raises coverage — they look the same in a
constants diff and opposite on screen.

*(A related premise in the task brief was inverted and is worth correcting here
because it would send the next reader the wrong way: `lighter` does NOT push
saturated colours toward white faster than muted ones. Additive blending clips
the highest channels first, so a saturated hue — which by definition has one or
two low channels — stays chromatic far longer than a pastel, whose three
near-equal channels converge on 255 together. Measured after deliberately moving
to a MORE saturated palette: zero full-white pixels, zero near-white, zero
desaturated, across ~2.1M lit pixels in both themes.)*

### D26 — a text-protection mask is tuned against a GEOMETRY, and silently fails when that geometry changes — **FOUND AND FIXED, Stage 7.1**

The Stage 7 rebuild ended with the hero's type comfortably legible over the
skyline: dark headline 12.62:1, tagline 5.29:1, from a seven-rect feathered mask
at strengths 0.34 / 0.50 / 0.55.

Stage 7.1 raised the column ceiling from 0.62 of the horizon to 0.809 and changed
nothing about the mask. Re-measured:

| dark theme | rebuild | same mask, new ceiling |
|---|---|---|
| headline | 12.62:1 | **2.68:1** |
| tagline | 5.29:1 | **2.62:1** |
| crate input | 10.71:1 | 12.21:1 |

Nothing about the mask was wrong. Its falloff was still smooth, its coverage
still correct, its shape still invisible. It was simply being asked to remove
about twice as much as before: at the old ceiling the headline sat near the
**transparent top** of the gradient, and at the new one the same band of the hero
carries full-height column bodies, their tip caps at alpha 0.92, and both glow
passes. The crate, low in the frame, barely moved — which is why a spot check of
one element would have missed this entirely.

**Fix, in two parts, and the second is the interesting one.**

Strengths went to 0.80 / 0.78 / 0.60, which restored the numbers — and made the
zones **visible**, as a soft oval of dimmed columns behind the headline with
brighter columns either side. That is exactly the smudge the rebuild's
three-attempt falloff work existed to eliminate, reintroduced by strength rather
than by shape.

So the shape changed instead: **every zone is now a full-width band.** A box has
left and right edges, and at 0.8 they are plainly visible against a field of
vertical bars. Extending each zone across the whole canvas leaves only the
*vertical* falloff, which has no shape to find — it reads as atmospheric haze at
that height rather than as a hole around the type. The feather widened 64 → 96px
to match. Final: dark 12.50 / 6.74 / 12.68, light 14.92 / 7.05 / 10.06.

> **Both halves of this fix were themselves wrong, and are corrected in D28 and
> D29.** The seven-rect stack is a staircase, not a ramp, and it is what actually
> produced the horizontal contouring later reported as "pixeled" (**D28**). And
> full-width bands *compose* where box zones did not, so raising the strengths
> here quietly created a 0.956 hole across the middle of the hero (**D29**). The
> reasoning below is still right about *why* strength and shape had to move; the
> two mechanisms it reached for both had a defect the measurement of the day did
> not catch, because contrast was the only thing being measured.

**Generalisable:** any measured protection — a mask, a contrast floor, a safe
area — is a fact about a *pair*: the protection and the thing it protects
against. Changing either invalidates it, and the failure is silent because the
mechanism still looks correct in the code. Every geometry change to this canvas
should re-run the contrast pass, on all elements, not one.

---

### D27 — on a LIGHT background, chroma is bought with coverage; a translucent ramp is a DESATURATED colour, not a dim one — **FOUND AND FIXED, Stage 7.2**

Reported as *"the lighter mode looks kinda white on that background"*, and correct.

The light theme was not badly tuned. It was tuned as though it were the dark
theme at a different exposure, via a single alpha ramp and a per-theme
multiplier. That is not what a light background is.

Compositing at alpha `a` moves a pixel a fraction `a` of the way **from the page
to the colour**. On a near-black page that gives a *dim* version of the hue —
still the hue. On a near-white page it gives a *desaturated* one. Measured chroma
of the composited pixel, bucketed by alpha:

| alpha band | dark | light |
|---|---|---|
| 0.15–0.25 | 0.500 | **0.106** |
| 0.35–0.45 | 0.608 | **0.182** |
| 0.55–0.65 | 0.735 | 0.311 |
| 0.70+ | 0.785 | 0.586 |

Light needed **alpha 0.70 to reach the chroma dark has at 0.20**, and the ramp
only got there in the bottom fifth of the hero. The top of the ramp was alpha
**0** — the dark theme's ethereal fade, scaled by 1.5, and zero times anything is
zero. On paper a bar that fades out does not go ethereal, it goes *absent*: there
is no such thing as a transparent mark.

**Two ramps, not one and a multiplier.** Light starts at 0.42 and climbs to 0.92;
dark is unchanged.

**The trap on the way, worth more than the fix.** The halo had to come down at
the same time — on a near-white page it is not glow, it is a soft coloured shadow,
and at 0.72 it filled the gaps with the same wash as the columns, so the lower
hero was one continuous pink field with white stripes cut into it. The *gap* had
become the figure. But the halo is drawn UNDER the columns and its alpha compounds
with theirs, so cutting it took out about as much as a first pass at the ramp put
in: measured after that pass, the alpha histogram **had not moved at all** and the
theme looked exactly as washed as before. Two changes that each look right in a
constants diff, cancelling.

**Generalisable:** on a dark ground, alpha trades brightness. On a light ground it
trades saturation, and saturation is the thing a colour is *for*. And whenever a
pixel's coverage comes from more than one pass, the passes have to be sized
together against a target for the composite — not one at a time against intent.

---

### D28 — a falloff built by ACCUMULATING N layers is a staircase, and it is indistinguishable from 8-bit banding — **FOUND AND FIXED, Stage 7.2**

Reported as the bars looking *"pixeled instead of a high quality soundbar"*.

Everything pointed at colour depth. A column's alpha ramp crosses the whole hero
and changes very little doing it — measured, the composited blue channel moved
**2 levels across a 259px window** — so quantised to 8 bits it holds one integer
for 20–40 device pixels at a stretch, and because every column samples the same
gradient those runs line up across all 44 at once. A one-unit step drawn as a
straight line the full width of the hero is the most visible artefact 8-bit
colour has.

That is all true, and it was **not** the reported artefact.

The reported one was the safe-zone mask, from D26's own fix. Each zone's falloff
was built by accumulating **seven** concentric rounded rects at the per-layer
alpha that composes to `strength` — arithmetic that is exactly right (`1-(1-a)^n`)
and that produces a **staircase, not a ramp**. Seven layers over a 96px feather
put a boundary every 13.7px with a flat plateau between, and at strength 0.80
each boundary removes a fifth of what is left: **8%-alpha steps, 27 device pixels
apart, straight across every column at once.**

Counting bands in an 8× blow-up: ~4.4 over 60 CSS px. 60 / 13.7 = 4.4. The
mechanism was in the code the whole time, spelled as a smooth-sounding word.

D26 had already removed the reason for the stack — once every zone became a
full-width band there were no corners to follow, so the falloff is purely
vertical, which is what a **linear gradient** is for. Sampled along a smoothstep
rather than left linear (a straight ramp meeting a flat top is a first-derivative
corner, and a corner in a luminance ramp is a Mach band — the same visible line,
moved rather than removed). Three fills a frame instead of twenty-one.

**The dither**, for the genuine 8-bit banding underneath: a second fill of each
column's path with a fixed noise tile — **one third white, one third black, one
third transparent**, at one 255th alpha. The mix is the trick, not a hedge. A
single ink loses its amplitude wherever the pixel is already near it: with black
ink on light theme the deep end of a column sits at ~50/255, the difference term
collapsed from ~200 to ~50, and the worst flat run went **up**, 21px → 58px.
Carrying both, the peak-to-peak perturbation is `a·(255−c) + a·c = a·255` —
independent of the pixel, one quantisation step everywhere, on either theme,
nothing to rebuild on a theme flip. `source-atop` was the obvious alternative and
is wrong here: it preserves destination alpha but blends colour, so it fades to
nothing in exactly the transparent regions where banding is worst.

Worst flat run down one pixel column, three windows per theme:

| | dark | light |
|---|---|---|
| before | 13 / 28 / 40 px | 11 / 24 / 21 px |
| after | 10 / 12 / 15 px | 5 / 14 / 8 px |

**Generalisable, twice.** A visual defect that matches a familiar cause exactly is
still worth localising — "8-bit banding" and "a mask with seven treads in it"
produce the same picture and have nothing in common. And any falloff assembled
from a *countable* number of layers is a staircase whose tread width is
`extent / n`; if that is bigger than a pixel or two, it is visible, however
correct the per-layer arithmetic.

---

### D29 — full-width safe zones COMPOSE, and two adjacent ones make a hole neither number describes — **FOUND AND FIXED, Stage 7.2**

Zones knock alpha back independently, so overlapping ones compose as
`1-(1-a)(1-b)`. That is harmless while zones are boxes around separate elements.
D26 made every zone a **full-width band** — the right call for its own problem —
and in doing so made any two zones whose *vertical* extents meet overlap along
their entire length.

The headline's band ended 25px above where the tagline's began. With a 96px
feather on each they overlapped almost completely, composing 0.80 and 0.78 into
an effective **0.956**: a near-total hole in the skyline about 400px tall, which
rendered as a white fog band across the middle of the hero once the light theme's
columns were strong enough to show it. Neither authored number was ever meant to
be that, and neither one said so — the compound existed only at runtime.

Fixed by merging: the headline and the tagline are one block of copy sitting 25px
apart, so **one zone over both** is both what they are and the only shape that
cannot compound with itself.

The strengths then went **per theme**, which is not a fudge. A mask holds a
contrast *ratio*, and how much alpha it must remove to hold one depends on how
close the columns land to the text in luminance — which flips with the theme, and
not in step. `.hero-tagline` is `--secondary-text`: luminance **0.367 on dark**
(a mid tone, with the columns as the brightest thing in frame, closing fast) and
**0.077 on light** (columns as deep ink, closing from the other side, slowly).
Measured at a single 0.70 across both: **dark 3.63:1 against light 5.15:1, from
the same mask.** Final: copy 0.85 dark / 0.70 light, crate 0.55 both.

**Generalisable:** a per-element strength is a claim about one element in
isolation. The moment the elements' regions overlap, the number that acts is a
product nobody wrote down. Either keep regions disjoint, or give one region to
each *group* of things that share space.

*(A measurement note that cost a sweep: the palette's ring position is seeded
from the clock, and an uncontrolled contrast run therefore measures a different
hue every time — enough to move the tagline by a whole ratio point and make a
strength sweep read BACKWARDS, which it did. Every contrast number above is the
worst case over all seven entries, stepped explicitly.)*

---

### D30 — a borderless, undrawn-at-rest field reads as a blank void, not "understated" — **FOUND AND FIXED, Stage 3 Task 1 revision**

`#connect`'s new J-card (`.jcard`) deliberately dropped boxed inputs for the
name field (a hand-drawn-style underline instead) and gave the message
field no visible border of its own (a plain tape-label panel). Both
decisions were individually correct — the brief explicitly asked for
"understated," not boxed — but combined with the underline's own rest
state (undrawn, `drawSVG: "0%"`, only appearing on focus per the DrawSVG
plugin's own design) and no placeholder text on either field, the first
screenshot of the card showed two labels ("NAME", "MESSAGE") sitting over
**nothing** — no line, no box, no hint text, no cursor. A visitor would
have had to already know a field was there to find it.

"Understated" and "invisible until interacted with" are different
properties, and only the first one was intended. A rest-state affordance
still has to exist; it just doesn't have to be a full box.

**Fix, two parts:** `placeholder` text on both fields (the field's presence
is legible before any interaction), and a static CSS `border-bottom:
dashed` under the name input specifically (literally "a dashed... underline,"
the brief's own suggested alternative to a box) as the permanent rest-state
line — DrawSVGPlugin's solid draw-in now arrives ON TOP of that dashed line
on focus, an added flourish rather than the field's *only* visual cue.

**Generalisable:** a focus-triggered reveal (a draw-in, a fade, an expand)
is additive polish, not a substitute for a rest-state affordance — verify
the REST state on its own screenshot, not just the focused/interacted one,
before calling a field "understated" rather than "missing."

### D31 — a `pin: true` + `scrub` section cannot "let vertical scroll pass"; only removing the pin does — **RESOLVED, Stage 3 Task 9 (2026-08-27)**

Experience shipped (Stage 3 Task 9) as a pinned, horizontally-scrubbed
filmstrip: the section holds `position: fixed` while vertical scroll input
is remapped to sideways card travel. Live feedback hit the same complaint
three separate times over two days — *"it constrains the user from
scrolling down to the other sections"*, *"when I scroll down it still
displays to the right"*, and finally *"I want to be able to skip the section
if I scroll down."*

Two rounds of fixes tried to make the pin less trap-like without removing
it: routing horizontal wheel/touch gestures into the scrub so the "natural"
sideways gesture also worked (2026-08-26), then decoupling the pin's
real-scroll cost from the filmstrip's visual width so it consumed ~29% of
the page's scroll length instead of 43.7% (same day). Both helped; neither
could satisfy the ask, because **the pin doing the remapping is the thing
being complained about.** While a scrubbed pin is engaged, every unit of
vertical scroll is spent advancing the scrub — there is no "pass through"
state to add.

**Resolved by removing the pin entirely** (STATUS.md, 2026-08-27):
`.experience-viewport` is a native `overflow-x: auto` scroller, the section
is ordinary in-flow content, a vertical gesture scrolls the page past it and
only a horizontal gesture moves the filmstrip.
`data-lenis-prevent-horizontal` lets the native horizontal scroll through
Lenis. The center-focus emphasis, the year scramble and the draw-in rail all
survived — they just read `viewportEl.scrollLeft` now instead of
ScrollTrigger progress.

**Generalisable:** "pinned + scrubbed" and "the visitor can scroll past at
will" are mutually exclusive by construction. If a section needs both a
horizontal reveal *and* an unobstructed vertical path through it, build the
horizontal part as a native scroll container from the start — not as a
ScrollTrigger pin you later try to make escapable. `#my-taste`'s and
`#connect`'s entry-pins are a different pattern (hold briefly, play a
timeline once, release from `onComplete`) and are not affected by this.

**Related, still open — the rail dot at rest.** With the rail drawn from
0% at `scrollLeft: 0`, the accent progress dot sits alone at the far-left
edge of the viewport, disconnected from card 0's date badge. This is
unchanged from the pinned version (identical geometry at progress 0), not a
regression from this change — but it's a small visual loose end worth a
polish pass (e.g. a faint always-drawn rail with a brighter progress
portion, or parking the dot under the active badge at rest).


## 6. Accessibility

- Theme toggle has no `aria-label`; it exposes two `role="img"` spans labelled "Sun
  Icon" and "Moon Icon", so a screen reader announces both and says nothing about
  what the control does. *(Still open — Stage 8. Note the toggle now renders twice,
  once in the desktop bar and once in the mobile panel, so a fix applies to both.)*
- ~~The hamburger is a `<div>` with `onClick` — not focusable, not keyboard-operable.~~
  **FIXED 2026-08-10** — real `<button>` with `aria-expanded` / `aria-controls` /
  `aria-label`, full keyboard operation and focus containment. See **B4a**.
- Two `<h1>` elements on the page (the "D." logo and the hero name). *(Still open.)*
- No skip-to-content link. *(Still open — and now more valuable: keyboard users reach
  the hamburger on the first Tab, but there is still no way past the nav to content.)*
- ~~Contrast failures B1 and B2 above.~~ **FIXED 2026-08-08.**

---

## 7. What is genuinely working — preserve this

- **The turntable itself.** Plinth proportions, strobe ring, tonearm geometry, the
  pitch fader. It is the best thing on the site by a wide margin and it scales down
  to mobile gracefully.
- **The record-crate panel** — roasted-maple material, ARIA combobox semantics,
  keyboard navigation, portaled to `<body>` to escape the hero's `overflow: hidden`.
- **The project list typography** — clean, confident, well-spaced.
- **Work experience *content*** — specific and quantified. Only the presentation is weak.
- **The palette.** Ink navy and cool white with a single blue accent is coherent and
  distinctive. Nothing here suggests changing it.

---

## 8. Open questions — **ANSWERED**

All four were resolved on 2026-08-08. Full reasoning in [`ROADMAP.md`](./ROADMAP.md) §1.

| | Question | Answer |
|---|---|---|
| **Q1** | Which design direction? | **Neither option offered.** The body doesn't need *material* — it needs a **shared design system** (one type scale, spacing rhythm, alignment logic, section-header pattern). The hero stays a bespoke object. `#connect` already works with no material at all; `#my-taste` fails because it was never designed, not for lack of texture. **Exception:** `#my-taste` alone gets the material language, since records and crates are content-appropriate there |
| **Q2** | Decorative or functional turntable? | **Functional** — and not genuinely open. "put a record on…" is a promise; not keeping it violates goal #1. Discharged by Phases 6 + 7 only |
| **Q3** | Does the slideshow survive? | **No — delete it.** Removes a duplicate, a missing project, 80vh of one rotating image, and a second source of truth |
| **Q4** | Inverted bands? | **Deferred** into the design-system pass, where section rhythm gets decided |

### What this changed about the diagnosis

§3 above says the hero and body are "two different websites." That still holds. But
§3 implied the fix was to spread the hero's *material* downward — and that's wrong.
The body's problem is the absence of a system, not the absence of texture. §3 should
be read with that correction.

---

## 9. Sequencing — **SUPERSEDED**

The staging that was here has been replaced by [`ROADMAP.md`](./ROADMAP.md) §3.

The substantive change: the turntable moved from last to **Stage 1**, on two
arguments — it leaves the site's central premise unfulfilled longest if deferred, and
a working hero is itself *design information* that the sections beneath it need
before they can be designed properly.

Stage 0 (bugs B1–B7, plus a newly found **B8** in `#my-taste` mobile, plus a resume
link) is unchanged and still blocks nothing.
