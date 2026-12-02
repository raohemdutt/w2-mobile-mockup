# W-2 mockup test results

Run: 2026-12-02T04:59:05.085Z  ·  74/74 passed


## Part 1: assignment requirements

| Result | Check | Detail |
|---|---|---|
| PASS | At least 6 separate screens | 8 screens (start, 5 input, review/submit, confirmation) |
| PASS | Only one screen is shown at a time (not a single-page scroll) |  |
| PASS | Start screen explains what the user is about to start |  |
| PASS | At least 4 input screens | 5 input screens |
| PASS | Every W-2 box (a–f, 1–8, 10–20) has an input | 25 boxes, 39 fields; box 9 is shaded on the form |
| PASS | No input screen is overloaded | fields per screen: 9, 7, 6, 10, 7 |

## Functionality: full flow

| Result | Check | Detail |
|---|---|---|
| PASS | "I don't have my W-2" shows help |  |
| PASS | Start goes to input screen 1 |  |
| PASS | Empty required fields block Next and show errors | 7 errors |
| PASS | Focus moves to the first field with an error |  |
| PASS | Bad SSN gives a specific message |  |
| PASS | Bad ZIP gives a specific message |  |
| PASS | Error clears as soon as the field is fixed |  |
| PASS | SSN Show/Hide toggle works |  |
| PASS | Valid step 1 goes to step 2 |  |
| PASS | SSN is formatted as 123-45-6789 |  |
| PASS | Bad EIN gives a specific message |  |
| PASS | Back returns to the previous step with values kept |  |
| PASS | Valid step 2 goes to step 3 |  |
| PASS | Non-numeric amount is rejected |  |
| PASS | Valid step 3 goes to step 4 ("52,000.00" accepted) |  |
| PASS | Box 12 amount without a code is rejected |  |
| PASS | Box 12 can hold 12a–12d and the add button hides at 4 |  |
| PASS | Focus moves to the new box 12 row |  |
| PASS | Valid step 4 goes to step 5 |  |
| PASS | State amounts without a state are rejected |  |
| PASS | A second state can be added (W-2 has two state lines) |  |
| PASS | Valid step 5 goes to the review screen |  |

## Functionality: review, edit, submit

| Result | Check | Detail |
|---|---|---|
| PASS | Review shows the entered values | 11 values checked |
| PASS | Review masks the SSN |  |
| PASS | Every section on the review screen has an Edit button | 5 Edit buttons |
| PASS | Edit opens that step with a "Save and return to review" button |  |
| PASS | Saving returns to review with the change shown |  |
| PASS | Submit is blocked until the confirm box is checked |  |
| PASS | Confirm error clears when checked |  |
| PASS | Submit shows the confirmation screen |  |
| PASS | No JavaScript errors during the flow |  |

## Check 1: labels and screen-reader names (WCAG 1.3.1, 3.3.2, 4.1.2)

| Result | Check | Detail |
|---|---|---|
| PASS | Every input and select has a <label> tied to it |  |
| PASS | No field relies on its placeholder as the label |  |
| PASS | Chrome accessibility tree: every control has a name | 40 of 40 controls in the tree, 0 without a name; roles: textbox, combobox, checkbox |
| PASS | Screen reader announces "Social security number (box a)", textbox | description: "9 digits" |
| PASS | Screen reader announces "Wages, tips, other compensation (box 1)", textbox |  |
| PASS | Screen reader announces "Employer ID number (EIN) (box b)", textbox | description: "9 digits, for example 12-3456789" |
| PASS | Screen reader announces "Box 12a code", combobox |  |
| PASS | Screen reader announces "Retirement plan", checkbox |  |
| PASS | Screen reader announces "Locality name (box 20)", textbox |  |
| PASS | SSN is a secure (masked) text field |  |
| PASS | Field names include the W-2 box number | 25 names include a box number |
| PASS | Decorative items (logo tile, lock emoji, $ signs, status bar) are hidden from screen readers |  |
| PASS | On each new step, focus moves to the step heading |  |
| PASS | Page title names the step | Step 1 of 5, Your information – W-2 Entry |
| PASS | Error is read with the field: invalid + error text as description | invalid=true, description="Error: Enter social security number 9 digits" |
| PASS | Error count is announced through a status live region (WCAG 4.1.3) | 7 fields need attention. Enter social security number |
| PASS | Edit buttons have descriptive names | Edit your information \| Edit employer \| Edit wages and taxes \| Edit other income and benefits \| Edit state and local |
| PASS | Keyboard tab order matches the visual order | ssn → ssnShow → first → mi → last → suffix → street → city → state → zip → Next: Employer information |
| PASS | Whole flow can be completed with the keyboard only (Enter/Space) |  |
| PASS | axe-core: no WCAG A/AA violations on screen 1 | 17 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 2 | 21 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 3 | 20 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 4 | 12 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 5 | 16 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 6 | 15 rules passed |
| PASS | axe-core: no WCAG A/AA violations on screen 7 | 22 rules passed |
| PASS | axe-core: no WCAG A/AA violations on step 1 with errors showing | 22 rules passed |

## Check 2: contrast and use of color (WCAG 1.4.3, 1.4.11, 1.4.1)

| Result | Check | Detail |
|---|---|---|
| PASS | All text meets 4.5:1 (3:1 for large text), incl. error messages | 184 checked, lowest 6.54:1 |
| PASS | Placeholder text meets 4.5:1 | 40 checked, lowest 4.53:1 |
| PASS | Input borders, checkboxes and buttons meet 3:1 (non-text contrast) | 57 checked, lowest 3.17:1 |
| PASS | Error border is red #B3261E | rgb(179, 38, 30) |
| PASS | Errors use an icon and the word "Error:" plus text, not color alone | "Error: Enter first name" |
| PASS | Error message is still visible in grayscale (screenshot saved) |  |

## Extra checks: target size, 200% text, reflow

| Result | Check | Detail |
|---|---|---|
| PASS | Every tap target is at least 44×44 px (WCAG 2.5.8 needs 24×24) |  |
| PASS | Main action button stays on screen (fields scroll, the page does not) |  |
| PASS | At 200% text size nothing is cut off and every field can be reached (WCAG 1.4.4) |  |
| PASS | At 320 px wide there is no sideways scrolling (WCAG 1.4.10) |  |
