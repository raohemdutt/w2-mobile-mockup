// End-to-end + accessibility tests for the W-2 mobile mockup.
// Run: npm install && npm test   (uses the installed Google Chrome)
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
let section = '';
function ok(cond, name, detail = '') {
  results.push({ section, name, pass: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}
const head = s => { section = s; console.log('\n## ' + s); };

const SAMPLE = {
  2: { ssn: '123456789', first: 'Jordan', mi: 'A', last: 'Smith', suffix: 'Jr', street: '123 Main St', city: 'Gainesville', state: 'FL', zip: '32601' },
  3: { ein: '123456789', empName: 'Acme Corp.', empStreet: '500 Market St', empCity: 'Tampa', empState: 'FL', empZip: '33602', control: 'C-001' },
  4: { b1: '52,000.00', b2: '5400', b3: '52000', b4: '3224', b5: '52000', b6: '754' },
  5: { b7: '100', b8: '50', b10: '1000', b11: '200', c12a: 'D', a12a: '3000', b14: 'Union dues 120' },
  6: { st: 'FL', stId: '1234567', b16: '52000', b17: '0', b18: '1000', b19: '25', b20: 'Gainesville' },
};

async function fill(page, data) {
  for (const [id, val] of Object.entries(data)) {
    const el = page.locator('#' + id);
    if (await el.evaluate(e => e.tagName) === 'SELECT') await el.selectOption(val);
    else await el.fill(val);
  }
}
const visibleScreen = page => page.evaluate(() => [...document.querySelectorAll('.screen')].filter(s => getComputedStyle(s).display !== 'none').map(s => +s.dataset.s));
const next = page => page.locator('.screen.on button[type=submit]').click();
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

async function axe(page, label) {
  await page.evaluate(AXE);
  const r = await page.evaluate(() => axe.run(document.querySelector('.screen.on'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], rules: { region: { enabled: false } } }));
  const v = r.violations.map(x => `${x.id} (${x.nodes.length}): ${x.nodes[0].target}`);
  ok(v.length === 0, `axe-core: no WCAG A/AA violations on ${label}`, v.length ? v.join('; ') : `${r.passes.length} rules passed`);
}

// Accessible name/role of every form control from Chrome's real accessibility tree
async function axTree(page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  return nodes.filter(n => !n.ignored).map(n => ({ role: n.role?.value, name: n.name?.value || '', desc: n.description?.value || '', props: Object.fromEntries((n.properties || []).map(p => [p.name, p.value?.value])) }));
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL);

  // ---------------------------------------------------------------- Part 1
  head('Part 1: assignment requirements');
  const count = await page.locator('.screen').count();
  ok(count >= 6, 'At least 6 separate screens', `${count} screens (start, 5 input, review/submit, confirmation)`);
  ok((await visibleScreen(page)).join() === '1', 'Only one screen is shown at a time (not a single-page scroll)');
  const startText = await page.locator('.screen.on').innerText();
  ok(/enter your W-2/i.test(startText) && /5 minutes/.test(startText) && /Review and submit/.test(startText), 'Start screen explains what the user is about to start');
  const inputScreens = await page.evaluate(() => [...document.querySelectorAll('.screen')].filter(s => s.querySelector('input,select') && !s.querySelector('#confirm')).length);
  ok(inputScreens >= 4, 'At least 4 input screens', `${inputScreens} input screens`);

  // every W-2 box has an input (box 9 is shaded/unused on the form)
  const BOXES = { a: ['ssn'], b: ['ein'], c: ['empName', 'empStreet', 'empCity', 'empState', 'empZip'], d: ['control'], e: ['first', 'mi', 'last', 'suffix'], f: ['street', 'city', 'state', 'zip'],
    1: ['b1'], 2: ['b2'], 3: ['b3'], 4: ['b4'], 5: ['b5'], 6: ['b6'], 7: ['b7'], 8: ['b8'], 10: ['b10'], 11: ['b11'], '12a': ['c12a', 'a12a'], 13: ['b13stat', 'b13ret', 'b13sick'], 14: ['b14'],
    15: ['st', 'stId'], 16: ['b16'], 17: ['b17'], 18: ['b18'], 19: ['b19'], 20: ['b20'] };
  const missing = [];
  for (const [box, ids] of Object.entries(BOXES)) for (const id of ids) if (!(await page.locator('#' + id).count())) missing.push(`${box}:${id}`);
  ok(missing.length === 0, 'Every W-2 box (a–f, 1–8, 10–20) has an input', missing.join(', ') || `${Object.keys(BOXES).length} boxes, ${Object.values(BOXES).flat().length} fields; box 9 is shaded on the form`);
  const perScreen = await page.evaluate(() => [2, 3, 4, 5, 6].map(n => document.querySelectorAll(`[data-s="${n}"] input, [data-s="${n}"] select`).length));
  ok(perScreen.every(n => n <= 13), 'No input screen is overloaded', `fields per screen: ${perScreen.join(', ')}`);

  // ---------------------------------------------------------------- Functionality
  head('Functionality: full flow');
  await page.locator('#noW2').click();
  ok(await page.locator('#nohelp').isVisible() && (await page.locator('#noW2').getAttribute('aria-expanded')) === 'true', '"I don\'t have my W-2" shows help');
  await page.locator('#startBtn').click();
  ok((await visibleScreen(page)).join() === '2', 'Start goes to input screen 1');

  // empty submit -> required errors, stays on screen
  await next(page);
  const errCount = await page.locator('.screen.on .err.on').count();
  ok((await visibleScreen(page)).join() === '2' && errCount === 7, 'Empty required fields block Next and show errors', `${errCount} errors`);
  ok(await page.evaluate(() => document.activeElement.id) === 'ssn', 'Focus moves to the first field with an error');
  await shot(page, 'errors-step1');

  await page.locator('#ssn').fill('1234');
  await page.locator('#zip').fill('abc');
  await next(page);
  ok(/9 digits/.test(await page.locator('#ssn-err').innerText()), 'Bad SSN gives a specific message');
  ok(/5-digit ZIP/.test(await page.locator('#zip-err').innerText()), 'Bad ZIP gives a specific message');
  await page.locator('#ssn').fill('123456789');
  ok(!(await page.locator('#ssn-err').isVisible()) && !(await page.locator('#ssn').getAttribute('aria-invalid')), 'Error clears as soon as the field is fixed');
  await page.locator('#ssnShow').click();
  ok((await page.locator('#ssn').getAttribute('type')) === 'text' && (await page.locator('#ssnShow').getAttribute('aria-pressed')) === 'true', 'SSN Show/Hide toggle works');
  await page.locator('#ssnShow').click();

  await fill(page, SAMPLE[2]); await next(page);
  ok((await visibleScreen(page)).join() === '3', 'Valid step 1 goes to step 2');
  ok(await page.locator('#ssn').inputValue() === '123-45-6789', 'SSN is formatted as 123-45-6789');

  await page.locator('#ein').fill('12345'); await next(page);
  ok(/9-digit EIN/.test(await page.locator('#ein-err').innerText()), 'Bad EIN gives a specific message');
  await page.locator('.screen.on [data-back]').click();
  ok((await visibleScreen(page)).join() === '2' && (await page.locator('#first').inputValue()) === 'Jordan', 'Back returns to the previous step with values kept');
  await next(page);
  await fill(page, SAMPLE[3]); await next(page);
  ok((await visibleScreen(page)).join() === '4', 'Valid step 2 goes to step 3');

  await page.locator('#b1').fill('lots'); await next(page);
  ok(/amount in dollars/.test(await page.locator('#b1-err').innerText()), 'Non-numeric amount is rejected');
  await fill(page, SAMPLE[4]); await next(page);
  ok((await visibleScreen(page)).join() === '5', 'Valid step 3 goes to step 4 ("52,000.00" accepted)');

  await page.locator('#a12a').fill('3000'); await next(page);
  ok(/box 12 code/.test(await page.locator('#c12a-err').innerText()), 'Box 12 amount without a code is rejected');
  for (let i = 0; i < 3; i++) await page.locator('#add12').click();
  ok(await page.locator('#b12list .b12').count() === 4 && await page.locator('#add12').isHidden(), 'Box 12 can hold 12a–12d and the add button hides at 4');
  ok(await page.evaluate(() => document.activeElement.id) === 'c12d', 'Focus moves to the new box 12 row');
  await fill(page, SAMPLE[5]); await page.locator('#b13ret').check();
  await next(page);
  ok((await visibleScreen(page)).join() === '6', 'Valid step 4 goes to step 5');

  await page.locator('#b16').fill('100'); await next(page);
  ok(/Select the state/.test(await page.locator('#st-err').innerText()), 'State amounts without a state are rejected');
  await page.locator('#addSt').click();
  ok(await page.locator('#st2').count() === 1 && await page.locator('#addSt').isHidden(), 'A second state can be added (W-2 has two state lines)');
  await fill(page, SAMPLE[6]); await next(page);
  ok((await visibleScreen(page)).join() === '7', 'Valid step 5 goes to the review screen');

  head('Functionality: review, edit, submit');
  const rv = await page.locator('#review').innerText();
  const want = ['Jordan A. Smith Jr', '•••-••-6789', 'Acme Corp.', '12-3456789', '$52,000.00', '$5,400.00', 'D $3,000.00', 'Retirement plan (13)', 'Union dues 120', 'FL · 1234567', 'Gainesville'];
  const absent = want.filter(w => !rv.includes(w));
  ok(absent.length === 0, 'Review shows the entered values', absent.length ? 'missing: ' + absent.join(', ') : `${want.length} values checked`);
  ok(!rv.includes('123-45-6789'), 'Review masks the SSN');
  const edits = await page.locator('[data-edit]').count();
  ok(edits === 5, 'Every section on the review screen has an Edit button', `${edits} Edit buttons`);
  await shot(page, 'review');

  await page.locator('[data-edit="3"]').click();
  ok((await visibleScreen(page)).join() === '3' && /return to review/.test(await page.locator('.screen.on [data-next]').innerText()), 'Edit opens that step with a "Save and return to review" button');
  await page.locator('#empName').fill('Acme Holdings LLC'); await next(page);
  ok((await visibleScreen(page)).join() === '7' && (await page.locator('#review').innerText()).includes('Acme Holdings LLC'), 'Saving returns to review with the change shown');

  await page.locator('#submitBtn').click();
  ok((await visibleScreen(page)).join() === '7' && await page.locator('#confirm-err').isVisible(), 'Submit is blocked until the confirm box is checked');
  await page.locator('#confirm').check();
  ok(!(await page.locator('#confirm-err').isVisible()), 'Confirm error clears when checked');
  await page.locator('#submitBtn').click();
  ok((await visibleScreen(page)).join() === '8', 'Submit shows the confirmation screen');
  ok(errors.length === 0, 'No JavaScript errors during the flow', errors.join(' | '));

  // ---------------------------------------------------------------- Check 1
  head('Check 1: labels and screen-reader names (WCAG 1.3.1, 3.3.2, 4.1.2)');
  const p2 = await ctx.newPage(); await p2.goto(URL);
  await p2.evaluate(AXE);
  const unlabeled = await p2.evaluate(() => [...document.querySelectorAll('input,select')].filter(e => !e.labels || !e.labels.length || !e.labels[0].textContent.trim()).map(e => e.id));
  ok(unlabeled.length === 0, 'Every input and select has a <label> tied to it', unlabeled.join(', '));
  const placeholderOnly = await p2.evaluate(() => [...document.querySelectorAll('input[placeholder]')].filter(e => e.labels[0].textContent.trim() === e.placeholder).map(e => e.id));
  ok(placeholderOnly.length === 0, 'No field relies on its placeholder as the label', placeholderOnly.join(', '));

  await p2.goto(URL + '?all'); // hidden screens are left out of the accessibility tree, so show them all
  const domCount = await p2.evaluate(() => document.querySelectorAll('input, select').length);
  const tree = await axTree(p2);
  await p2.goto(URL);
  const controls = tree.filter(n => ['textbox', 'combobox', 'checkbox'].includes(n.role));
  const nameless = controls.filter(n => !n.name.trim());
  ok(controls.length === domCount && nameless.length === 0, 'Chrome accessibility tree: every control has a name', `${controls.length} of ${domCount} controls in the tree, ${nameless.length} without a name; roles: ${[...new Set(controls.map(c => c.role))].join(', ')}`);
  const want1 = [['textbox', 'Social security number (box a)'], ['textbox', 'Wages, tips, other compensation (box 1)'], ['textbox', 'Employer ID number (EIN) (box b)'], ['combobox', 'Box 12a code'], ['checkbox', 'Retirement plan'], ['textbox', 'Locality name (box 20)']];
  for (const [role, name] of want1) {
    const n = controls.find(c => c.role === role && c.name === name);
    ok(n, `Screen reader announces "${name}", ${role}`, n ? (n.desc ? `description: "${n.desc}"` : '') : 'not found: ' + controls.filter(c => c.name.includes(name.split(' ')[0])).map(c => `${c.role}:${c.name}`).join(' | '));
  }
  const ssnNode = await p2.evaluate(() => document.getElementById('ssn').type);
  ok(ssnNode === 'password', 'SSN is a secure (masked) text field');
  const boxNames = controls.filter(c => /\(box [a-f0-9]+/.test(c.name) || /^Box 12/.test(c.name)).length;
  ok(boxNames >= 25, 'Field names include the W-2 box number', `${boxNames} names include a box number`);
  const hidden = tree.filter(n => /W-2$/.test(n.name) && n.role === 'StaticText' && n.name === 'W-2' || n.name === '🔒' || n.name === '$' || n.name.includes('●●●'));
  ok(hidden.length === 0, 'Decorative items (logo tile, lock emoji, $ signs, status bar) are hidden from screen readers', hidden.map(n => n.name).join(', '));

  await p2.locator('#startBtn').click();
  ok(await p2.evaluate(() => document.activeElement.tagName + ':' + document.activeElement.textContent) === 'H1:Your information', 'On each new step, focus moves to the step heading');
  ok(/Step 1 of 5/.test(await p2.title()), 'Page title names the step', await p2.title());
  await p2.locator('.screen.on button[type=submit]').click();
  const t2 = await axTree(p2);
  const ssnErr = t2.find(n => n.role === 'textbox' && n.name.startsWith('Social security'));
  ok(ssnErr && ssnErr.props.invalid === 'true' && /Error: Enter social security number/.test(ssnErr.desc), 'Error is read with the field: invalid + error text as description', ssnErr && `invalid=${ssnErr.props.invalid}, description="${ssnErr.desc}"`);
  await p2.waitForTimeout(120);
  ok(/7 fields need attention/.test(await p2.locator('#live').innerText()), 'Error count is announced through a status live region (WCAG 4.1.3)', await p2.locator('#live').innerText());
  // Edit buttons
  const p3 = await ctx.newPage(); await p3.goto(URL + '?s=7');
  const editNames = (await axTree(p3)).filter(n => n.role === 'button' && n.name.startsWith('Edit')).map(n => n.name);
  ok(editNames.length === 5 && editNames.every(n => n.length > 5), 'Edit buttons have descriptive names', editNames.join(' | '));

  // tab order on step 1
  await p2.goto(URL); await p2.locator('#startBtn').click();
  const order = [];
  for (let i = 0; i < 11; i++) { await p2.keyboard.press('Tab'); order.push(await p2.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim())); }
  ok(order.join() === 'ssn,ssnShow,first,mi,last,suffix,street,city,state,zip,Next: Employer information', 'Keyboard tab order matches the visual order', order.join(' → '));

  // keyboard-only completion of the whole flow
  const kb = await ctx.newPage(); await kb.goto(URL);
  await kb.locator('#startBtn').focus(); await kb.keyboard.press('Enter');
  for (const s of [2, 3, 4, 5, 6]) {
    for (const [id, val] of Object.entries(SAMPLE[s])) {
      if (id.startsWith('c12') && !(await kb.locator('#' + id).count())) continue;
      await kb.locator('#' + id).focus();
      if (await kb.locator('#' + id).evaluate(e => e.tagName) === 'SELECT') await kb.locator('#' + id).selectOption(val); else await kb.keyboard.type(val);
    }
    await kb.keyboard.press('Enter'); // submit from the last field
  }
  await kb.locator('#confirm').focus(); await kb.keyboard.press('Space');
  await kb.locator('#submitBtn').focus(); await kb.keyboard.press('Enter');
  ok((await visibleScreen(kb)).join() === '8', 'Whole flow can be completed with the keyboard only (Enter/Space)');

  for (const s of [1, 2, 3, 4, 5, 6, 7]) { await p3.goto(URL + '?s=' + s); await axe(p3, `screen ${s}`); }
  await p2.goto(URL); await p2.locator('#startBtn').click(); await p2.locator('.screen.on button[type=submit]').click();
  await axe(p2, 'step 1 with errors showing');

  // ---------------------------------------------------------------- Check 2
  head('Check 2: contrast and use of color (WCAG 1.4.3, 1.4.11, 1.4.1)');
  const contrast = async (pg) => pg.evaluate(() => {
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const out = { text: [], placeholder: [], borders: [] };
    const scr = document.querySelector('.screen.on');
    const walker = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
    let n; while ((n = walker.nextNode())) {
      const el = n.parentElement; if (!n.textContent.trim() || el.closest('[aria-hidden=true]') || !el.offsetParent) continue;
      const cs = getComputedStyle(el); const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
      const large = size >= 24 || (bold && size >= 18.66);
      out.text.push({ t: n.textContent.trim().slice(0, 30), r: ratio(cs.color, bg(el)), need: large ? 3 : 4.5 });
    }
    scr.querySelectorAll('input[placeholder]').forEach(el => { if (el.offsetParent) out.placeholder.push({ t: el.id, r: ratio(getComputedStyle(el, '::placeholder').color, bg(el)), need: 4.5 }); });
    scr.querySelectorAll('input[type=text],input[type=password],select,.chk,.btn.sec').forEach(el => { if (el.offsetParent) out.borders.push({ t: el.id || el.className, r: ratio(getComputedStyle(el).borderTopColor, bg(el.parentElement)), need: 3 }); });
    scr.querySelectorAll('.btn:not(.sec)').forEach(el => { if (el.offsetParent) out.borders.push({ t: 'button', r: ratio(getComputedStyle(el).backgroundColor, bg(el.parentElement)), need: 3 }); });
    return out;
  });
  const all = { text: [], placeholder: [], borders: [] };
  const p4 = await ctx.newPage();
  for (const s of [1, 2, 3, 4, 5, 6, 7]) { await p4.goto(URL + '?s=' + s); const c = await contrast(p4); for (const k in all) all[k].push(...c[k]); }
  await p4.goto(URL); await p4.locator('#startBtn').click(); await p4.locator('.screen.on button[type=submit]').click();
  const ce = await contrast(p4); for (const k in all) all[k].push(...ce[k]);
  const summ = arr => { const f = arr.filter(x => x.r < x.need); const min = Math.min(...arr.map(x => x.r)); return [f, `${arr.length} checked, lowest ${min.toFixed(2)}:1${f.length ? '; failing: ' + f.map(x => `${x.t} ${x.r.toFixed(2)}`).join(', ') : ''}`]; };
  let [f, d] = summ(all.text); ok(!f.length, 'All text meets 4.5:1 (3:1 for large text), incl. error messages', d);
  [f, d] = summ(all.placeholder); ok(!f.length, 'Placeholder text meets 4.5:1', d);
  [f, d] = summ(all.borders); ok(!f.length, 'Input borders, checkboxes and buttons meet 3:1 (non-text contrast)', d);
  const errBorder = await p4.evaluate(() => getComputedStyle(document.getElementById('first')).borderTopColor);
  ok(errBorder === 'rgb(179, 38, 30)', 'Error border is red #B3261E', errBorder);
  const errInfo = await p4.evaluate(() => { const e = document.getElementById('first-err'); return { icon: !!e.querySelector('svg'), text: e.textContent }; });
  ok(errInfo.icon && /^Error: /.test(errInfo.text), 'Errors use an icon and the word "Error:" plus text, not color alone', `"${errInfo.text}"`);
  // grayscale: error still identifiable
  await p4.addStyleTag({ content: 'html{filter:grayscale(1)}' });
  await shot(p4, 'errors-grayscale');
  ok(await p4.locator('#first-err').isVisible(), 'Error message is still visible in grayscale (screenshot saved)');

  // ---------------------------------------------------------------- Extra
  head('Extra checks: target size, 200% text, reflow');
  const small = [];
  for (const s of [1, 2, 3, 4, 5, 6, 7]) {
    await p3.goto(URL + '?s=' + s);
    small.push(...await p3.evaluate(s => [...document.querySelectorAll('.screen.on button, .screen.on input, .screen.on select, .screen.on .chk')].filter(e => e.offsetParent).map(e => { const r = (e.closest('label') || e).getBoundingClientRect(); return { s, id: e.id || e.textContent.trim().slice(0, 20), w: r.width, h: r.height }; }).filter(r => r.w < 44 || r.h < 44), s));
  }
  ok(small.length === 0, 'Every tap target is at least 44×44 px (WCAG 2.5.8 needs 24×24)', small.map(x => `s${x.s} ${x.id} ${Math.round(x.w)}×${Math.round(x.h)}`).join(', '));

  const offscreen = [];
  for (const s of [1, 2, 3, 4, 5, 6, 7]) {
    await p3.goto(URL + '?s=' + s);
    const r = await p3.evaluate(() => { const b = document.querySelector('.screen.on .foot .btn').getBoundingClientRect(); return { bottom: b.bottom, h: innerHeight, page: document.documentElement.scrollHeight }; });
    if (r.bottom > r.h || r.page > r.h) offscreen.push(`screen ${s}: button bottom ${Math.round(r.bottom)} of ${r.h}, page ${r.page}`);
  }
  ok(offscreen.length === 0, 'Main action button stays on screen (fields scroll, the page does not)', offscreen.join('; '));

  const big = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p5 = await big.newPage();
  const overflow = [];
  for (const s of [1, 2, 3, 4, 5, 6, 7]) {
    await p5.goto(URL + '?s=' + s); await p5.addStyleTag({ content: 'html{font-size:200%!important}' });
    const o = await p5.evaluate(() => {
      const scr = document.querySelector('.screen.on'), bad = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page scrolls sideways');
      scr.querySelectorAll('*').forEach(e => { if (!e.offsetParent || e.closest('.status')) return; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1) bad.push(`${e.tagName}#${e.id || e.className} right=${Math.round(r.right)}`); if (['INPUT', 'SELECT', 'BUTTON'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') bad.push('clipped ' + e.textContent.trim()); });
      const btn = scr.querySelector('.foot .btn'); if (btn) { const r = btn.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < 0) bad.push('main button not on screen without scrolling'); }
      const body = scr.querySelector('.body'); const last = [...body.querySelectorAll('input,select,button,dl')].pop();
      body.scrollTop = 1e6; const reach = last ? last.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1 : true;
      if (!reach) bad.push('last control not reachable by scrolling');
      return bad;
    });
    if (s === 2 || s === 5) await p5.screenshot({ path: path.join(OUT, `text-200-screen${s}.png`) });
    overflow.push(...o.map(x => `screen ${s}: ${x}`));
  }
  ok(overflow.length === 0, 'At 200% text size nothing is cut off and every field can be reached (WCAG 1.4.4)', overflow.slice(0, 6).join('; '));

  const narrow = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
  const p6 = await narrow.newPage(); const wide = [];
  for (const s of [1, 2, 3, 4, 5, 6, 7]) { await p6.goto(URL + '?s=' + s); if (await p6.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.screen.on *')].some(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1))) wide.push(s); }
  ok(wide.length === 0, 'At 320 px wide there is no sideways scrolling (WCAG 1.4.10)', wide.length ? 'screens ' + wide.join(',') : '');

  await browser.close();
  const failed = results.filter(r => !r.pass);
  const md = ['# W-2 mockup test results', '', `Run: ${new Date().toISOString()}  ·  ${results.length - failed.length}/${results.length} passed`, ''];
  let sec = '';
  for (const r of results) { if (r.section !== sec) { sec = r.section; md.push('', '## ' + sec, '', '| Result | Check | Detail |', '|---|---|---|'); } md.push(`| ${r.pass ? 'PASS' : '**FAIL**'} | ${r.name.replace(/\|/g, '\\|')} | ${r.detail.replace(/\|/g, '\\|')} |`); }
  fs.writeFileSync(path.join(__dirname, 'results.md'), md.join('\n') + '\n');
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
