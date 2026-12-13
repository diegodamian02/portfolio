// Stage 12.5 step 2 — is the horizontal pitch strip actually playable, and
// has it stopped fighting the sheet?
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

const results = [];
const record = (name, pass, detail) => {
    results.push({ name, pass });
    console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${name}`);
    console.log(`        ${detail}`);
};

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
    // Since 12.5 the PICK no longer opens the sheet — it loads the deck and
    // raises the dock (sections/home.jsx, pick-opens-dock.mjs). The sheet is
    // opened the way a visitor opens it, by tapping the dock. Without this the
    // wait below times out and every case in this file reports as broken when
    // only the route to the sheet changed.
    await page.waitForSelector('.player-dock[data-shown]', { timeout: 10_000 });
    await page.locator('.player-dock-open').click();
    await page.waitForSelector('.sheet-root[data-open]', { timeout: 10_000 });
    await page.waitForTimeout(2600); // the drop choreography, so nothing is mid-flight
    return { context, page };
}

const { context, page } = await openSheet('dark');
const cdp = await context.newCDPSession(page);
const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [],
});
const pitch = () => page.evaluate(
    () => Number(document.querySelector('.turntable-fader-input').value));
const sheetY = () => page.evaluate(() => {
    const m = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.sheet')).transform);
    return Math.round(m.f);
});

console.log(`\nPITCH STRIP — Stage 12.5 step 2   (${DEVICE})\n`);

// ---- 1. exactly one fader, and it is the horizontal one -------------------
const shape = await page.evaluate(() => {
    const all = [...document.querySelectorAll('.turntable-fader')];
    const strip = document.querySelector('.turntable-fader[data-orientation="horizontal"]');
    return {
        faders: all.length,
        orientations: all.map((f) => f.dataset.orientation || 'vertical'),
        stripIsSiblingOfPlinth: !!strip && strip.parentElement.classList.contains('turntable'),
        plinthHoldsAFader: !!document.querySelector('.turntable-plinth .turntable-fader'),
        deckIsColumn: strip ? getComputedStyle(strip.closest('.turntable')).flexDirection : null,
        readout: document.querySelector('.pitch-strip-readout')?.textContent,
    };
});
record('1  one fader, horizontal, below the plinth',
    shape.faders === 1 && shape.orientations[0] === 'horizontal'
    && shape.stripIsSiblingOfPlinth && !shape.plinthHoldsAFader,
    `faders=${shape.faders} ${JSON.stringify(shape.orientations)} siblingOfPlinth=${shape.stripIsSiblingOfPlinth} `
    + `plinthStillHasOne=${shape.plinthHoldsAFader} deck flex-direction=${shape.deckIsColumn} readout="${shape.readout}"`);

// ---- 1b. the strip fits the sheet -----------------------------------------
// Added after the first screenshot: the strip was 389px wide inside a 361px
// column, overflowing .sheet-scroll by 12px and clipping the readout off the
// right edge. Six green checks and the control was visibly broken, because
// none of them looked at the box. A travel figure measured on a track that
// overflows its container is measuring the wrong thing.
const fit = await page.evaluate(() => {
    const strip = document.querySelector('.turntable-fader[data-orientation="horizontal"]');
    const scroll = document.querySelector('.sheet-scroll');
    const sr = strip.getBoundingClientRect(), cr = scroll.getBoundingClientRect();
    const cs = getComputedStyle(scroll);
    const padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
    // Attribute the scroller's overflow rather than just reporting it. There
    // is a known 2px from .turntable-tonearm, which is the deck's own
    // decorative geometry and predates this strip (verified by stashing step
    // 2 and re-measuring: same 395 vs 393). Blaming it on the strip would be
    // wrong, and asserting "no overflow at all" would make this file fail for
    // someone else's reason.
    const offenders = [];
    scroll.querySelectorAll('*').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width && b.right > cr.right - padR + 0.5) {
            offenders.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]}`);
        }
    });
    return {
        strip: +sr.width.toFixed(1),
        column: +(cr.width - padL - padR).toFixed(1),
        stripInside: sr.right <= cr.right - padR + 0.5 && sr.left >= cr.left + padL - 0.5,
        boxSizing: getComputedStyle(strip).boxSizing,
        readoutClipped: document.querySelector('.pitch-strip-readout').getBoundingClientRect().right
            > cr.right - padR + 0.5,
        fromStrip: offenders.filter((n) => n.includes('pitch-strip') || n.includes('fader')),
        others: [...new Set(offenders.filter((n) => !n.includes('pitch-strip') && !n.includes('fader')))],
    };
});
record('1b the strip fits the sheet column, nothing clipped',
    fit.stripInside && !fit.readoutClipped && fit.fromStrip.length === 0,
    `strip ${fit.strip}px in a ${fit.column}px column (box-sizing: ${fit.boxSizing}) | `
    + `readout clipped: ${fit.readoutClipped} | overflowing elements from the strip: `
    + `${fit.fromStrip.length} | pre-existing, not ours: ${fit.others.join(', ') || 'none'} (B78)`);

