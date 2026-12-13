// Stage 12.5 step 3 — D44's opt-out, measured on the PLATTER.
//
//   cd client && npm run dev      (or npm run dev:lan)
//   node design-review/mobile-v3/platter-in-sheet.mjs
//
// D44: bottom-sheet.jsx arms its pull-to-dismiss on ANY pointerdown while
// .sheet-scroll is at its top, and the deck is a child of that scroller sitting
// at its top. So a downward scratch on the record was also a downward drag from
// scroll-top, and one finger moved the platter AND the sheet. A long enough
// pull dismissed the sheet in the middle of a scratch.
//
// The fix is a hit-test at arm time: `[data-sheet-no-pull]` on the platter,
// read by onPointerDown. This measures it WITH ITS CONTROLS, because the
// headline assertion is worthless alone:
//
//   "the sheet did not move"  is trivially true of a DEAD PLATTER (case 2),
//                             and of a sheet whose pull is broken outright
//                             (case 3).
//
// so the script also proves the scratch still works, that pull-to-dismiss
// still works everywhere else, and that the pitch strip — which deliberately
// does NOT opt out — still dismisses on a vertical swipe (case 4).
//
// The deck is PAUSED before every scratch. A playing platter rotates on its
// own, so "the platter moved" would pass without the scratch doing anything;
// paused, the only thing that can turn it is the finger.
//
// REVERSE-TESTED, so this is not a blind instrument. With
// bottom-sheet.jsx + turntable.jsx stashed:
//
//   without the fix   case 1 FAILS   sheet y 0 -> 140   (D44, reproduced)
//   with the fix      case 1 PASSES  sheet y 0 -> 0
//
// Cases 2, 3 and 4 pass identically either way, which is what shows the fix is
// surgical rather than merely effective: the scratch, the header's pull and
// the strip's yield are all untouched.
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 15 Pro'] });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

