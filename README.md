# W-2 Mobile Entry Mockup

A clickable mobile prototype for entering a W-2 (Wage and Tax Statement) on a phone, built for A10: Mobile Experience Building.

**Live demo:** https://raohemdutt.github.io/w2-mobile-mockup/ (best viewed on a phone, or in the browser's mobile view)

## Screens

1. Start: what the user is about to do and the six steps
2. Your information (boxes a, e, f)
3. Employer information (boxes b, c, d)
4. Wages and taxes (boxes 1–6)
5. Other income and benefits (boxes 7, 8, 10–14)
6. State and local taxes (boxes 15–20)
7. Review and submit, with an Edit button for each section

Box 9 is shaded on the W-2 and no longer used, so it has no field.

| Start | Step 1 | Step 2 | Step 3 |
|---|---|---|---|
| ![](screen1.png) | ![](screen2.png) | ![](screen3.png) | ![](screen4.png) |
| **Step 4** | **Step 5** | **Review and submit** | |
| ![](screen5.png) | ![](screen6.png) | ![](screen7.png) | |

URL options: `?all` shows every screen side by side, and `?s=N` opens screen N.

## Tests

`tests/test.js` drives the prototype in Chrome with Playwright. It fills in the whole form, checks validation, Back, Edit and Submit, and runs the accessibility checks: labels and screen-reader names from Chrome's accessibility tree, axe-core, contrast, tap target size, 200% text and 320 px reflow.

```bash
cd tests
npm install
npm test        # results go to tests/results.md
node shots.js   # regenerates screen1.png … screen7.png
```