// ---- 2. travel and hit target ---------------------------------------------
const geom = await page.evaluate(() => {
    const h = document.querySelector('.turntable-fader-handle');
    const t = document.querySelector('.turntable-fader-track');
    const hr = h.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const before = getComputedStyle(h, '::before');
    const inset = (v) => Math.abs(parseFloat(v) || 0);
    return {
        handle: { w: +hr.width.toFixed(1), h: +hr.height.toFixed(1) },
        track: { w: +tr.width.toFixed(1), h: +tr.height.toFixed(1) },
        travel: +(tr.width - hr.width).toFixed(1),
        hit: {
            w: +(hr.width + inset(before.left) + inset(before.right)).toFixed(1),
            h: +(hr.height + inset(before.top) + inset(before.bottom)).toFixed(1),
        },
        touchAction: getComputedStyle(h).touchAction,
        range: Number(document.querySelector('.turntable-fader-input').max),
    };
});
const perPercent = geom.travel / (2 * geom.range);
record('2  travel and a 44px touch target',
    perPercent >= 15 && geom.hit.w >= 44 && geom.hit.h >= 44,
    `handle ${geom.handle.w}x${geom.handle.h}, hit ${geom.hit.w}x${geom.hit.h} (floor 44) | `
    + `track ${geom.track.w}px -> ${geom.travel}px travel for +/-${geom.range}% = `
    + `${perPercent.toFixed(1)}px per 1% (was 6.8 on the plinth)`);

// ---- 3. a HORIZONTAL drag moves the pitch and not the sheet ---------------
const box = await page.locator('.turntable-fader-handle').boundingBox();
const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
const sheetBefore = await sheetY();

await touch('touchStart', centre);
for (let i = 1; i <= 10; i++) {
    await touch('touchMove', { x: centre.x + (60 * i) / 10, y: centre.y });
    await page.waitForTimeout(16);
}
const heldPitch = await pitch();
const sheetDuringX = await sheetY();
await touch('touchEnd', null);
await page.waitForTimeout(700);
const settled = await pitch();

record('3  horizontal drag moves PITCH, leaves the sheet alone',
    heldPitch > 1 && sheetDuringX === sheetBefore && Math.abs(settled) < 0.2,
    `dragged +60px -> pitch=${heldPitch} (expected ~${(60 / perPercent).toFixed(1)}) | `
    + `sheet y ${sheetBefore} -> ${sheetDuringX} (want unchanged) | `
    + `400ms after release pitch=${settled} (springs back to 0)`);

