// Regenerates the deliverable screenshots (../screen1.png … ../screen7.png) at a 390×844 phone viewport.
// Screens taller than the phone are captured at full height so nothing is hidden.
const { chromium } = require('playwright-core');
const path = require('path');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  for (let s = 1; s <= 7; s++) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?s=' + s);
    const extra = await p.evaluate(() => { const bd = document.querySelector('.screen.on .body'); return bd.scrollHeight - bd.clientHeight; });
    if (extra > 0) await p.addStyleTag({ content: '.app{height:auto!important}.screen.on{height:auto!important}.screen.on .body{overflow:visible!important}' });
    await p.screenshot({ path: path.resolve(__dirname, '..', `screen${s}.png`), fullPage: extra > 0 });
    console.log(`screen${s}.png ${extra > 0 ? `(full height, +${extra}px)` : ''}`);
    await p.close();
  }
  await b.close();
})();
