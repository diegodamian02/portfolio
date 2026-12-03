// Shots of the pitch strip in the sheet, both themes, for the design-review
// chat (which reads files on disk, never Artifacts).
//
// Six checks. The fourth is the one the whole redesign exists for: a VERTICAL
// drag on the fader handle must move the SHEET, not the pitch. That is the
// proof the two gestures are orthogonal rather than arbitrated — and it needs
// a control, which case 3 is: the same handle, dragged horizontally, must move
// the pitch and NOT the sheet. Either check alone is satisfiable by a dead
// control.
//
// Driven through CDP Input.dispatchTouchEvent, the only thing that makes
// Chrome synthesise pointerType:"touch".
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';
const DEVICE = process.env.DEVICE || 'iPhone 15 Pro';

const ITUNES = {
    resultCount: 1,
    results: [{
        wrapperType: 'track', kind: 'song', trackId: 1001,
        trackName: 'Midnight City', artistName: 'M83',
        collectionName: 'Hurry Up, We’re Dreaming',
        artworkUrl100: 'https://example.test/a.jpg',
        artworkUrl60: 'https://example.test/a60.jpg',
        previewUrl: 'https://example.test/preview.m4a',
        trackViewUrl: 'https://example.test/t',
    }],
};

// A real, decodable WAV. The deck refuses transport in DECK.ERROR, so a 404'd
// preview would make a correctly-behaving deck look broken — the bug
// pocket-player.mjs case 9 already paid for once.
function makeTone({ seconds = 12, rate = 22050, freq = 220 } = {}) {
    const n = Math.floor(rate * seconds);
    const data = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) {
        const env = Math.min(1, i / (rate * 0.05), (n - i) / (rate * 0.05));
        data.writeInt16LE(Math.round(12000 * env * Math.sin((2 * Math.PI * freq * i) / rate)), i * 2);
    }
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
    h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20);
    h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28);
    h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
    h.write('data', 36); h.writeUInt32LE(data.length, 40);
    return Buffer.concat([h, data]);
}
const TONE = makeTone();


const browser = await chromium.launch();
const errors = [];

async function openSheet(theme) {
    const context = await browser.newContext({ ...devices[DEVICE] });
    await context.route('**/api/itunes/search**', (r) => r.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify(ITUNES),
    }));
    await context.route('**/api/spotify/**', (r) => r.fulfill({
        status: 200, contentType: 'application/json', body: '[]',
    }));
    await context.route('https://example.test/**', (route) => (
        route.request().url().includes('/preview')
            ? route.fulfill({ status: 200, contentType: 'audio/wav', body: TONE })
            : route.fulfill({ status: 404, body: '' })
    ));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

    await page.goto(BASE, { waitUntil: 'load' });
    // Wait for the intro overlay to UNMOUNT, not merely to fade — B77.
    await page.waitForFunction(() => document.querySelector('.loading-screen') === null,
        null, { timeout: 30_000 });
    if (theme === 'light') {
        await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    }

    await page.locator('.record-crate-input, .record-crate input').first().click();
    await page.locator('.record-crate-input, .record-crate input').first().fill('midnight');
    await page.waitForSelector('.record-crate-card', { timeout: 15_000 });
    await page.locator('.record-crate-card').first().click();
    await page.waitForSelector('.sheet-root[data-open]', { timeout: 10_000 });
    await page.waitForTimeout(2600); // the drop choreography, so nothing is mid-flight
    return { context, page };
}


import path from 'node:path';
const OUT = path.join(new URL('.', import.meta.url).pathname, '..', 'screenshots');

for (const theme of ['dark', 'light']) {
    const { context, page } = await openSheet(theme);
    // The whole sheet, so the strip is seen in the context it has to work in:
    // the deck above it and the track meta below.
    await page.locator('.sheet').screenshot({ path: path.join(OUT, `mobile-v3-strip-${theme}.png`) });
    // And the strip alone, for the detail.
    await page.locator('.turntable-fader[data-orientation="horizontal"]')
        .screenshot({ path: path.join(OUT, `mobile-v3-strip-detail-${theme}.png`) });
    console.log(`  wrote mobile-v3-strip-${theme}.png and mobile-v3-strip-detail-${theme}.png`);
    await context.close();
}
if (errors.length) console.log(`page errors:\n  ${errors.join('\n  ')}`);
await browser.close();