// ---- 4. a VERTICAL drag on the same handle moves the SHEET, not the pitch -
// The whole point. touch-action: pan-y (which Draggable writes inline from
// type:"x") hands the vertical gesture to the browser, and the sheet's own
// pointermove handler claims it once dy passes its threshold.
const box2 = await page.locator('.turntable-fader-handle').boundingBox();
const c2 = { x: box2.x + box2.width / 2, y: box2.y + box2.height / 2 };
const pitchBeforeY = await pitch();

await touch('touchStart', c2);
for (let i = 1; i <= 12; i++) {
    await touch('touchMove', { x: c2.x, y: c2.y + (140 * i) / 12 });
    await page.waitForTimeout(16);
}
const pitchDuringY = await pitch();
const sheetDuringY = await sheetY();
await touch('touchEnd', null);
await page.waitForTimeout(600);

record('4  vertical drag on the handle moves the SHEET, not the pitch',
    sheetDuringY > sheetBefore + 20 && Math.abs(pitchDuringY - pitchBeforeY) < 0.2,
    `dragged DOWN 140px on the fader handle | sheet y ${sheetBefore} -> ${sheetDuringY} `
    + `(want it to follow the finger) | pitch ${pitchBeforeY} -> ${pitchDuringY} (want unchanged) | `
    + `handle touch-action: ${geom.touchAction}`);

// ---- 5. the readout tracks the drag ---------------------------------------
await page.waitForSelector('.sheet-root[data-open]', { timeout: 8000 }).catch(() => {});
const reopened = await page.evaluate(() => !!document.querySelector('.sheet-root[data-open]'));
if (!reopened) {
    await page.locator('.player-dock-open').click();
    await page.waitForSelector('.sheet-root[data-open]', { timeout: 8000 });
    await page.waitForTimeout(600);
}
const box3 = await page.locator('.turntable-fader-handle').boundingBox();
const c3 = { x: box3.x + box3.width / 2, y: box3.y + box3.height / 2 };
const readoutAtRest = await page.evaluate(() => document.querySelector('.pitch-strip-readout').textContent);
await touch('touchStart', c3);
for (let i = 1; i <= 8; i++) {
    await touch('touchMove', { x: c3.x - (50 * i) / 8, y: c3.y });
    await page.waitForTimeout(16);
}
const readoutHeld = await page.evaluate(() => document.querySelector('.pitch-strip-readout').textContent);
const pitchHeldNeg = await pitch();
await touch('touchEnd', null);
await page.waitForTimeout(700);
const readoutSettled = await page.evaluate(() => document.querySelector('.pitch-strip-readout').textContent);

record('5  the readout tracks the handle, including the spring back',
    readoutAtRest === '+0.0%' && readoutHeld !== readoutAtRest
    && readoutHeld.startsWith('−') && readoutSettled === '+0.0%',
    `at rest "${readoutAtRest}" -> dragged -50px "${readoutHeld}" (pitch ${pitchHeldNeg}) -> settled "${readoutSettled}"`);

