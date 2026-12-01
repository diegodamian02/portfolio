// Does the dock have room for prev / play / next, and what does it cost
// the title?
//
// The owner asked for skip-forward and back-to-the-start in the mini-player.
// The dock is the mini-player's collapsed state, and it is a two-child flex
// row: a big "open the sheet" button holding art + title + artist, and ONE
// transport button beside it. Adding two more 44px controls comes out of the
// title, so measure the title's ink the way crate-row-space.mjs does rather
// than reading scrollWidth (which equals the box whenever text fits).
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';

const ITUNES = {
    resultCount: 2,
    results: [
        {
            wrapperType: 'track', kind: 'song', trackId: 1001,
            trackName: 'Midnight City', artistName: 'M83',
            collectionName: 'Hurry Up, We’re Dreaming',
            artworkUrl100: 'https://example.test/a.jpg',
            artworkUrl60: 'https://example.test/a60.jpg',
            previewUrl: 'https://example.test/preview.m4a',
            trackViewUrl: 'https://example.test/t',
        },
        {
            wrapperType: 'track', kind: 'song', trackId: 1002,
            trackName: 'Everybody Wants To Rule The World (Remastered)',
            artistName: 'Tears For Fears',
            collectionName: 'Songs From The Big Chair',
            artworkUrl100: 'https://example.test/c.jpg',
            artworkUrl60: 'https://example.test/c60.jpg',
            previewUrl: 'https://example.test/previewc.m4a',
            trackViewUrl: 'https://example.test/tc',
        },
    ],
};

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 15 Pro'] });
await context.route('**/api/itunes/search**', (r) => r.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(ITUNES),
}));
await context.route('**/api/spotify/**', (r) => r.fulfill({
    status: 200, contentType: 'application/json', body: '[]',
}));
await context.route('https://example.test/**', (r) => r.fulfill({ status: 404, body: '' }));

const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => {
    const el = document.querySelector('.loading-screen');
    if (!el) return true;
    const cs = getComputedStyle(el);
    return cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0
        || cs.pointerEvents === 'none';
}, null, { timeout: 30_000 });

// Pick the LONG title: the dock's squeeze is only interesting against a title
// that already has to ellipsise.
await page.locator('.record-crate-input, .record-crate input').first().click();
await page.locator('.record-crate-input, .record-crate input').first().fill('rule');
await page.waitForSelector('.record-crate-card', { timeout: 15_000 });
await page.locator('.record-crate-card').last().click();

// Picking opens the sheet on touch UI. Close it so the dock is the thing
// on screen.
await page.waitForSelector('.sheet-root[data-open]', { timeout: 10_000 });
await page.locator('.sheet-close').click();
await page.waitForSelector('.player-dock[data-shown]', { timeout: 10_000 });
await page.waitForTimeout(500);

const m = await page.evaluate(() => {
    const px = (v) => Math.round(v * 10) / 10;
    const ink = (el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        return r.getBoundingClientRect().width;
    };
    const dock = document.querySelector('.player-dock');
    const open = document.querySelector('.player-dock-open');
    const art = document.querySelector('.player-dock-art');
    const meta = document.querySelector('.player-dock-meta');
    const title = document.querySelector('.player-dock-title');
    const transport = document.querySelector('.player-dock-transport');
    const dcs = getComputedStyle(dock);
    const tr = transport.getBoundingClientRect();
    return {
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        dock: { w: px(dock.getBoundingClientRect().width), h: px(dock.getBoundingClientRect().height), pad: dcs.padding, gap: dcs.gap, display: dcs.display },
        open: px(open.getBoundingClientRect().width),
        art: px(art.getBoundingClientRect().width),
        meta: px(meta.getBoundingClientRect().width),
        transport: `${px(tr.width)}x${px(tr.height)}`,
        transportW: px(tr.width),
        title: { text: title.textContent, box: px(title.getBoundingClientRect().width), ink: px(ink(title)) },
    };
});

const GAP = parseFloat(m.dock.gap) || 0;
console.log('\nDOCK — room for prev / play / next   (iPhone 15 Pro)\n');
console.log(`  viewport     ${m.viewport}`);
console.log(`  dock         ${m.dock.w} x ${m.dock.h}px   (display ${m.dock.display}, padding ${m.dock.pad}, gap ${m.dock.gap || '0px'})`);
console.log(`  open button  ${m.open}px   = art ${m.art} + meta ${m.meta}`);
console.log(`  transport    ${m.transport}`);
console.log(`  title        "${m.title.text}"  box ${m.title.box}px / ink ${m.title.ink}px  ${m.title.ink > m.title.box + 1 ? 'CLIPPED' : 'fits'}\n`);

console.log('  adding controls, each taken out of the title column');
for (const [n, label] of [[1, 'play + next'], [2, 'prev + play + next']]) {
    for (const s of [44, 40, 36]) {
        const cost = n * (s + GAP);
        const left = Math.round((m.meta - cost) * 10) / 10;
        console.log(`    ${label.padEnd(18)} +${n} x ${s}px  -> meta ${m.meta} -> ${left}px  (title ink needs ${m.title.ink})`);
    }
}
console.log(`\n  note: the dock already solved the nested-button problem the crate now has —`);
console.log(`        player-dock.jsx keeps the transport as a SIBLING of the open button, not a`);
console.log(`        child, with a comment saying why. Same shape works for prev/next.`);
if (errors.length) console.log(`\n  page errors: ${errors.join(' | ')}`);
console.log('');
await browser.close();
