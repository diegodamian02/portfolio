// Stage 12.4/12.5 — the hero deck must not animate behind the sheet.
//
//   cd client && npm run dev      (or npm run dev:lan)
//   node design-review/mobile-v3/hero-deck-timing.mjs
//
// The owner reported the hero deck "popping" into place. Cause, measured: its
// whole 2.6s drop ran while the sheet was covering it, so by the time the
// sheet was dismissed the deck had silently become tilted, open and spinning.
// Nobody saw it move, so it read as a pop. hero-deck-preview.jsx fixed that
// two ways — it defers the DROP while covered, and it parks the PLATTER.
//
// ---------------------------------------------------------------------------
// REWRITTEN IN 12.5, because the old script would now pass without testing
// anything.
// ---------------------------------------------------------------------------
// It drove the whole thing from a crate pick, which used to open the sheet.
// Since 12.5 a pick leaves the sheet SHUT (sections/home.jsx; see
// pick-opens-dock.mjs), so every sample came back with sheetOpen === false and
// "0 of 0 samples showed movement" passed assertion A vacuously — precisely
// the trivial pass the original header warned about.
//
// So the sheet is now opened the way a visitor opens it: by tapping the dock,
// AFTER the drop has already played in the hero. What that leaves measurable
// is the PLATTER PARK, which is the half that actually misbehaved (3 of 5
// samples showed movement before the fix) and the half still reachable from
// the UI. The drop-deferral half is kept in the component and is not dead
// code: Stage 13.1's queue advances the track on its own, which can happen
// with the sheet open, and that is the case it exists for.
//
//   A  while the sheet is OPEN the hero deck does not move at all
//   B  once the sheet closes it DOES move — i.e. the platter was parked,
//      not merely un-driven
//
// B is the control. Without it, "the deck did not move" is trivially
// satisfied by a deck that never animates again.
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 15 Pro'] });
const page = await context.newPage();

await page.goto(BASE, { waitUntil: 'load', timeout: 30_000 });
// Wait for the overlay to LEAVE THE DOM, not merely to look gone: the intro
// fades opacity to 0 for 600ms before onComplete unmounts it, so a computed
// -style check clears while it is still mounted and still what
// elementFromPoint returns (B77).
await page.waitForFunction(
    () => !document.querySelector('.loading-screen'), null, { timeout: 30_000 });

// A fingerprint of the hero deck's whole 3D pose: every transformed element
// at once. Comparing one element would miss a lid that moved while the
// plinth held still.
const pose = () => page.evaluate(() => {
    const root = document.querySelector('.hero-deck-preview');
    if (!root) return null;
    return [...root.querySelectorAll('*')]
        .map((el) => {
            const cs = getComputedStyle(el);
            return cs.transform === 'none' ? '' : `${cs.transform}|${cs.opacity}`;
        })
        .join('~');
});

const sheetIsOpen = () => page.evaluate(
    () => !!document.querySelector('.sheet-root')?.hasAttribute('data-open'));

const results = [];
const record = (name, pass, detail) => {
    results.push(pass);
    console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${name}`);
    console.log(`        ${detail}`);
};

// ---- load a record. The sheet stays shut, so the drop plays in the hero ----
await page.locator('.record-crate-input').click();
await page.locator('.record-crate-input').type('midnight city', { delay: 40 });
await page.waitForSelector('.record-crate-card', { timeout: 20_000 });
await page.locator('.record-crate-card').first().click();

// Let the drop finish IN THE HERO before the sheet is involved at all. The
// point of this script is the platter turning afterwards, and sampling through
// the drop would confuse the two.
await page.waitForTimeout(3200);

// ---- A: open the sheet the way a visitor does, then watch -----------------
await page.locator('.player-dock-open').click();
await page.waitForTimeout(800);          // past the 620ms rise

const openedWith = await sheetIsOpen();
const covered = await pose();
const samples = [];
for (let i = 0; i < 5; i += 1) {
    await page.waitForTimeout(600);
    samples.push({ at: 800 + (i + 1) * 600, pose: await pose(), open: await sheetIsOpen() });
}
const movedWhileCovered = samples.filter((s) => s.open && s.pose !== covered);

console.log('\nthe hero deck must not animate behind the sheet\n');
record('A  hero deck is motionless while the sheet covers it',
    openedWith && samples.filter((s) => s.open).length === samples.length
    && movedWhileCovered.length === 0,
    `sheet opened=${openedWith}; `
    + `${samples.filter((s) => s.open).length}/${samples.length} samples taken with `
    + `the sheet open, ${movedWhileCovered.length} showed movement `
    + `(at ${movedWhileCovered.map((s) => `${s.at}ms`).join(', ') || 'none'})`);

// ---- B: the control -------------------------------------------------------
const atClose = await pose();
await page.evaluate(() => document.querySelector('.sheet-scrim')
    ?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
// Sampled twice, mid-motion and settled: comparing two settled poses could
// pass on a deck that teleported rather than span up.
await page.waitForTimeout(700);
const midSpin = await pose();
await page.waitForTimeout(1200);
const settled = await pose();

record('B  control: the platter TURNS again once the sheet is out of the way',
    midSpin !== atClose && settled !== midSpin,
    `pose at close -> mid-spin: ${midSpin !== atClose ? 'changed' : 'IDENTICAL'}; `
    + `mid-spin -> settled: ${settled !== midSpin ? 'changed' : 'IDENTICAL'} `
    + `(both must change, or the platter was stopped rather than parked)`);

await browser.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
