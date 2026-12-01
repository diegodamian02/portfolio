// Does a second control FIT in a crate row on a phone, and what does it cost?
//
// The owner asked for a per-row "add to queue" affordance on the right of each
// search result (a three-dots menu, or a circle-check), with a tap on the row
// itself switching the record immediately. Before designing that, two things
// need measuring rather than assuming:
//
//   1. SPACE. The row is a 3-column grid (sleeve | meta | cue) inside a crate
//      panel whose width is not the viewport's. A 44px control plus its gap
//      comes out of the TITLE's column, which already ellipsises.
//
//   2. SEMANTICS. The row is a <button role="option"> inside a
//      <ul role="listbox"> driven by aria-activedescendant from a combobox
//      input. Nesting a second button inside it is invalid, but NOT in the way
//      first assumed: a separate probe showed Chrome keeps the nesting in the
//      DOM via both the fragment parser and appendChild. What it does instead
//      is fire BOTH handlers, inner then outer — so the queue button would
//      also switch the record. That specific break yields to stopPropagation;
//      role="option" holding a focusable descendant does not. So the question
//      is not "where does the icon go" but "what pattern replaces the
//      listbox" — which is shipped desktop behaviour too.
//
// Reports numbers for both. Asserts nothing: this is a sizing instrument.
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:5173';

// Three results, the third with a long real-world title, because the whole
// point is how much room the title has left.
const ITUNES = {
    resultCount: 3,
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
            trackName: 'Redbone', artistName: 'Childish Gambino',
            collectionName: 'Awaken, My Love!',
            artworkUrl100: 'https://example.test/b.jpg',
            artworkUrl60: 'https://example.test/b60.jpg',
            previewUrl: 'https://example.test/previewb.m4a',
            trackViewUrl: 'https://example.test/tb',
        },
        {
            wrapperType: 'track', kind: 'song', trackId: 1003,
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

const vp = page.viewportSize();
await page.locator('.record-crate-input, .record-crate input').first().click();
await page.locator('.record-crate-input, .record-crate input').first().fill('midnight');
await page.waitForSelector('.record-crate-card', { timeout: 15_000 });

const m = await page.evaluate(() => {
    const px = (v) => Math.round(parseFloat(v) * 10) / 10;
    const cards = [...document.querySelectorAll('.record-crate-card')];
    const card = cards[0];
    const cs = getComputedStyle(card);
    const r = card.getBoundingClientRect();
    const sleeve = card.querySelector('.record-crate-sleeve').getBoundingClientRect();
    const metaEl = card.querySelector('.record-crate-meta');
    const meta = metaEl.getBoundingClientRect();
    const cue = card.querySelector('.record-crate-cue').getBoundingClientRect();
    const list = document.querySelector('.record-crate-list');

    // How wide is each title actually drawn, and is it being clipped today?
    //
    // scrollWidth is NOT the answer here. The title is a flex column child, so
    // it is stretched to the column's full width and scrollWidth equals the box
    // whenever the text fits - which reports every short title as "needs
    // exactly the column", and then as "newly clipped" against any narrower
    // column. A Range over the text node measures the INK instead.
    const inkWidth = (el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().width;
    };
    const titles = cards.map((c) => {
        const t = c.querySelector('.record-crate-title');
        const box = t.getBoundingClientRect().width;
        const ink = inkWidth(t);
        return {
            text: t.textContent,
            box: Math.round(box),
            ink: Math.round(ink),
            clipped: ink > box + 1,
        };
    });

    return {
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        listWidth: px(list.getBoundingClientRect().width),
        card: { w: px(r.width), h: px(r.height), minH: cs.minHeight, pad: cs.padding, gap: cs.gap },
        cols: cs.gridTemplateColumns,
        sleeve: px(sleeve.width),
        meta: px(meta.width),
        cue: px(cue.width),
        titles,
        // The semantic chain, read from the live DOM rather than from the JSX.
        roles: {
            card: card.getAttribute('role'),
            cardTag: card.tagName,
            li: card.parentElement.getAttribute('role'),
            list: list.getAttribute('role'),
            activedescendant: !!document.querySelector('[aria-activedescendant]'),
            input: document.querySelector('.record-crate-input')?.getAttribute('role'),
        },
    };
});

const GAP = parseFloat(m.card.gap) || 12;
const sizes = [44, 40, 36];

console.log('\nCRATE ROW — space for a second control   (iPhone 15 Pro)\n');
console.log(`  viewport          ${m.viewport}`);
console.log(`  crate list width  ${m.listWidth}px`);
console.log(`  row               ${m.card.w} x ${m.card.h}px   (min-height ${m.card.minH}, padding ${m.card.pad}, gap ${m.card.gap})`);
console.log(`  grid columns      ${m.cols}`);
console.log(`  sleeve ${m.sleeve}px | meta ${m.meta}px | cue ${m.cue}px\n`);

console.log('  titles as drawn today');
for (const t of m.titles) {
    console.log(`    ${t.clipped ? 'CLIPPED' : 'fits   '}  ${t.box}px column / ${t.ink}px of text  "${t.text}"`);
}

console.log('\n  what a queue control costs the title column');
for (const s of sizes) {
    const left = Math.round((m.meta - s - GAP) * 10) / 10;
    const pct = Math.round((1 - left / m.meta) * 1000) / 10;
    const newlyClipped = m.titles.filter((t) => !t.clipped && t.ink > left).length;
    console.log(`    ${s}px button + ${GAP}px gap -> meta ${m.meta} -> ${left}px  (-${pct}%)  titles newly clipped: ${newlyClipped}/${m.titles.length}`);
}

console.log('\n  semantics, from the live DOM');
console.log(`    input              role="${m.roles.input ?? '(none)'}"  aria-activedescendant present: ${m.roles.activedescendant}`);
console.log(`    list               <ul role="${m.roles.list}">`);
console.log(`    li                 role="${m.roles.li}"`);
console.log(`    row                <${m.roles.cardTag.toLowerCase()} role="${m.roles.card}">`);
console.log(`    => measured separately: a button nested in the row DOES survive in the DOM, but a`);
console.log(`       click on it fires the inner handler AND THEN the row's - queue, then play.`);
console.log(`       stopPropagation fixes that; role="option" holding a focusable descendant does`);
console.log(`       not, since aria-activedescendant addresses the option itself. The control has`);
console.log(`       to be a SIBLING, and a role="listbox" may not contain one either.`);
console.log(`       -> replace listbox/option with the combobox-with-GRID popup pattern:`);
console.log(`          role="row" per result, two role="gridcell" children, arrow keys left/right.`);

if (errors.length) console.log(`\n  page errors: ${errors.join(' | ')}`);
console.log('');
await browser.close();
