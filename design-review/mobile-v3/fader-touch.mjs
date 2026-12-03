// Does the pitch fader respond to a real finger, and what is its geometry?
//
// CSS says it should: the handle carries a 44x44 ::before hit area and
// touch-action: pan-x, which hands vertical drags to JS and leaves horizontal
// panning to the browser. But that is an inference from styles. This drives
// CDP Input.dispatchTouchEvent (the only thing that makes Chrome synthesise
// pointerType:"touch") and reads the backing <input type=range> value, which
// the control keeps in step with the handle.
//
// WHICH VIEWPORT, and why it changed (Stage 12.5):
//
// This file used to drive a Pixel 7 unconditionally, and by Stage 12.5 it had
// been silently broken for two stages. Stage 12.3 moved the deck INSIDE the
// bottom sheet on touch UI, so on a phone the handle is in the DOM but parked
// offscreen with the sheet shut — measured at y=1043 in a 659px viewport —
// and every elementFromPoint at its centre returns null. The script timed out
// on its own topmost-element assertion with no explanation, which reads
// exactly like "the fader is broken" and was nothing of the kind.
//
// So the default is now DESKTOP, where the plinth fader is the shipped
// control and where Stage 12.5 step 1 (extracting pitch-fader.jsx with no
// behaviour change) is precisely what needs proving. Set DEVICE=<name> for a
// Playwright device profile; the touch-UI case belongs with step 2, where the
// horizontal strip actually lands and where the sheet has to be opened first
// (which needs a picked track, hence mocked API routes - see
// pocket-player.mjs).
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';
const DEVICE = process.env.DEVICE || null;
const browser = await chromium.launch();
const context = await browser.newContext(
    DEVICE ? { ...devices[DEVICE] } : { viewport: { width: 1440, height: 900 } },
);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForSelector('.turntable-fader-handle', { timeout: 30_000 });

// The intro overlay covers the whole page and is what a pointer hits first.
// The first version of this file dragged straight onto it and read pitch=0 -
// which looks exactly like "the fader is not wired up" and is actually
// "nothing was ever dragged".
//
// Waiting on its COMPUTED STYLE is not enough and that is worth keeping: the
// exit tween fades opacity to 0 over 600ms and only then does onComplete set
// `finished`, which unmounts it. For that 600ms the overlay is invisible,
// still mounted, still pointer-events:auto, and still what elementFromPoint
// returns. loading-screen.jsx returns null when finished, so waiting for the
// element to LEAVE THE DOM is the honest condition.
await page.waitForFunction(
    () => document.querySelector('.loading-screen') === null,
    null,
    { timeout: 30_000 },
);

// And assert it, with a diagnosis rather than a bare timeout - the whole
// reason this file was rewritten.
const reach = await page.evaluate(() => {
    const h = document.querySelector('.turntable-fader-handle');
    const r = h.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    const inSheet = !!h.closest('.sheet-root');
    return {
        ok: top === h || h.contains(top),
        onScreen: cx >= 0 && cy >= 0 && cx <= innerWidth && cy <= innerHeight,
        at: `(${Math.round(cx)}, ${Math.round(cy)})`,
        viewport: `${innerWidth}x${innerHeight}`,
        covered: top ? `${top.tagName.toLowerCase()}.${(top.className || '').toString().split(' ')[0]}` : 'nothing (point is off-screen)',
        inSheet,
        sheetOpen: !!document.querySelector('.sheet-root[data-open]'),
    };
});
if (!reach.ok) {
    console.error(`\nFAIL: the fader handle is not reachable at ${reach.at} in a ${reach.viewport} viewport.`);
    console.error(`  on screen: ${reach.onScreen}   topmost element there: ${reach.covered}`);
    if (reach.inSheet) {
        console.error(`  The deck is inside .sheet-root and the sheet is ${reach.sheetOpen ? 'OPEN' : 'SHUT'}.`);
        console.error(`  Stage 12.3 moved it there on touch UI. Either run without DEVICE= (desktop,`);
        console.error(`  where the deck is in the hero) or open the sheet before measuring.`);
    }
    await browser.close();
    process.exit(1);
}

const cdp = await context.newCDPSession(page);
const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [],
});
const pitch = () => page.evaluate(
    () => Number(document.querySelector('.turntable-fader-input').value),
);
const handleY = () => page.evaluate(() => {
    const m = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.turntable-fader-handle')).transform);
    return Math.round(m.f);
});

// ---- geometry, first: the numbers the docs quote for travel and hit area ---
const geom = await page.evaluate(() => {
    const h = document.querySelector('.turntable-fader-handle');
    const t = document.querySelector('.turntable-fader-track');
    const hr = h.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const before = getComputedStyle(h, '::before');
    return {
        handle: `${hr.width.toFixed(0)}x${hr.height.toFixed(0)}`,
        track: `${tr.width.toFixed(0)}x${tr.height.toFixed(1)}`,
        hit: `${before.width} x ${before.height}`,
        travel: +(tr.height - hr.height).toFixed(1),
        touchActionComputed: getComputedStyle(h).touchAction,
        touchActionAuthored: 'none (main.scss) — Draggable overrides it inline',
    };
});
// Read off the input rather than hardcoded here. The control owns PITCH_RANGE
// and this label used to repeat it: the step-1 control test (halving the range
// and confirming the reported pitch halved) printed "+/-8%" the whole time
// while actually measuring +/-4. A label that cannot disagree with the code.
const PITCH_RANGE = await page.evaluate(
    () => Number(document.querySelector('.turntable-fader-input').max),
);
console.log(`\nviewport  ${await page.evaluate(() => `${innerWidth}x${innerHeight}`)}`);
console.log(`  handle ${geom.handle}, hit area ${geom.hit}  (44px is the touch floor)`);
console.log(`  track ${geom.track} -> ${geom.travel}px of travel for +/-${PITCH_RANGE}%`
    + `  = ${(geom.travel / (2 * PITCH_RANGE)).toFixed(1)}px per percent`);
console.log(`  touch-action computed: ${geom.touchActionComputed}  [authored: ${geom.touchActionAuthored}]`);

const box = await page.locator('.turntable-fader-handle').boundingBox();
const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
const scrollBefore = await page.evaluate(() => window.scrollY);

console.log(`\nhandle at (${from.x.toFixed(0)}, ${from.y.toFixed(0)})  pitch=${await pitch()}`);

// Drag UP 40px, in steps, holding at the end so the spring has not yet run.
await touch('touchStart', from);
for (let i = 1; i <= 10; i++) {
    await touch('touchMove', { x: from.x, y: from.y - (40 * i) / 10 });
    await page.waitForTimeout(16);
}
const held = await pitch();
const heldY = await handleY();
const scrollDuring = await page.evaluate(() => window.scrollY);
await touch('touchEnd', null);

// Release: the fader is a pitch BEND, so it springs back to 0 in 400ms.
await page.waitForTimeout(700);
const settled = await pitch();

console.log(`  while held (dragged up 40px):  pitch=${held}  handleY=${heldY}`);
console.log(`  page scrollY: ${scrollBefore} -> ${scrollDuring}  (want unchanged: the fader must not scroll the page)`);
console.log(`  400ms after release:           pitch=${settled}  (spring-back to 0)`);
console.log(`\n  touch moves the fader: ${held > 0.5 ? 'YES' : 'NO'}`);
console.log(`  page stayed put:       ${scrollDuring === scrollBefore ? 'YES' : 'NO'}`);
console.log(`  springs back to zero:  ${Math.abs(settled) < 0.2 ? 'YES' : 'NO'}`);
if (errors.length) console.log('\npage errors:', errors);
await browser.close();