const results = [];
const record = (name, pass, detail) => {
    results.push(pass);
    console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${name}`);
    console.log(`        ${detail}`);
};

const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [],
});

// translateY of the sheet itself. gsap is not a page global, so the rendered
// matrix is the only honest source.
const sheetY = () => page.evaluate(() => {
    const el = document.querySelector('.sheet');
    if (!el) return null;
    return Math.round(new DOMMatrixReadOnly(getComputedStyle(el).transform).f);
});
const sheetOpen = () => page.evaluate(
    () => !!document.querySelector('.sheet-root')?.hasAttribute('data-open'));
// The platter's own rotation, in degrees.
const platterAngle = () => page.evaluate(() => {
    const el = document.querySelector('.turntable-platter-spin');
    if (!el) return null;
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return +(Math.atan2(m.b, m.a) * 180 / Math.PI).toFixed(2);
});
const deckState = () => page.evaluate(
    () => document.querySelector('.turntable')?.getAttribute('data-deck-state'));

const box = (sel) => page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r ? {
        x: r.x, y: r.y, w: r.width, h: r.height,
        cx: r.x + r.width / 2, cy: r.y + r.height / 2,
    } : null;
}, sel);

// A real finger: touchStart, several touchMoves, touchEnd.
const drag = async (from, dx, dy, steps = 12) => {
    await touch('touchStart', from);
    for (let i = 1; i <= steps; i += 1) {
        await touch('touchMove', { x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps });
        await page.waitForTimeout(16);
    }
};
const release = async () => { await touch('touchEnd'); await page.waitForTimeout(700); };

// ---- set up: a record on the deck, the sheet open, the deck PAUSED --------
await page.goto(BASE, { waitUntil: 'load', timeout: 30_000 });
await page.waitForFunction(
    () => !document.querySelector('.loading-screen'), null, { timeout: 30_000 });

await page.locator('.record-crate-input').click();
await page.locator('.record-crate-input').type('midnight city', { delay: 40 });
await page.waitForSelector('.record-crate-card', { timeout: 20_000 });
await page.locator('.record-crate-card').first().click();
// Since 12.5 the pick raises the DOCK, not the sheet (pick-opens-dock.mjs).
await page.waitForSelector('.player-dock[data-shown]', { timeout: 10_000 });
await page.waitForTimeout(3200);                     // let the drop finish
await page.locator('.player-dock-open').click();
await page.waitForSelector('.sheet-root[data-open]', { timeout: 10_000 });
await page.waitForTimeout(900);

// PAUSED, so the platter is static and the only thing that can turn it is the
// finger. handleScratchDown accepts PLAYING and PAUSED (not STOPPED_LOADED:
// the arm is parked there and a stylus off the groove cannot be scratched).
//
// THE DECK'S OWN BUTTON, not the dock's. The dock is hidden while the sheet
// is up (`shown = track && !sheetOpen`), so a click on its transport does
// nothing. The first version of this script used it anyway and swallowed the
// error with `.catch(() => {})`; the mocked preview then played out to
// STOPPED_LOADED and case 2 failed on a deck that had simply finished.
// Swallowing that error is what hid the cause, so nothing is swallowed now.
const waitForState = async (want, timeout = 15_000) => {
    const until = Date.now() + timeout;
    let seen = await deckState();
    while (seen !== want && Date.now() < until) {
        await page.waitForTimeout(120);
        seen = await deckState();
    }
    return seen;
};
const transport = page.locator('.turntable-start-button');
// A finished or empty deck has to be replayed before it can be paused: the
// arm is at rest, and handleTransport maps STOPPED_LOADED to a replay.
if (['STOPPED_LOADED', 'EMPTY'].includes(await deckState())) {
    await transport.click();
    const got = await waitForState('PLAYING');
    if (got !== 'PLAYING') throw new Error(`could not reach PLAYING, deck=${got}`);
}
if ((await deckState()) === 'PLAYING') {
    await transport.click();                 // refused while LOADING, hence the wait above
    const got = await waitForState('PAUSED', 5_000);
    if (got !== 'PAUSED') throw new Error(`could not reach PAUSED, deck=${got}`);
}
const stateForScratch = await deckState();
if (!['PLAYING', 'PAUSED'].includes(stateForScratch)) {
    throw new Error(`deck is ${stateForScratch}; handleScratchDown refuses it, `
        + 'so cases 1 and 2 would measure nothing');
}

// ---- 1 + 2. a downward scratch turns the PLATTER and leaves the sheet ------
// Touched at 3 o'clock, not the centre: handleScratchDown ignores anything
// inside SCRATCH_MIN_RADIUS_RATIO (0.16) of the middle, and a pull straight
// through the centre produces almost no angular change anyway.
const platter = await box('.turntable-platter');
const grip = { x: platter.cx + platter.w * 0.34, y: platter.cy };

const yBefore = await sheetY();
const aBefore = await platterAngle();
await drag(grip, 0, 140);                 // 140px DOWN, well past DISMISS_RATIO*h
const yDuring = await sheetY();
const aDuring = await platterAngle();
await release();
const openAfter = await sheetOpen();

record('1  a downward scratch does NOT drag the sheet',
    yDuring === 0 && openAfter === true,
    `sheet y ${yBefore} -> ${yDuring} during a 140px downward drag `
    + `(want 0); sheet still open after release=${openAfter}`);

record('2  control: the platter actually SCRATCHED (not a dead target)',
    aBefore !== null && aDuring !== null && Math.abs(aDuring - aBefore) > 1,
    `deck=${stateForScratch} (paused, so only the finger can turn it); `
    + `platter angle ${aBefore}deg -> ${aDuring}deg `
    + `(delta ${(aDuring - aBefore).toFixed(2)}deg, want a real turn)`);

// ---- 3. control: pull-to-dismiss still works everywhere else ---------------
// The opt-out must be surgical. If it killed the pull outright, case 1 passes
// for the wrong reason.
await page.waitForTimeout(400);
const head = await box('.sheet-head');
await drag({ x: head.cx, y: head.cy }, 0, 300);
const yHead = await sheetY();
await release();
const openAfterHead = await sheetOpen();

record('3  control: a drag on the sheet HEADER still dismisses',
    yHead > 0 && openAfterHead === false,
    `sheet y 0 -> ${yHead} during the drag (want it to follow the finger); `
    + `open after release=${openAfterHead} (want false)`);

// ---- 4. the pitch strip still dismisses, on purpose ------------------------
// The strip deliberately has NO opt-out: Draggable gives it touch-action
// pan-y from type:"x", so a vertical swipe never moves the pitch, and over a
// horizontal control a vertical swipe SHOULD dismiss. fader-strip.mjs case 4
// asserts the same thing from the other side; this guards it against a
// too-broad opt-out landing on the whole deck.
await page.locator('.player-dock-open').click();
await page.waitForSelector('.sheet-root[data-open]', { timeout: 10_000 });
await page.waitForTimeout(900);

const strip = await box('.turntable-fader[data-orientation="horizontal"] .turntable-fader-handle');
const pitchBefore = await page.evaluate(
    () => Number(document.querySelector('.turntable-fader-input').value));
await drag({ x: strip.cx, y: strip.cy }, 0, 140);
const yStrip = await sheetY();
const pitchDuring = await page.evaluate(
    () => Number(document.querySelector('.turntable-fader-input').value));
await release();

record('4  the pitch strip still yields a vertical swipe to the sheet',
    yStrip > 0 && pitchDuring === pitchBefore,
    `sheet y 0 -> ${yStrip} (want it to follow); `
    + `pitch ${pitchBefore} -> ${pitchDuring} (want unchanged) `
    + `— the strip is deliberately NOT opted out`);

console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
process.exitCode = results.every(Boolean) ? 0 : 1;