// ---- 6. readout contrast, both themes, from computed styles ---------------
// Composites alpha down the ancestor chain. The first version of this took
// "the first background that is not transparent" as the backdrop, which was
// wrong the moment the strip got a 6%-alpha panel of its own: it measured the
// text against color(srgb 0.93 0.94 0.97 / 0.06) as though that were opaque,
// and reported a near-white backdrop inside a DARK theme. Both numbers were
// meaningless and one of them still looked like a pass.
const contrast = async (p) => p.evaluate(() => {
    const srgb = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const lum = (r) => 0.2126 * srgb(r[0]) + 0.7152 * srgb(r[1]) + 0.0722 * srgb(r[2]);
    // getComputedStyle returns either rgb()/rgba() or, for a color-mix()
    // result, color(srgb r g b / a) with components in 0..1.
    const parse = (str) => {
        const nums = (str.match(/-?\d*\.?\d+(e-?\d+)?/g) || []).map(Number);
        const isSrgbFn = str.includes('color(srgb');
        const scale = isSrgbFn ? 255 : 1;
        return {
            rgb: nums.slice(0, 3).map((n) => n * scale),
            a: nums.length > 3 ? nums[3] : 1,
        };
    };
    const el = document.querySelector('.pitch-strip-readout');

    // Every background from the element up to <html>, top-first.
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
        const c = getComputedStyle(n).backgroundColor;
        if (!c) continue;
        const { rgb, a } = parse(c);
        if (a > 0) layers.push({ rgb, a });
        if (a >= 1) break; // opaque: nothing below it shows through
    }
    // Composite bottom-up with src-over. If nothing opaque was found, start
    // from white rather than silently assuming one of the translucent layers.
    let base = layers.length && layers[layers.length - 1].a >= 1
        ? layers.pop().rgb
        : [255, 255, 255];
    for (let k = layers.length - 1; k >= 0; k--) {
        const { rgb, a } = layers[k];
        base = base.map((b, idx) => rgb[idx] * a + b * (1 - a));
    }

    const fg = parse(getComputedStyle(el).color).rgb;
    const [l1, l2] = [lum(fg), lum(base)].sort((a, b) => b - a);
    return {
        ratio: +((l1 + 0.05) / (l2 + 0.05)).toFixed(2),
        fg: getComputedStyle(el).color,
        bg: `rgb(${base.map((n) => Math.round(n)).join(', ')})  [composited from ${layers.length + 1} layer(s)]`,
    };
});
const dark = await contrast(page);
const { context: ctxL, page: pageL } = await openSheet('light');
const light = await contrast(pageL);
await ctxL.close();

record('6  readout contrast >= 4.5:1 in both themes',
    dark.ratio >= 4.5 && light.ratio >= 4.5,
    `dark ${dark.ratio}:1 (${dark.fg} on ${dark.bg})\n        light ${light.ratio}:1 (${light.fg} on ${light.bg})`);

// ---- 7. the keyboard path, on the new axis --------------------------------
// Not covered by cases 3-5, all of which are pointer. The keyboard path goes
// through the native range input and moves the handle with gsap.set on the
// axis, then self-centres after an idle gap rather than on a release event
// there is no such thing as. This is the neighbourhood B49 and B50 lived in,
// and the axis under it just changed.
await page.evaluate(() => document.querySelector('.turntable-fader-input').focus());
const focused = await page.evaluate(() =>
    document.activeElement === document.querySelector('.turntable-fader-input'));
// gsap is not a page global here, so read the rendered transform instead -
// the same DOMMatrixReadOnly technique fader-touch.mjs uses. m.e is X.
const handleX = () => page.evaluate(() => Math.round(new DOMMatrixReadOnly(
    getComputedStyle(document.querySelector('.turntable-fader-handle')).transform).e));
const xBefore = await handleX();
for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
await page.waitForTimeout(80);
const kbPitch = await pitch();
const kbReadout = await page.evaluate(() => document.querySelector('.pitch-strip-readout').textContent);
const xAfter = await handleX();
// PITCH_KEY_IDLE_MS is 500, then a 400ms spring.
await page.waitForTimeout(1300);
const kbSettled = await pitch();
const kbReadoutSettled = await page.evaluate(() => document.querySelector('.pitch-strip-readout').textContent);

record('7  keyboard moves pitch and the handle on the X axis, then self-centres',
    focused && kbPitch > 0 && xAfter > xBefore && kbReadout.startsWith('+')
    && kbReadout !== '+0.0%' && Math.abs(kbSettled) < 0.2 && kbReadoutSettled === '+0.0%',
    `focused=${focused} | 6x ArrowRight -> pitch=${kbPitch} readout="${kbReadout}" `
    + `handle x ${xBefore} -> ${xAfter} | after the idle gap + spring: pitch=${kbSettled} `
    + `readout="${kbReadoutSettled}"`);

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} passed`);
if (errors.length) console.log(`page errors:\n  ${errors.join('\n  ')}`);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
