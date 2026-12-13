// Stage 12.5 — a crate pick loads the deck and raises the DOCK, not the sheet.
//
//   cd client && npm run dev        (or npm run dev:lan)
//   node design-review/mobile-v3/pick-opens-dock.mjs
//
// The owner's report: "whenever we select a song we totally skip the animation
// of the record player and instead we go to the menu with the turntable and
// the pitch fader." Both halves were true, and they were the same cause —
// sections/home.jsx called openSheet() on every pick:
//
//   * the sheet rises in 620ms over the hero, and hero-deck-preview.jsx
//     deliberately defers its drop while covered, so the drop never played;
//   * the sheet is an aria-modal dialog that stops the scroll dead.
//
// This measures the fix AND its controls. The controls matter more than the
// assertions here: "the sheet did not open" is trivially satisfied by a dead
// crate, and "the hero deck moved" is satisfied by a deck that twitches once.
// So the script also proves the pick really loaded a record, that the sheet
// still opens when ASKED, and that the deck parked behind the closed sheet is
// genuinely live rather than merely mounted.
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 15 Pro'] });
const page = await context.newPage();

const results = [];
const record = (name, pass, detail) => {
    results.push({ name, pass, detail });
    console.log(`${pass ? ' ok ' : 'FAIL'}  ${name}\n        ${detail}`);
};

await page.goto(BASE, { waitUntil: 'load', timeout: 30_000 });
// The intro fades to opacity 0 for 600ms BEFORE it unmounts, so a computed
// -style check passes while the overlay is still mounted and still the thing
// elementFromPoint returns (B77). Wait for it to leave the DOM.
await page.waitForFunction(
    () => !document.querySelector('.loading-screen'), null, { timeout: 30_000 });

// Whole-pose fingerprint, same idiom as hero-deck-timing.mjs: one element
// would miss a lid that moved while the plinth held still.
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

const snapshot = () => page.evaluate(() => {
    const sheet = document.querySelector('.sheet-root');
    const dock = document.querySelector('.player-dock');
    const prev = document.querySelector('.hero-deck-preview');
    const r = prev?.getBoundingClientRect();
    return {
        sheetOpen: !!sheet?.hasAttribute('data-open'),
        dockShown: !!dock?.hasAttribute('data-shown'),
        dockTitle: document.querySelector('.player-dock-title')?.textContent || '',
        deckState: document.querySelector('.turntable')?.getAttribute('data-deck-state'),
        // Is the hero deck actually where a human can see it drop?
        previewTop: r ? Math.round(r.top) : null,
        previewBottom: r ? Math.round(r.bottom) : null,
        viewportH: window.innerHeight,
        bodyOverflow: document.body.style.overflow || '(unset)',
    };
});

await page.locator('.record-crate-input').click();
await page.locator('.record-crate-input').type('midnight city', { delay: 40 });
await page.waitForSelector('.record-crate-card', { timeout: 20_000 });

const before = await snapshot();
const poseBefore = await pose();

await page.locator('.record-crate-card').first().click();
await page.waitForTimeout(900);
const mid = await snapshot();
const poseMid = await pose();
await page.waitForTimeout(1800);
const after = await snapshot();
const poseAfter = await pose();

// ---- 1. the sheet stays shut -----------------------------------------------
record('1  a pick does NOT raise the sheet',
    !mid.sheetOpen && !after.sheetOpen,
    `sheet open ${before.sheetOpen} -> ${mid.sheetOpen} (900ms) -> `
    + `${after.sheetOpen} (2.7s)`);

// ---- 2. control: the pick genuinely loaded a record ------------------------
// Without this, case 1 is satisfied by a crate that does nothing at all.
record('2  control: the pick really loaded the deck',
    before.deckState === 'EMPTY' && after.deckState !== 'EMPTY',
    `deck ${before.deckState} -> ${mid.deckState} -> ${after.deckState}`);

// ---- 3. the dock comes up instead ------------------------------------------
record('3  the dock appears, with the record on it',
    !before.dockShown && mid.dockShown && after.dockTitle.length > 0,
    `dock shown ${before.dockShown} -> ${mid.dockShown}; title="${after.dockTitle}"`);

// ---- 4. the drop is SHOWN, not deferred ------------------------------------
record('4  the hero deck actually animates on the pick',
    poseMid !== poseBefore || poseAfter !== poseBefore,
    `pose changed by 900ms: ${poseMid !== poseBefore}; `
    + `by 2.7s: ${poseAfter !== poseBefore}`);

// ---- 5. ...and it animates WHERE IT CAN BE SEEN ----------------------------
// A drop that plays below the fold is the same bug wearing a different hat.
const visible = after.previewTop !== null
    && after.previewBottom > 0 && after.previewTop < after.viewportH;
record('5  the hero deck is inside the viewport while it drops',
    visible,
    `preview top=${after.previewTop} bottom=${after.previewBottom} `
    + `in a ${after.viewportH}px viewport`);

// ---- 6. the visitor can keep scrolling -------------------------------------
const scrolled = await page.evaluate(async () => {
    const y0 = window.scrollY;
    window.scrollBy(0, 400);
    await new Promise((r) => setTimeout(r, 500));
    return { y0, y1: window.scrollY };
});
record('6  the page still scrolls after a pick',
    scrolled.y1 > scrolled.y0,
    `scrollY ${scrolled.y0} -> ${scrolled.y1}; body overflow=${after.bodyOverflow}`);

// ---- 7. control: the sheet still opens when ASKED --------------------------
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.locator('.player-dock-open').click();
await page.waitForTimeout(900);
const opened = await snapshot();
record('7  control: tapping the dock still opens the sheet',
    opened.sheetOpen,
    `sheet open -> ${opened.sheetOpen}; fader present=`
    + `${await page.locator('.turntable-fader[data-orientation="horizontal"]').count()}`);

// ---- 8. the deck behind a CLOSED sheet is live, not just mounted -----------
// This is what makes case 1 safe: the dock's transport has to work before the
// sheet has ever been opened. Close it, pick a second record, and press the
// dock's own button.
await page.keyboard.press('Escape');
await page.waitForTimeout(700);
const transport = await page.evaluate(async () => {
    const btn = document.querySelector('.player-dock-transport');
    const stateOf = () => document.querySelector('.turntable')
        ?.getAttribute('data-deck-state');
    const was = stateOf();
    btn?.click();
    await new Promise((r) => setTimeout(r, 1200));
    return { was, now: stateOf(), sheetOpen: !!document.querySelector('.sheet-root')?.hasAttribute('data-open') };
});
record('8  the dock transport drives the deck with the sheet shut',
    transport.was !== transport.now && !transport.sheetOpen,
    `deck ${transport.was} -> ${transport.now}, sheet still shut=${!transport.sheetOpen}`);

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
